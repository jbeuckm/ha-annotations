import { LitElement, css, html, nothing } from "lit";
import { listAnnotations } from "../lib/api";
import { clockSpan, dateText, timeOpts } from "../lib/axis";
import { entityName, entityUnit, formatAmount } from "../lib/format";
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
                        · ${when(hass, a)} ${amountOf(hass, a)}
                        ${a.entity_ids.length
                          ? `· ${a.entity_ids.map((id) => entityName(hass, id)).join(", ")}`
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

/** "· 18 ft³" on its first entity, or "· ≈18 ft³" measured for one saved
 * without an amount (not stored). Power sensors' energy is left out. */
function amountOf(hass: HassLike, a: Annotation): string {
  const first = a.entity_ids[0];
  if (!first) return "";
  const unit = entityUnit(hass, first);
  if (/^k?W$/.test(unit)) return "";
  const saved = a.parts?.[first]?.amount ?? a.amount;
  if (saved != null) return `· ${formatAmount(saved, unit)}`;
  const measured = a.estimated?.[first];
  return measured != null ? `· ≈${formatAmount(measured, unit)}` : "";
}

if (!customElements.get("annotations-list")) {
  customElements.define("annotations-list", AnnotationsList);
}
