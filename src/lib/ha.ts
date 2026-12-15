import { html, nothing, type TemplateResult } from "lit";

/** Home Assistant's own controls (ha-switch, ha-button, ha-icon-button,
 * ha-filter-chip, ha-alert …) where the frontend has them, else the
 * plain element they stand for, styled alike: a panel opened before HA
 * has loaded one, a card on an older HA, and the tests. */
export const hasElement = (tag: string): boolean =>
  typeof customElements !== "undefined" && !!customElements.get(tag);

/** Re-render `host` when any of `tags` is defined later (HA loads some of
 * its elements on first use). */
export function whenDefined(
  host: { requestUpdate(): void },
  tags: string[]
): void {
  if (typeof customElements === "undefined") return;
  for (const tag of tags)
    if (!hasElement(tag))
      void customElements.whenDefined(tag).then(() => host.requestUpdate());
}

export const HA_TAGS = [
  "ha-switch",
  "ha-button",
  "ha-icon-button",
  "ha-filter-chip",
  "ha-assist-chip",
  "ha-alert",
];

/** An on/off setting: ha-switch with its words beside it, or a checkbox.
 * `name` stays on the control (forms, tests). */
export function toggle(opts: {
  name: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}): TemplateResult {
  const change = (e: Event) =>
    opts.onChange((e.target as HTMLInputElement).checked);
  // ha-switch isn't a labelable element, so a click on its words does
  // nothing by itself: it flips the switch here (and stops the label
  // passing the click on, where a newer switch would take it too).
  const byWords = (e: MouseEvent) => {
    const sw = (e.currentTarget as HTMLElement).querySelector<
      HTMLElement & { checked: boolean }
    >("ha-switch");
    if (!sw || e.composedPath().includes(sw)) return;
    e.preventDefault();
    if (opts.disabled) return;
    sw.checked = !sw.checked;
    opts.onChange(sw.checked);
  };
  return hasElement("ha-switch")
    ? html`<label class="toggle" @click=${byWords}>
        <ha-switch
          name=${opts.name}
          aria-label=${opts.label}
          .ariaLabel=${opts.label}
          .label=${opts.label}
          .checked=${opts.checked}
          ?disabled=${opts.disabled}
          @change=${change}
        ></ha-switch>
        <span>${opts.label}</span>
      </label>`
    : html`<label class="toggle">
        <input
          type="checkbox"
          name=${opts.name}
          .checked=${opts.checked}
          ?disabled=${opts.disabled}
          @change=${change}
        />
        <span>${opts.label}</span>
      </label>`;
}

/** A note or tip in HA's alert style (ha-alert), or a plain box. */
export function alertBox(
  type: "info" | "warning",
  body: TemplateResult | string,
  action?: TemplateResult
): TemplateResult {
  return hasElement("ha-alert")
    ? html`<ha-alert alert-type=${type}
        >${body}${action
          ? html`<span slot="action">${action}</span>`
          : ""}</ha-alert
      >`
    : html`<div class="alert ${type}" role="note">
        <span>${body}</span>${action ?? ""}
      </div>`;
}

export const MDI_DOTS =
  "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z";
export const MDI_HEIGHT =
  "M13,9V15H16L12,19L8,15H11V9H8L12,5L16,9H13M4,2H20V4H4V2M4,20H20V22H4V20Z";

export interface MenuItem {
  text: string;
  /** For a choice of one: whether it is the one in use. */
  checked?: boolean;
  /** A class on the item, for tests and styles. */
  cls?: string;
  /** Data attribute value, e.g. a size name. */
  value?: string;
  disabled?: boolean;
  action: () => void;
}

const closeMenu = (el: Element | null) => {
  const details = el?.closest("details");
  if (details) details.open = false;
};

/** A small menu behind an icon button (⋮, or another icon): a <details>
 * so it opens with a tap, Enter or Space and needs no script to show;
 * Escape, choosing an item or leaving it closes it. */
export function menu(opts: {
  label: string;
  icon?: string;
  className?: string;
  items: MenuItem[];
}): TemplateResult {
  return html`<details
    class="menu ${opts.className ?? ""}"
    @keydown=${(e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const d = e.currentTarget as HTMLDetailsElement;
        if (d.open) {
          e.stopPropagation();
          d.open = false;
          d.querySelector("summary")?.focus();
        }
      }
    }}
    @focusout=${(e: FocusEvent) => {
      const d = e.currentTarget as HTMLDetailsElement;
      if (!d.contains(e.relatedTarget as Node | null)) d.open = false;
    }}
  >
    <summary aria-label=${opts.label} title=${opts.label} aria-haspopup="menu">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d=${opts.icon ?? MDI_DOTS} fill="currentColor"></path>
      </svg>
    </summary>
    <div class="menu-items" role="menu" aria-label=${opts.label}>
      ${opts.items.map(
        (item) =>
          html`<button
            type="button"
            role=${item.checked === undefined ? "menuitem" : "menuitemradio"}
            aria-checked=${item.checked === undefined
              ? ""
              : item.checked
                ? "true"
                : "false"}
            class="menu-item ${item.cls ?? ""}"
            data-value=${item.value ?? ""}
            ?disabled=${item.disabled}
            @click=${(e: Event) => {
              closeMenu(e.currentTarget as Element);
              item.action();
            }}
          >
            ${item.checked === undefined
              ? ""
              : html`<span class="tick" aria-hidden="true"
                  >${item.checked ? "✓" : ""}</span
                >`}${item.text}
          </button>`
      )}
    </div>
  </details>`;
}

/** A chip that does something (opens charts): ha-assist-chip, or a
 * button styled as a chip. */
export function actionChip(opts: {
  cls: string;
  label: string;
  title?: string;
  disabled?: boolean;
  expanded?: boolean;
  controls?: string;
  onClick: () => void;
}): TemplateResult {
  return hasElement("ha-assist-chip")
    ? html`<ha-assist-chip
        class=${opts.cls}
        .label=${opts.label}
        aria-label=${opts.label}
        title=${opts.title ?? ""}
        ?disabled=${opts.disabled}
        aria-expanded=${opts.expanded === undefined
          ? nothing
          : opts.expanded
            ? "true"
            : "false"}
        aria-controls=${opts.controls ?? nothing}
        @click=${opts.onClick}
      ></ha-assist-chip>`
    : html`<button
        class="${opts.cls} chip"
        title=${opts.title ?? ""}
        ?disabled=${opts.disabled}
        aria-expanded=${opts.expanded === undefined
          ? nothing
          : opts.expanded
            ? "true"
            : "false"}
        aria-controls=${opts.controls ?? nothing}
        @click=${opts.onClick}
      >
        ${opts.label}
      </button>`;
}
