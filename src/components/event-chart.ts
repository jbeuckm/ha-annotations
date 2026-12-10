import { LitElement, css, html, nothing, svg } from "lit";
import { fetchHistory, type HistoryPoint } from "../lib/api";
import { chartGeometry } from "../lib/chart";
import type { ActivityEvent, HassLike } from "../lib/types";

const WIDTH = 240;
const HEIGHT = 48;
const MARGIN_MS = 30 * 60_000;

/** A small step chart of one meter around an event, with the span shaded. */
export class ActivityEventChart extends LitElement {
  static properties = {
    hass: { attribute: false },
    event: { attribute: false },
    entityId: { attribute: "entity-id" },
    _points: { state: true },
  };

  declare hass?: HassLike;
  declare event?: ActivityEvent;
  declare entityId?: string;
  declare _points: HistoryPoint[] | null;

  private _loadedKey = "";

  constructor() {
    super();
    this._points = null;
  }

  static styles = css`
    :host {
      display: block;
    }
    svg {
      width: 100%;
      height: 48px;
      display: block;
    }
    .span {
      fill: var(--primary-color, #03a9f4);
      opacity: 0.18;
    }
    .line {
      fill: none;
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 1.5;
    }
  `;

  protected updated(): void {
    if (!this.hass || !this.event || !this.entityId) return;
    const key = `${this.event.id}|${this.entityId}|${this.event.end}`;
    if (key === this._loadedKey) return;
    this._loadedKey = key;
    const from = new Date(this.event.start - MARGIN_MS);
    const to = new Date(this.event.end + MARGIN_MS);
    fetchHistory(this.hass, this.entityId, from, to)
      .then((points) => {
        this._points = points;
      })
      .catch(() => {
        this._points = [];
      });
  }

  render() {
    if (!this.event) return nothing;
    const from = this.event.start - MARGIN_MS;
    const to = this.event.end + MARGIN_MS;
    const { path, spanX } = chartGeometry(
      this._points ?? [],
      from,
      to,
      [this.event.start, this.event.end],
      WIDTH,
      HEIGHT
    );
    return html`<svg
      viewBox="0 0 ${WIDTH} ${HEIGHT}"
      preserveAspectRatio="none"
      role="img"
      aria-label="Meter reading around the event"
    >
      ${svg`<rect class="span" x=${spanX[0]} y="0" width=${spanX[1] - spanX[0]} height=${HEIGHT}></rect>`}
      ${path ? svg`<path class="line" d=${path}></path>` : nothing}
    </svg>`;
  }
}

if (!customElements.get("household-activity-event-chart")) {
  customElements.define("household-activity-event-chart", ActivityEventChart);
}
