import { LitElement, css, html, nothing } from "lit";
import { listAnnotations } from "../lib/api";
import { clockSpan, dateText, timeOpts } from "../lib/axis";
import {
  entityName,
  entityUnit,
  costSuffix,
  formatAmount,
  formatCost,
  formatEnergy,
  isPowerUnit,
  noCostText,
} from "../lib/format";
import { colorFor } from "../lib/timeline";
import type { Annotation, HassLike } from "../lib/types";
import { noCost, noCostStyles } from "./no-cost";
import { buttonStyles } from "./shared-styles";

/** All annotations, with a live full-text search (label, note, tags,
 * entity names and ids, case-insensitive substrings, matches highlighted),
 * a date range and "General only". Emits `show-annotation` {annotation} to
 * open one on the timeline. */
export class AnnotationsList extends LitElement {
  static properties = {
    hass: { attribute: false },
    _items: { state: true },
    _query: { state: true },
    _from: { state: true },
    _to: { state: true },
    _general: { state: true },
  };

  declare hass?: HassLike;
  declare _items: Annotation[] | null;
  /** What is typed in the search box, matched as you type. */
  declare _query: string;
  /** The date range, as "YYYY-MM-DD" (local days), or "". */
  declare _from: string;
  declare _to: string;
  declare _general: boolean;
  private _key = "";

  constructor() {
    super();
    this._items = null;
    this._query = "";
    this._from = "";
    this._to = "";
    this._general = false;
  }

  static styles = [
    buttonStyles,
    noCostStyles,
    css`
      :host {
        display: block;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        padding: 12px 16px;
      }
      .filters input.search {
        flex: 1 1 14em;
        min-width: 0;
      }
      .filters label.range {
        display: inline-flex;
        gap: 4px;
        align-items: center;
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
      li:hover,
      li:focus-within {
        background: var(--secondary-background-color, #f7f7f7);
      }
      .meta:focus-visible {
        outline: 2px solid var(--primary-color, #03a9f4);
        outline-offset: 2px;
        border-radius: 2px;
      }
      mark {
        background: color-mix(
          in srgb,
          var(--primary-color, #03a9f4) 28%,
          transparent
        );
        color: inherit;
        border-radius: 2px;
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
      @media (max-width: 600px) {
        .meta {
          min-height: 44px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
      }
      .note {
        display: block;
        font-size: 0.9em;
      }
      .empty {
        padding: 16px;
      }
    `,
  ];

  protected updated(): void {
    const key = `${this._from}|${this._to}|${this._general}`;
    if (this.hass && key !== this._key) {
      this._key = key;
      void this.refresh();
    }
  }

  async refresh(): Promise<void> {
    if (!this.hass) return;
    const day = (value: string, end: boolean): number | undefined => {
      if (!value) return undefined;
      const ms = new Date(`${value}T00:00`).getTime();
      return Number.isFinite(ms) ? ms + (end ? 86_400_000 : 0) : undefined;
    };
    this._items = await listAnnotations(this.hass, {
      start_ms: day(this._from, false),
      end_ms: day(this._to, true),
      general: this._general || undefined,
      limit: 2000,
    });
  }

