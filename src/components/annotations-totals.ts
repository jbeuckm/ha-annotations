import { LitElement, css, html, nothing } from "lit";
import { CHANGED_EVENT, fetchTotals } from "../lib/api";
import {
  clockTime,
  dateText,
  dayTimeShort,
  timeOpts,
  zonedTime,
} from "../lib/axis";
import { colorScheme, entityName, formatCost, noCostText } from "../lib/format";
import {
  amountsText,
  changeText,
  chartMetric,
  chartScale,
  costText,
  headline,
  type ChartMetric,
} from "../lib/totals";
import type { HassLike, Totals, TotalsPeriod, TotalsRow } from "../lib/types";
import { noCost, noCostStyles } from "./no-cost";
import { meterColor, type MeterKind } from "../lib/meters";
import { weatherLines } from "../lib/weather";
import { buttonStyles } from "./shared-styles";

const DAY = 86_400_000;
/** The period choices: Today and Yesterday are days (‹ › page on from
 * them); `back` is how many periods before the current one. */
const PERIODS: Array<{
  id: string;
  period: TotalsPeriod;
  text: string;
  back?: number;
}> = [
  { id: "today", period: "day", text: "Today", back: 0 },
  { id: "yesterday", period: "day", text: "Yesterday", back: 1 },
  { id: "week", period: "week", text: "Week" },
  { id: "month", period: "month", text: "Month" },
  { id: "custom", period: "custom", text: "Custom" },
];

