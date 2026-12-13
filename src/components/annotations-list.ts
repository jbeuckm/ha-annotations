import { LitElement, css, html, nothing } from "lit";
import { listAnnotations } from "../lib/api";
import { clockSpan, dateText, timeOpts } from "../lib/axis";
import {
  entityName,
  entityUnit,
  formatAmount,
  formatDraw,
} from "../lib/format";
import { colorFor } from "../lib/timeline";
import type { Annotation, HassLike } from "../lib/types";
import { buttonStyles } from "./shared-styles";

/** All annotations, filterable by entity, label and tag. Emits
 * `show-annotation` {annotation} to open one on the timeline. */
export class AnnotationsList extends LitElement {
  static properties = {
    hass: { attribute: false },
    _items: { state: true },
    _entity: { state: true },
    _label: { state: true },
    _tag: { state: true },
    _general: { state: true },
  };

  declare hass?: HassLike;
  declare _items: Annotation[] | null;
  declare _entity: string;
  declare _label: string;
  declare _tag: string;
  declare _general: boolean;
  private _key = "";

  constructor() {
    super();
    this._items = null;
    this._entity = "";
    this._label = "";
    this._tag = "";
    this._general = false;
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 12px 16px;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li {
        display: flex;
        gap: 10px;
        align-items: baseline;
        padding: 8px 16px;
        border-top: 1px solid var(--divider-color, #eee);
        cursor: pointer;
      }
      li:hover {
        background: var(--secondary-background-color, #f7f7f7);
      }
      .dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        flex: none;
      }
      .label {
        font-weight: 500;
      }
      .meta {
        flex: 1;
      }
      .empty {
        padding: 16px;
      }
    `,
  ];

  protected updated(): void {
    const key = `${this._entity}|${this._label}|${this._tag}|${this._general}`;
    if (this.hass && key !== this._key) {
      this._key = key;
      void this.refresh();
    }
  }

  async refresh(): Promise<void> {
    if (!this.hass) return;
    this._items = await listAnnotations(this.hass, {
      entity_ids: this._entity ? [this._entity] : undefined,
      label: this._label || undefined,
      tag: this._tag || undefined,
      general: this._general || undefined,
      limit: 500,
    });
  }

  private _filter(name: "_entity" | "_label" | "_tag", placeholder: string) {
    return html`<input
      placeholder=${placeholder}
      aria-label=${placeholder}
      .value=${this[name]}
      @change=${(e: Event) =>
        (this[name] = (e.target as HTMLInputElement).value.trim())}
    />`;
  }

  render() {
    const hass = this.hass;
    if (!hass) return nothing;
    return html`<div class="filters">
        ${this._filter("_entity", "Entity id")}
        ${this._filter("_label", "Label")} ${this._filter("_tag", "Tag")}
        <label class="muted">
          <input
            type="checkbox"
            class="general-only"
            .checked=${this._general}
            @change=${(e: Event) =>
              (this._general = (e.target as HTMLInputElement).checked)}
          />
          General only
        </label>
      </div>
      ${this._items === null
        ? html`<div class="empty muted">Loading…</div>`
        : this._items.length
          ? html`<ul>
              ${this._items.map(
                (a) =>
                  html`<li
                    @click=${() =>
                      this.dispatchEvent(
                        new CustomEvent("show-annotation", {
                          detail: { annotation: a },
                          bubbles: true,
                          composed: true,
                        })
                      )}
                  >
                    <span class="dot" style="background:${colorFor(a)}"></span>
                    <span class="meta">
                      <span class="label">${a.label}</span>
                      <span class="muted">
                        · ${when(hass, a)}
                        ${a.entity_ids.length
                          ? a.entity_ids
                              .map((id) => `· ${meterText(hass, a, id)}`)
                              .join(" ")
                          : "· General"}
                        ${a.tags.length ? `· #${a.tags.join(" #")}` : ""}
                      </span>
                    </span>
                  </li>`
              )}
            </ul>`
          : html`<div class="empty muted">No annotations match.</div>`}`;
  }
}

/** "Wed, Dec 9, 5:21–5:33 PM", in HA's zone and 12/24 h. */
function when(hass: HassLike, a: Annotation): string {
  const opts = timeOpts(hass);
  return `${dateText(a.start, opts)}, ${clockSpan(a.start, a.end, opts)}`;
}

/** "Gas meter 18 ft³": an entity with its own amount, "≈18 ft³" when
 * measured for one saved without an amount (not stored), "no change" for a
 * ticked meter that didn't change, and a power sensor's draw. Exported for
 * tests. */
export function meterText(hass: HassLike, a: Annotation, id: string): string {
  const name = entityName(hass, id);
  // A moment is just its time: no amount, no length.
  if (a.end === null) return name;
  const unit = entityUnit(hass, id);
  const part = a.parts?.[id];
  const first = a.entity_ids[0] === id;
  if (a.entity_ids.length > 1 && part?.amount === 0 && part.start === null)
    return `${name} no change`;
  const saved = part?.amount ?? (first ? a.amount : null) ?? null;
  const amount = saved ?? a.estimated?.[id] ?? null;
  if (amount == null) return name;
  const prefix = saved == null ? "≈" : "";
  if (/^k?W$/.test(unit)) {
    // Energy is not what a power sensor shows: its draw, when known.
    const start = part?.start ?? a.start;
    const end = part?.end ?? a.end;
    if (end === null || end <= start) return name;
    return `${name} ${prefix}${formatDraw(amount / ((end - start) / 3_600_000), unit)}`;
  }
  return `${name} ${prefix}${formatAmount(amount, unit)}`;
}

if (!customElements.get("annotations-list")) {
  customElements.define("annotations-list", AnnotationsList);
}