  render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const terms = searchTerms(this._query);
    const shown = (this._items ?? []).filter((a) =>
      matchesSearch(hass, a, terms)
    );
    return html`<div class="filters">
        <input
          class="search"
          type="search"
          placeholder="Search labels, notes, tags, entities"
          aria-label="Search"
          .value=${this._query}
          @input=${(e: Event) =>
            (this._query = (e.target as HTMLInputElement).value)}
        />
        <label class="range muted"
          >From
          <input
            class="from"
            type="date"
            aria-label="From"
            .value=${this._from}
            @change=${(e: Event) =>
              (this._from = (e.target as HTMLInputElement).value)}
          />
        </label>
        <label class="range muted"
          >to
          <input
            class="to"
            type="date"
            aria-label="To"
            .value=${this._to}
            @change=${(e: Event) =>
              (this._to = (e.target as HTMLInputElement).value)}
          />
        </label>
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
        : shown.length
          ? html`<ul>
              ${shown.map((a) => {
                const meters = a.entity_ids.length
                  ? a.entity_ids.map((id) => {
                      const why = a.cost_missing?.[id];
                      return html`·
                      ${highlight(meterText(hass, a, id), terms)}${why &&
                      a.end !== null
                        ? html` · ${noCost(noCostText(why, timeOpts(hass)))}`
                        : nothing} `;
                    })
                  : "· General";
                const open = () =>
                  this.dispatchEvent(
                    new CustomEvent("show-annotation", {
                      detail: { annotation: a },
                      bubbles: true,
                      composed: true,
                    })
                  );
                // The row's text is its button's name, label first; Tab
                // reaches it, and Enter or Space opens it.
                return html`<li @click=${open}>
                  <span class="dot" style="background:${colorFor(a)}"></span>
                  <span
                    class="meta"
                    role="button"
                    tabindex="0"
                    @keydown=${(e: KeyboardEvent) => {
                      if (e.key !== "Enter" && e.key !== " ") return;
                      e.preventDefault();
                      open();
                    }}
                  >
                    <span class="label">${highlight(a.label, terms)}</span>
                    <span class="muted">
                      · ${when(hass, a)}
                      ${meters}${a.entity_ids.length ? totalText(hass, a) : ""}
                      ${a.tags.length
                        ? highlight(`· #${a.tags.join(" #")}`, terms)
                        : ""}
                      ${idHits(a, terms)}
                    </span>
                    ${a.note
                      ? html`<span class="note muted"
                          >${highlight(noteExcerpt(a.note, terms), terms)}</span
                        >`
                      : nothing}
                  </span>
                </li>`;
              })}
            </ul>`
          : html`<div class="empty muted">No annotations match.</div>`}`;
  }
}

/** Search words: each must be found somewhere in the annotation. */
export function searchTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function matchesAny(text: string, terms: string[]): boolean {
  const lower = text.toLowerCase();
  return terms.some((t) => lower.includes(t));
}

/** Whether every search word is in the label, note, tags, or an entity's
 * name or id (case-insensitive, anywhere in a word). Exported for tests. */
export function matchesSearch(
  hass: HassLike,
  a: Annotation,
  terms: string[]
): boolean {
  if (!terms.length) return true;
  const haystack = [
    a.label,
    a.note,
    ...a.tags,
    ...a.entity_ids,
    ...a.entity_ids.map((id) => entityName(hass, id)),
    a.entity_ids.length ? "" : "general",
  ]
    .join("\n")
    .toLowerCase();
  return terms.every((t) => haystack.includes(t));
}

/** Entity ids that matched but aren't shown (only names are): " · sensor.x". */
function idHits(a: Annotation, terms: string[]) {
  if (!terms.length) return "";
  const ids = a.entity_ids.filter((id) => matchesAny(id, terms));
  return ids.length ? highlight(` · ${ids.join(", ")}`, terms) : "";
}

/** The part of a long note around the first match. */
function noteExcerpt(note: string, terms: string[], width = 140): string {
  const flat = note.replace(/\s+/g, " ").trim();
  if (flat.length <= width) return flat;
  const lower = flat.toLowerCase();
  const at = Math.min(
    ...terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0),
    Number.MAX_SAFE_INTEGER
  );
  if (at === Number.MAX_SAFE_INTEGER) return `${flat.slice(0, width)}…`;
  const start = Math.max(0, at - 40);
  const cut = flat.slice(start, start + width);
  return `${start ? "…" : ""}${cut}${start + width < flat.length ? "…" : ""}`;
}

/** Text with each search word's matches in <mark>. */
export function highlight(text: string, terms: string[]) {
  if (!terms.length || !text) return text;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  const pieces = text.split(pattern);
  return pieces.map((piece, i) =>
    i % 2 === 1 ? html`<mark>${piece}</mark>` : piece
  );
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
  if (a.entity_ids.length > 1 && part?.amount === 0) return `${name} no change`;
  const saved = part?.amount ?? (first ? a.amount : null) ?? null;
  const amount = saved ?? a.estimated?.[id] ?? null;
  if (amount == null) return name;
  const prefix = saved == null ? "≈" : "";
  // What it cost at the Energy dashboard's prices, where one applies; none
  // on a meter another one prices for (grid import beside the EV charger).
  const own = a.costs?.[id];
  const cost =
    own?.counted === false ? "" : costSuffix(own, hass.locale?.language);
  if (isPowerUnit(unit)) {
    // A power sensor's amount is the energy it used over the span.
    return `${name} ${prefix}${formatEnergy(amount, unit, hass.locale?.language)}${cost}`;
  }
  return `${name} ${prefix}${formatAmount(amount, unit, hass.locale?.language)}${cost}`;
}

/** " · total $0.47" for an annotation priced on more than one meter, and
 * " · $6.04 priced from: EV charger" where a meter on it doesn't count
 * (one event, one price). */
export function totalText(hass: HassLike, a: Annotation): string {
  const costs = Object.values(a.costs ?? {});
  if (!a.cost || costs.length < 2) return "";
  const money = formatCost(
    a.cost.total,
    a.cost.currency,
    hass.locale?.language
  );
  const counted = costs.filter((c) => c.counted !== false).length;
  const from = a.cost.priced_by ?? [];
  if (counted < costs.length && from.length) {
    const names = from.map((id) => entityName(hass, id)).join(", ");
    // One meter priced it: its cost is beside it already, so not again
    // after another meter's amount (it read as that meter's cost).
    return counted > 1
      ? ` · total ${money}, priced from: ${names}`
      : ` · priced from: ${names}`;
  }
  return ` · total ${money}`;
}

if (!customElements.get("annotations-list")) {
  customElements.define("annotations-list", AnnotationsList);
}
