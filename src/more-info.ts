/**
 * Optional, off by default: an "Annotate" button in every entity's
 * more-info dialog. Loaded only when "Annotate button in more-info
 * dialogs" is turned on in the integration's options.
 *
 * Home Assistant has no supported way to add a button to its more-info
 * dialog, so this reaches into the dialog's own DOM: it adds an icon
 * button to the dialog header's action items (the `headerActionItems`
 * slot of `ha-adaptive-dialog`, inside `ha-more-info-dialog`'s shadow
 * root). A Home Assistant update that changes the dialog can break it;
 * then the button just doesn't appear, and nothing else is affected.
 *
 * It imports only the small helper that keeps a meter with no state yet
 * (after a restart) as last known; the button opens the quick-annotate
 * dialog that the main Annotations module defines.
 */

import { recall, withRecalled } from "./lib/recall";
import type { HassLike } from "./lib/types";

const BUTTON_CLASS = "annotations-more-info-annotate";
/** mdi:tag-plus-outline */
const ICON =
  "M21.4 11.6L12.4 2.6C12 2.2 11.5 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.5 2.2 12 2.6 12.4L11.6 21.4C12 21.8 12.5 22 13 22C13.5 22 14 21.8 14.4 21.4L21.4 14.4C21.8 14 22 13.5 22 13C22 12.5 21.8 12 21.4 11.6M13 20L4 11V4H11L20 13L13 20M6.5 5C7.3 5 8 5.7 8 6.5S7.3 8 6.5 8 5 7.3 5 6.5 5.7 5 6.5 5M10.1 8.9L11.5 7.5L17 13L15.6 14.4L10.1 8.9M7.6 11.4L9 10L13 14L11.6 15.4L7.6 11.4Z";

interface HassHost extends HTMLElement {
  hass?: { states: Record<string, unknown> };
}

let lastEntity: string | null = null;

function root(): HassHost | null {
  return document.querySelector("home-assistant") as HassHost | null;
}

/** The more-info dialog, if Home Assistant still has it where it was. */
export function findDialog(doc: Document = document): HTMLElement | null {
  const ha = doc.querySelector("home-assistant");
  return (ha?.shadowRoot?.querySelector("ha-more-info-dialog") ??
    null) as HTMLElement | null;
}

/** The entity the dialog shows now (it can move to a related one). */
export function dialogEntity(dialog: HTMLElement | null): string | null {
  const own = dialog as unknown as { _entityId?: string; entityId?: string };
  return own?._entityId ?? own?.entityId ?? lastEntity;
}

async function annotate(entityId: string | null) {
  const hass = root()?.hass;
  if (!hass) return;
  await customElements.whenDefined("annotations-quick-annotate");
  const dialog = document.createElement("annotations-quick-annotate") as
    | (HTMLElement & {
        hass?: unknown;
        entityId?: string | null;
        show?: () => Promise<void>;
      })
    | null;
  if (!dialog) return;
  // A meter with no state yet (after a restart), as last known.
  await recall(hass as HassLike, entityId ? [entityId] : []);
  dialog.hass = withRecalled(hass as HassLike);
  dialog.entityId = entityId;
  document.body.appendChild(dialog);
  await dialog.show?.();
}

/** Add the button to the dialog's header, once. */
export function inject(dialog: HTMLElement | null): boolean {
  const host = dialog?.shadowRoot?.querySelector("ha-adaptive-dialog");
  if (!host) return false;
  if (host.querySelector(`.${BUTTON_CLASS}`)) return true;
  const button = document.createElement("ha-icon-button") as HTMLElement & {
    path?: string;
    label?: string;
  };
  button.className = BUTTON_CLASS;
  button.slot = "headerActionItems";
  button.path = ICON;
  button.label = "Annotate";
  button.title = "Annotate this entity";
  button.addEventListener("click", (ev) => {
    ev.stopPropagation();
    void annotate(dialogEntity(dialog));
  });
  // First among the action items.
  host.insertBefore(button, host.querySelector('[slot="headerActionItems"]'));
  return true;
}

function watch() {
  window.addEventListener(
    "hass-more-info",
    (ev) => {
      const id = (ev as CustomEvent<{ entityId?: string }>).detail?.entityId;
      if (!id) return;
      lastEntity = id;
      // The dialog is created (or re-rendered) after the event.
      let tries = 0;
      const attempt = () => {
        if (inject(findDialog()) || ++tries > 20) return;
        setTimeout(attempt, 100);
      };
      setTimeout(attempt, 50);
    },
    true
  );
}

const marker = window as unknown as { __annotationsMoreInfo?: boolean };
if (!marker.__annotationsMoreInfo) {
  marker.__annotationsMoreInfo = true;
  watch();
}