/** "YYYY-MM-DD" in the browser's zone, for date inputs. */
function dateInput(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Totals per label over a day, week, month or custom period: how many,
 * how much each meter used and what it cost at the Energy dashboard's
 * prices, beside the period before, with a bar per label. */
export class AnnotationsTotals extends LitElement {
  static properties = {
    hass: { attribute: false },
    _period: { state: true },
    _anchor: { state: true },
    _from: { state: true },
    _to: { state: true },
    _oneOffs: { state: true },
    _whole: { state: true },
    _totals: { state: true },
    _error: { state: true },
  };

  declare hass?: HassLike;
  declare _period: TotalsPeriod;
  /** A time inside the period shown (‹ › move it). */
  declare _anchor: number;
  /** A custom period's first and last day, "YYYY-MM-DD". */
  declare _from: string;
  declare _to: string;
  declare _oneOffs: boolean;
  /** A period in progress against the whole period before, not against
   * the same point in it (the default: like with like). */
  declare _whole: boolean;
  declare _totals: Totals | null;
  declare _error: string;
  private _asked = "";
  private _unsubscribe?: () => void;

  constructor() {
    super();
    this._period = "week";
    this._anchor = Date.now();
    this._to = dateInput(Date.now());
    this._from = dateInput(Date.now() - 29 * DAY);
    this._oneOffs = true;
    this._whole = false;
    this._totals = null;
    this._error = "";
  }

  static styles = [
    buttonStyles,
    noCostStyles,
    css`
      :host {
        display: block;
        padding: 12px 16px 16px;
        container-type: inline-size;
      }
      .controls {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 12px;
        align-items: center;
      }
      [role="radiogroup"] {
        display: inline-flex;
        gap: 4px;
      }
      [role="radio"][aria-checked="true"] {
        background: var(--primary-color, #03a9f4);
        border-color: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
      }
      .nav {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      .nav .range {
        min-width: 9em;
        text-align: center;
        font-weight: 500;
      }
      label.check {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      .note {
        margin: 8px 0 0;
        font-size: 0.9em;
      }
      figure {
        margin: 16px 0 8px;
      }
      figcaption {
        font-weight: 500;
        margin-bottom: 6px;
      }
      .legend {
        display: flex;
        gap: 12px;
        font-size: 0.85em;
        margin-bottom: 6px;
      }
      .swatch {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 2px;
        margin-right: 4px;
        vertical-align: -1px;
      }
      .chart {
        display: grid;
        grid-template-columns: minmax(5em, 9em) 1fr;
        column-gap: 8px;
        row-gap: 6px;
        align-items: center;
      }
      .chart .name {
        text-align: right;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 0.9em;
      }
      .track {
        position: relative;
        height: 22px;
      }
      .bar,
      .before {
        position: absolute;
        left: 0;
        border-radius: 0 4px 4px 0;
      }
      .bar {
        top: 0;
        height: 14px;
        background: var(--primary-color, #03a9f4);
      }
      .before {
        top: 16px;
        height: 4px;
        background: var(--secondary-text-color, #888);
        opacity: 0.55;
      }
      .unlabeled .bar {
        background: var(--disabled-text-color, #bdbdbd);
      }
      .value {
        position: absolute;
        top: -1px;
        font-size: 0.8em;
        white-space: nowrap;
        padding-left: 4px;
      }
      .axis {
        position: relative;
        height: 1.4em;
        border-top: 1px solid var(--divider-color, #ccc);
        font-size: 0.78em;
        color: var(--secondary-text-color);
      }
      .axis span {
        position: absolute;
        top: 2px;
        transform: translateX(-50%);
        white-space: nowrap;
      }
      .axis span:first-child {
        transform: none;
      }
      .axis span:last-child {
        transform: translateX(-100%);
      }
      .axis-title {
        grid-column: 2;
        text-align: center;
        font-size: 0.8em;
        color: var(--secondary-text-color);
      }
      .y-title {
        font-size: 0.8em;
        color: var(--secondary-text-color);
        text-align: right;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 12px;
      }
      th,
      td {
        padding: 6px 8px 6px 0;
        text-align: left;
        vertical-align: top;
      }
      th {
        font-weight: 500;
        font-size: 0.85em;
        color: var(--secondary-text-color);
        border-bottom: 1px solid var(--divider-color, #ddd);
      }
      td.num,
      th.num {
        text-align: right;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      /* A right-aligned count beside left-aligned use: room between them,
         or "1" and "4.45 kWh" read as one number. */
      td.num + td.used-col,
      th.num + th.used-col {
        padding-left: 24px;
      }
      td.change,
      th.change {
        white-space: normal;
      }
      td.num .sub {
        white-space: normal;
      }
      tr.unlabeled td {
        color: var(--secondary-text-color);
        font-style: italic;
      }
      .sub {
        display: block;
        font-size: 0.85em;
        color: var(--secondary-text-color);
        font-style: normal;
      }
      .used-inline {
        display: none;
      }
      .weather {
        margin: 8px 0;
        padding: 8px 16px;
        border-radius: var(--ha-card-border-radius, 12px);
        border: 1px solid var(--divider-color, #ddd);
      }
      .weather h3 {
        margin: 4px 0;
        font-size: 1em;
        font-weight: 500;
      }
      .weather ul {
        margin: 4px 0;
        padding-left: 18px;
      }
      .weather p {
        margin: 4px 0;
      }
      .weather-sentence {
        font-weight: 500;
      }
      .headline {
        margin: 12px 0 4px;
        padding: 12px 16px;
        border-radius: var(--ha-card-border-radius, 12px);
        border: 1px solid var(--divider-color, #ddd);
        background: var(--card-background-color, #fff);
      }
      .headline .lead {
        margin: 0 0 8px;
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 8px;
        font-size: 1.05em;
      }
      .headline .lead-before {
        margin: -4px 0 10px;
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 8px;
      }
      .headline .how {
        flex-basis: 100%;
      }
      .headline .figure {
        font-size: 1.35em;
        font-variant-numeric: tabular-nums;
      }
      .headline .figure.prev-figure {
        font-size: 1.1em;
        font-weight: 500;
      }
      .kinds {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 4px;
      }
      .kind {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 8px;
        font-variant-numeric: tabular-nums;
      }
      .kind .dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        align-self: center;
        background: var(--secondary-text-color, #888);
      }

      .kind-name {
        font-weight: 500;
        min-width: 6.5em;
      }
      .headline .small {
        margin: 6px 0 0;
        font-size: 0.8em;
      }
      .new-chip {
        display: inline-block;
        padding: 0 8px;
        border-radius: 10px;
        font-size: 0.8em;
        font-style: normal;
        border: 1px solid var(--divider-color, #ccc);
        color: var(--secondary-text-color);
      }
      .up {
        color: var(--error-color, #db4437);
      }
      .down {
        color: var(--success-color, #43a047);
      }
      /* A phone: what was used goes under the label. */
      @container (max-width: 560px) {
        .used-col {
          display: none;
        }
        .used-inline {
          display: block;
        }
        .chart {
          grid-template-columns: minmax(4em, 6.5em) 1fr;
        }
      }
    `,
  ];

  connectedCallback(): void {
    super.connectedCallback();
    void this._subscribe();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubscribe?.();
    this._unsubscribe = undefined;
  }

  private async _subscribe() {
    const subscribe = this.hass?.connection.subscribeEvents;
    if (!subscribe || this._unsubscribe) return;
    try {
      this._unsubscribe = await subscribe.call(
        this.hass!.connection,
        () => void this.reload(true),
        CHANGED_EVENT
      );
    } catch {
      // Not allowed for non-admins; changing the period reloads anyway.
    }
  }

  private _query() {
    if (this._period === "custom") {
      // Midnights in the zone the other periods are cut in, as shown.
      const zone = this._periodOpts().timeZone;
      const midnight = (date: string, days = 0) => {
        const [y, mo, d] = date.split("-").map(Number);
        return zonedTime(y, mo, d + days, 0, zone);
      };
      const start = midnight(this._from);
      const end = midnight(this._to, 1);
      return {
        period: this._period,
        start_ms: start,
        end_ms: Math.max(end, midnight(this._from, 1)),
        include_one_offs: this._oneOffs,
        compare: this._compareMode(),
      };
    }
    return {
      period: this._period,
      anchor_ms: Math.round(this._anchor),
      include_one_offs: this._oneOffs,
      compare: this._compareMode(),
    };
  }

  private _compareMode(): "previous" | "elapsed" {
    return this._whole ? "previous" : "elapsed";
  }

  /** The period before, in words: "yesterday" (before today), "the day
   * before", "last week", "last month", "the period before". */
  private _lastText(): string {
    const t = this._totals;
    if (this._period === "day")
      return t && t.start <= Date.now() && Date.now() < t.end
        ? "yesterday"
        : "the day before";
    if (this._period === "custom") return "the period before";
    return `last ${this._periodWord()}`;
  }

  /** "Today so far", "This week so far". */
  private _soFarText(): string {
    return this._period === "day"
      ? "Today so far"
      : `This ${this._periodWord()} so far`;
  }

  /** "Yesterday, same time" (the default: as far into the period before
   * as this one has got) or "All of yesterday", for a period in progress. */
  private _compareSwitch(t: Totals | null) {
    if (!t || t.end <= Date.now()) return nothing;
    const last = this._lastText();
    const Last = last[0].toUpperCase() + last.slice(1);
    return html`<div
      class="compare-switch"
      role="radiogroup"
      aria-label="Compare with"
    >
      <button
        role="radio"
        class="so-far-switch"
        aria-checked=${this._whole ? "false" : "true"}
        @click=${() => (this._whole = false)}
      >
        ${Last}, same time
      </button>
      <button
        role="radio"
        class="whole-switch"
        aria-checked=${this._whole ? "true" : "false"}
        @click=${() => (this._whole = true)}
      >
        All of ${last}
      </button>
    </div>`;
  }

  protected updated(): void {
    if (!this._unsubscribe) void this._subscribe();
    void this.reload();
  }

  /** Fetch the totals for the period chosen (again with `force`). */
  async reload(force = false): Promise<void> {
    if (!this.hass) return;
    const query = this._query();
    const key = JSON.stringify(query);
    if (key === this._asked && !force) return;
    this._asked = key;
    try {
      const totals = await fetchTotals(this.hass, query);
      if (key !== this._asked) return;
      this._totals = totals;
      this._error = "";
    } catch (err) {
      this._error = err instanceof Error ? err.message : String(err);
    }
  }

  private _step(direction: -1 | 1) {
    const t = this._totals;
    if (!t) return;
    // Into the middle of the period before or after.
    this._anchor =
      direction < 0
        ? (t.previous_start + t.previous_end) / 2
        : t.end + (t.end - t.start) / 2;
  }

  /** How a period's dates and times are written: in the zone the server
   * cuts periods in (its midnights), whatever zone other times are shown
   * in, so a week reads Monday to Sunday. */
  private _periodOpts() {
    const opts = timeOpts(this.hass);
    return { ...opts, timeZone: this.hass?.config?.time_zone ?? opts.timeZone };
  }

  private _rangeText(start: number, end: number): string {
    const opts = this._periodOpts();
    const last = end - 1;
    if (this._period === "day") return dateText(start, opts);
    if (this._period === "month")
      return new Intl.DateTimeFormat(opts.language, {
        month: "long",
        year: "numeric",
        timeZone: opts.timeZone,
      }).format(start);
    const first = dateText(start, opts);
    const final = dateText(last, opts);
    // A period cut short ("so far") may be one day: "Mon, Dec 7".
    return first === final ? first : `${first} – ${final}`;
  }

  private _periodWord(): string {
    return { day: "day", week: "week", month: "month", custom: "period" }[
      this._period
    ];
  }

  /** Whether a period choice is the one shown: Today or Yesterday only
   * while the day shown is that day. */
  private _isChosen(p: (typeof PERIODS)[number]): boolean {
    if (this._period !== p.period) return false;
    if (p.back === undefined) return true;
    const t = this._totals;
    const at = Date.now() - p.back * DAY;
    return t ? t.start <= at && at < t.end : p.back === 0;
  }

  private _controls() {
    const t = this._totals;
    const now = Date.now();
    return html`<div class="controls">
      <div role="radiogroup" aria-label="Period">
        ${PERIODS.map(
          (p) =>
            html`<button
              role="radio"
              class="period-${p.id}"
              aria-checked=${this._isChosen(p) ? "true" : "false"}
              @click=${() => {
                this._period = p.period;
                this._anchor = Date.now() - (p.back ?? 0) * DAY;
              }}
            >
              ${p.text}
            </button>`
        )}
      </div>
      ${this._period === "custom"
        ? html`<label
              >From
              <input
                type="date"
                .value=${this._from}
                max=${this._to}
                @change=${(e: Event) =>
                  (this._from = (e.target as HTMLInputElement).value)}
            /></label>
            <label
              >to
              <input
                type="date"
                .value=${this._to}
                min=${this._from}
                @change=${(e: Event) =>
                  (this._to = (e.target as HTMLInputElement).value)}
            /></label>`
        : html`<div class="nav">
            <button
              class="quiet"
              title=${`Previous ${this._periodWord()}`}
              aria-label=${`Previous ${this._periodWord()}`}
              @click=${() => this._step(-1)}
            >
              ‹
            </button>
            <span class="range"
              >${t ? this._rangeText(t.start, t.end) : "…"}${t && t.end > now
                ? html` <span class="muted so-far">· so far</span>`
                : nothing}</span
            >
            <button
              class="quiet"
              title=${`Next ${this._periodWord()}`}
              aria-label=${`Next ${this._periodWord()}`}
              ?disabled=${!t || t.end > now}
              @click=${() => this._step(1)}
            >
              ›
            </button>
          </div>`}
      <label class="check"
        ><input
          type="checkbox"
          class="one-offs"
          .checked=${this._oneOffs}
          @change=${(e: Event) =>
            (this._oneOffs = (e.target as HTMLInputElement).checked)}
        />Include one-offs</label
      >
      ${this._compareSwitch(t)}
    </div>`;
  }

  private _chart(t: Totals, metric: ChartMetric) {
    // Labels only: the meters' unlabeled use (often most of it) would
    // dwarf them; it is in the table.
    const rows = t.rows.filter(
      (r) =>
        !r.unlabeled && (metric.value(r) > 0 || metric.value(r.previous) > 0)
    );
    if (!rows.length) return nothing;
    const { ticks, max } = chartScale(rows, metric);
    const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
    const word = this._periodWord();
    // A legend entry only for bars that are drawn.
    const hasNow = rows.some((r) => metric.value(r) > 0);
    const hasBefore = rows.some((r) => metric.value(r.previous) > 0);
    return html`<figure aria-label=${`${metric.title} per label`}>
      <figcaption>${metric.title} per label</figcaption>
      <div class="legend" aria-hidden="true">
        ${hasNow
          ? html`<span
              ><span
                class="swatch"
                style="background: var(--primary-color, #03a9f4)"
              ></span
              >This ${word}</span
            >`
          : nothing}
        ${hasBefore
          ? html`<span
              ><span
                class="swatch"
                style="background: var(--secondary-text-color, #888); opacity: 0.55"
              ></span
              >${t.so_far
                ? `Previous ${word}, same point`
                : `Previous ${word}`}</span
            >`
          : nothing}
      </div>
      <div class="chart">
        <span class="y-title">Label</span><span></span>
        ${rows.map((r) => {
          const now = metric.value(r);
          const before = metric.value(r.previous);
          const tip = `${r.label}: ${metric.format(now)} this ${word}, ${metric.format(before)} the ${word} before`;
          return html`<span class="name" title=${r.label}>${r.label}</span>
            <div
              class="track ${r.unlabeled ? "unlabeled" : ""}"
              title=${tip}
              role="img"
              aria-label=${tip}
            >
              <div class="bar" style="width: ${pct(now)}"></div>
              <div class="before" style="width: ${pct(before)}"></div>
              <span
                class="value"
                style="left: min(${pct(now)}, calc(100% - 4.5em))"
                >${metric.format(now)}</span
              >
            </div>`;
        })}
        <span></span>
        <div class="axis" aria-hidden="true">
          ${ticks.map(
            (v) =>
              html`<span style="left: ${pct(v)}"
                >${metric.tick(
                  v,
                  ticks.every((x) => Number.isInteger(x))
                )}</span
              >`
          )}
        </div>
        <span class="axis-title">${metric.title}</span>
      </div>
    </figure>`;
  }

  private _row(r: TotalsRow) {
    const locale = this.hass?.locale?.language;
    // Something before (annotations, or a meter's use from history or its
    // statistics) is never "new", priced then or not.
    const had =
      r.previous.count > 0 ||
      r.previous.cost != null ||
      Object.values(r.previous.amounts ?? {}).some((v) => v > 0);
    const has =
      r.count > 0 ||
      r.cost != null ||
      Object.values(r.amounts ?? {}).some((v) => v > 0);
    const cost = costText(r, locale);
    // A delta only beside a figure before; otherwise a small "new" chip.
    const change = !had
      ? ""
      : r.change.cost && r.previous.cost != null
        ? changeText(
            r.change.cost,
            (n) =>
              formatCost(n, r.currency ?? r.previous.currency ?? "USD", locale),
            true
          )
        : r.unlabeled
          ? ""
          : changeText(r.change.count, (n) => `${n}×`, true);
    const direction =
      (r.change.cost?.abs ?? r.change.count?.abs ?? 0) > 0 ? "up" : "down";
    const units = this._totals?.units ?? {};
    const name = (id: string) => entityName(this.hass!, id);
    const hourly = (f: { hourly?: boolean | null }, text: string) =>
      text && f.hourly ? `${text} (≈ hourly)` : text;
    const used = hourly(r, amountsText(r.amounts, units, name, locale));
    const opts = timeOpts(this.hass);
    // What it was before, only when there was something: no "0×" rows.
    const before = had
      ? [
          r.unlabeled || !r.previous.count ? "" : `${r.previous.count}×`,
          hourly(
            r.previous,
            amountsText(r.previous.amounts, units, name, locale)
          ),
          costText(r.previous, locale),
        ]
          .filter((p) => p)
          .join(" · ")
      : "";
    return html`<tr class=${r.unlabeled ? "unlabeled" : ""}>
      <td>
        ${r.label}
        ${r.one_offs
          ? html`<span class="sub"
              >${r.one_offs} one-off${r.one_offs === 1 ? "" : "s"}</span
            >`
          : nothing}
        ${r.unlabeled
          ? html`<span class="sub"
              >meters' use outside any annotation (the whole house less what
              each label's own meter measured)</span
            >`
          : nothing}
        ${(r.jumps ?? []).map(
          (j) =>
            html`<span class="sub jump"
              >includes a jump of
              ${j.amount.toLocaleString(locale, {
                maximumFractionDigits: 1,
              })}
              ${j.unit} on ${dayTimeShort(j.at, opts)} ·
              <a
                href=${`/annotations?entity=${encodeURIComponent(j.entity_id)}&start=${j.at - 30 * 60_000}&end=${j.at + 30 * 60_000}`}
                @click=${(ev: Event) => {
                  ev.preventDefault();
                  this.dispatchEvent(
                    new CustomEvent("show-span", {
                      detail: {
                        entity_id: j.entity_id,
                        start: j.at - 30 * 60_000,
                        end: j.at + 30 * 60_000,
                      },
                      bubbles: true,
                      composed: true,
                    })
                  );
                }}
                >View</a
              ></span
            >`
        )}
        <span class="sub used-inline">${used}</span>
      </td>
      <td class="num">${r.unlabeled ? "" : r.count}</td>
      <td class="used-col">${used || html`<span class="muted">—</span>`}</td>
      <td class="num">
        ${cost ||
        (r.why
          ? noCost(noCostText(r.why, opts))
          : html`<span class="muted">—</span>`)}
        ${r.partial_since
          ? html`<span class="sub partial"
              >(partial: no price before
              ${dayTimeShort(r.partial_since, opts)})</span
            >`
          : nothing}
        ${pricedFromText(r, name)
          ? html`<span class="sub priced-from"
              >${pricedFromText(r, name)}</span
            >`
          : nothing}
        ${r.unpriced && cost
          ? html`<span
              class="sub"
              title=${r.why ? noCostText(r.why, opts) : "Some have no price"}
              >+${r.unpriced} unpriced</span
            >`
          : nothing}
      </td>
      <td class="num change">
        ${!had && has
          ? html`<span class="new-chip" title="Nothing ${this._lastText()}"
              >new</span
            >`
          : change
            ? html`<span
                class=${r.change.cost && change !== "no change"
                  ? direction
                  : "new-or-same"}
                >${change}</span
              >`
            : nothing}
        ${before
          ? html`<span class="sub"
              >${this._lastText()}${this._totals?.so_far ? ", same time" : ""}:
              ${before}</span
            >`
          : nothing}
      </td>
    </tr>`;
  }

  /** "This week so far $12.30 vs last week, same time $10.95 (+12%)",
   * then each meter type's use and cost, labeled or not. */
  private _headline(t: Totals) {
    const hass = this.hass!;
    const locale = hass.locale?.language;
    const opts = timeOpts(hass);
    const found = headline(
      t.meters ?? [],
      (id) => entityName(hass, id),
      locale,
      (ms) => `${dateText(ms, opts)}, ${clockTime(ms, opts)}`
    );
    if (!found) return nothing;
    const inProgress = t.end > Date.now();
    const word = this._periodWord();
    const thisText =
      this._period === "day"
        ? inProgress
          ? "Today so far"
          : this._rangeText(t.start, t.end)
        : inProgress
          ? this._soFarText()
          : this._period === "custom"
            ? "This period"
            : `This ${word}`;
    const last = `${this._lastText()}${t.so_far ? " by now" : ""}`;
    const beforeText = `${last[0].toUpperCase()}${last.slice(1)}`;
    const notes = [
      ...(found.beforeNote.hourly ? ["≈ from hourly statistics"] : []),
      ...(found.beforeNote.approx ? ["≈ at the earliest known price"] : []),
      ...(found.beforeNote.from != null
        ? [
            `readings only from ${dateText(found.beforeNote.from, timeOpts(hass))}`,
          ]
        : []),
    ];
    const tone = (d: number) => (d > 0 ? "up" : d < 0 ? "down" : "");
    return html`<section class="headline" aria-label="Totals headline">
      <p class="lead">
        <span class="this">${thisText}:</span>
        <strong class="figure">${found.now || "—"}</strong>
      </p>
      <p class="lead-before">
        ${found.before && found.change
          ? html`<span class="pct ${tone(found.direction)}"
                >${found.change}</span
              >
              <span class="muted">than ${last}</span>
              <span class="prev-figure">(${found.before})</span>`
          : found.before
            ? html`<span class="muted">${beforeText}:</span>
                <strong class="figure prev-figure">${found.before}</strong>
                ${found.why
                  ? html`<span class="muted reason"
                      >— not compared: ${found.why}</span
                    >`
                  : nothing}`
            : html`<span class="muted">${beforeText}:</span>
                <span class="reason"
                  >${found.beforeReason === "no price"
                    ? "no price to compare (amounts below)"
                    : "no readings"}</span
                >`}
        ${notes.length
          ? html`<span class="muted small how">${notes.join(" · ")}</span>`
          : nothing}
      </p>
      <ul class="kinds">
        ${found.lines.map(
          (l) =>
            html`<li class="kind ${l.kind ?? "other"}">
              <span
                class="dot"
                aria-hidden="true"
                style="background: ${meterColor(
                  (l.kind as MeterKind | null) ?? null,
                  colorScheme(hass) === "dark"
                )}"
              ></span>
              <span class="kind-name">${l.name}</span>
              <span class="kind-now">${l.now}</span>
              ${l.before && l.change
                ? html`<span class="muted kind-before"
                    >—
                    ${l.use
                      ? html`<span class="pct-use">${l.use} use,</span> `
                      : nothing}<span class="pct ${tone(l.direction)}"
                      >${l.change}${l.basis === "amount"
                        ? " use"
                        : l.use
                          ? " cost"
                          : " use and cost"}</span
                    >
                    than
                    ${l.before}${l.basis === "amount"
                      ? " (cost not compared: part of it has no price)"
                      : ""}</span
                  >`
                : l.before
                  ? html`<span class="muted kind-before"
                      >vs
                      ${l.before}${l.why
                        ? ` (not compared: ${l.why})`
                        : ""}</span
                    >`
                  : html`<span class="muted kind-before"
                      >${last}: no readings</span
                    >`}
            </li>`
        )}
      </ul>
      <p class="muted small">Labeled and unlabeled use together.</p>
    </section>`;
  }

  /** Outdoor temperature beside the totals: heating or cooling degree-days
   * this period and the last, and use per degree-day. */
  private _weather(t: Totals) {
    const hass = this.hass!;
    const found = weatherLines(
      t.weather,
      (id) => entityName(hass, id),
      `${this._lastText()}${t.so_far ? " by now" : ""}`,
      hass.locale?.language
    );
    if (!found) return nothing;
    return html`<section class="weather" aria-label="Weather">
      <h3>Weather</h3>
      ${found.missing
        ? html`<p class="muted weather-missing">${found.missing}</p>`
        : html`<ul class="weather-lines">
              ${found.seasons.map(
                (line) => html`<li class="weather-season">${line}</li>`
              )}
              ${found.meters.map(
                (line) => html`<li class="weather-meter">${line}</li>`
              )}
            </ul>
            ${found.sentences.map(
              (line) => html`<p class="weather-sentence">${line}</p>`
            )}`}
    </section>`;
  }

  render() {
    if (!this.hass) return nothing;
    const t = this._totals;
    const locale = this.hass.locale?.language;
    const word = this._periodWord();
    return html`${this._controls()}
    ${this._error
      ? html`<p class="error">${this._error}</p>`
      : !t
        ? html`<p class="muted">Loading…</p>`
        : html`<p class="note muted">
              ${t.so_far
                ? `${this._soFarText()}, compared with ${this._lastText()} to the same time: ${this._rangeText(
                    t.previous_start,
                    t.previous_end
                  )} until ${clockTime(t.previous_end, this._periodOpts())}`
                : t.end > Date.now()
                  ? `${this._soFarText()}, compared with all of ${this._lastText()}: ${this._rangeText(
                      t.previous_start,
                      t.previous_end
                    )}`
                  : `Compared with ${this._rangeText(
                      t.previous_start,
                      t.previous_end
                    )}`}.
              ${t.priced
                ? "Costs are at the Energy dashboard's prices when each happened (grid price for electricity)."
                : "Set prices in the Energy dashboard to see costs."}
            </p>
            ${this._headline(t)} ${this._weather(t)}
            ${t.rows.length
              ? html`${this._chart(t, chartMetric(t, locale))}
                  <table>
                    <thead>
                      <tr>
                        <th>Label</th>
                        <th class="num">Times</th>
                        <th class="used-col">Used</th>
                        <th class="num">Cost</th>
                        <th class="num change">
                          vs ${this._lastText()}${t.so_far ? ", same time" : ""}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      ${t.rows.map((r) => this._row(r))}
                    </tbody>
                  </table>`
              : html`<p class="muted">
                  Nothing annotated this ${word} or the one before.
                </p>`}`}`;
  }
}

/** "priced from: EV charger" for a label on more than one meter, where one
 * of them prices it (several when its annotations differ: "EV charger 3,
 * Grid import 1"). "" otherwise. */
export function pricedFromText(
  r: TotalsRow,
  name: (id: string) => string
): string {
  const from = Object.entries(r.priced_by ?? {});
  if (r.unlabeled || !from.length) return "";
  const ids = Object.keys(r.amounts ?? {});
  if (ids.length < 2) return "";
  // Every meter counted (water and gas for a shower): no choice to explain.
  if (ids.every((id) => r.priced_by?.[id] === r.count)) return "";
  // The same meters for each: just their names.
  if (from.every(([, n]) => n === r.count))
    return `priced from: ${from.map(([id]) => name(id)).join(" + ")}`;
  return `priced from: ${from
    .sort((a, b) => b[1] - a[1])
    .map(([id, n]) => `${name(id)} ${n}`)
    .join(", ")}`;
}

if (!customElements.get("annotations-totals")) {
  customElements.define("annotations-totals", AnnotationsTotals);
}
