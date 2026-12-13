import { html, type TemplateResult } from "lit";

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
  return hasElement("ha-switch")
    ? html`<label class="toggle">
        <ha-switch
          name=${opts.name}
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
