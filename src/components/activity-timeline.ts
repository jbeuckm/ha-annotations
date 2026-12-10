import { LitElement, css, html, nothing, svg } from "lit";
import { fetchNotes } from "../lib/api";
import { buildLanes, dayBounds, type Lane } from "../lib/lanes";
import type { HassLike } from "../lib/types";

const WIDTH = 1000;
const LABEL_W = 140;
const LANE_H = 32;
const AXIS_H = 24;

/** One lane per activity for a day, from Data Points range notes. */
export class ActivityTimeline extends LitElement {
  static properties = {
    hass: { attribute: false },
    day: { attribute: false },
    _lanes: { state: true },
    _loading: { state: true },
  };

  declare hass?: HassLike;
  declare day: number;
  declare _lanes: Lane[];
  declare _loading: boolean;

  private _loadedKey = "";

  constructor() {
    super();
    this.day = Date.now();
    this._lanes = [];
    this._loading = false;
  }

  static styles = css`
    :host {
      display: block;
    }
    nav {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
    }
    nav .day {
      font-weight: 500;
      min-width: 12em;
      text-align: center;
    }
    button {
      font: inherit;
      cursor: pointer;
      border-radius: 16px;
      border: 1px solid var(--divider-color, #ccc);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      padding: 4px 12px;
    }
    svg {
      width: 100%;
      display: block;
    }
    .empty {
      padding: 16px;
      color: var(--secondary-text-color);
    }
  `;

  protected updated(): void {
    if (!this.hass) return;
    const [start] = dayBounds(this.day);
    const key = String(start);
    if (key === this._loadedKey) return;
    this._loadedKey = key;
    void this.reload();
  }

  async reload(): Promise<void> {
    if (!this.hass) return;
    const [start, end] = dayBounds(this.day);
    this._loading = true;
    const notes = await fetchNotes(this.hass, new Date(start), new Date(end));
    this._lanes = buildLanes(notes, start, end);
    this._loading = false;
  }

  private _shift(days: number) {
    const next = new Date(this.day);
    next.setDate(next.getDate() + days);
    this.day = next.getTime();
  }

  private _renderChart() {
    const [start, end] = dayBounds(this.day);
    const x = (ms: number) =>
      LABEL_W + ((ms - start) / (end - start)) * (WIDTH - LABEL_W - 8);
    const height = AXIS_H + this._lanes.length * LANE_H + 8;
    const hours = [0, 3, 6, 9, 12, 15, 18, 21, 24];
    return html`<svg
      viewBox="0 0 ${WIDTH} ${height}"
      role="img"
      aria-label="Activities by time of day"
    >
      ${hours.map((h) => {
        const hx = x(start + h * 3_600_000);
        return svg`<line x1=${hx} x2=${hx} y1=${AXIS_H - 4} y2=${height} stroke="var(--divider-color, #ddd)"></line>
          <text x=${hx} y="14" text-anchor="middle" font-size="12" fill="var(--secondary-text-color)">${String(h).padStart(2, "0")}:00</text>`;
      })}
      ${this._lanes.map((lane, i) => {
        const y = AXIS_H + i * LANE_H;
        return svg`<g class="lane">
          <text x="8" y=${y + LANE_H / 2 + 4} font-size="13" fill="var(--primary-text-color)">${lane.label}</text>
          ${lane.bars.map(
            (bar) =>
              svg`<rect x=${x(bar.start)} y=${y + 6} width=${Math.max(3, x(bar.end) - x(bar.start))} height=${LANE_H - 12} rx="4" fill="var(--primary-color, #03a9f4)" opacity="0.75"><title>${bar.title}</title></rect>`
          )}
        </g>`;
      })}
    </svg>`;
  }

  render() {
    const dayLabel = new Date(this.day).toLocaleDateString(
      this.hass?.locale?.language,
      { weekday: "long", day: "numeric", month: "long" }
    );
    return html`<nav>
        <button @click=${() => this._shift(-1)} aria-label="Previous day">
          ‹
        </button>
        <span class="day">${dayLabel}</span>
        <button @click=${() => this._shift(1)} aria-label="Next day">›</button>
        <button @click=${() => (this.day = Date.now())}>Today</button>
      </nav>
      ${this._lanes.length
        ? this._renderChart()
        : this._loading
          ? nothing
          : html`<div class="empty">
              No labelled activities on this day. Labels from the inbox show up
              here.
            </div>`}`;
  }
}

if (!customElements.get("household-activity-timeline")) {
  customElements.define("household-activity-timeline", ActivityTimeline);
}
