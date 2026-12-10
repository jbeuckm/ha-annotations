import { LitElement, css, html, nothing, svg } from "lit";
import {
  colorFor,
  linePath,
  selection,
  xOf,
  type Range,
} from "../lib/timeline";
import type { Annotation, HistoryPoint } from "../lib/types";

const HEIGHT = 72;

/** One entity's history with its annotations as bands. Drag across it (mouse
 * or touch) to mark a span, tap for a moment, tap a band to edit it. Emits
 * `annotate` {entityId, start, end} and `edit-annotation` {annotation}. */
export class AnnotationChart extends LitElement {
  static properties = {
    entityId: { attribute: "entity-id" },
    range: { attribute: false },
    points: { attribute: false },
    annotations: { attribute: false },
    highlight: { attribute: false },
    _drag: { state: true },
    _width: { state: true },
  };

  declare entityId: string;
  declare range: Range;
  declare points: HistoryPoint[];
  declare annotations: Annotation[];
  declare highlight: { start: number; end: number | null } | null;
  declare _drag: { x0: number; x1: number } | null;
  declare _width: number;

  private _observer?: ResizeObserver;

  constructor() {
    super();
    this.entityId = "";
    this.range = { from: 0, to: 1 };
    this.points = [];
    this.annotations = [];
    this.highlight = null;
    this._drag = null;
    this._width = 600;
  }

  static styles = css`
    :host {
      display: block;
      position: relative;
    }
    svg {
      display: block;
      width: 100%;
      height: ${HEIGHT}px;
      cursor: crosshair;
      /* Vertical swipes still scroll the page; horizontal ones select. */
      touch-action: pan-y;
      user-select: none;
    }
    .line {
      fill: none;
      stroke: var(--primary-text-color, #333);
      stroke-opacity: 0.75;
      stroke-width: 1.5;
    }
    .band {
      cursor: pointer;
    }
    .selection {
      fill: var(--primary-color, #03a9f4);
      fill-opacity: 0.25;
      stroke: var(--primary-color, #03a9f4);
    }
    .empty {
      fill: var(--secondary-text-color);
      font-size: 12px;
    }
  `;

  connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver !== "undefined") {
      this._observer = new ResizeObserver((entries) => {
        const width = Math.round(entries[0]?.contentRect.width ?? 0);
        if (width > 0 && width !== this._width) this._width = width;
      });
      this._observer.observe(this);
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer?.disconnect();
  }

  private _x(ev: PointerEvent): number {
    const rect = (ev.currentTarget as Element).getBoundingClientRect();
    const scale = rect.width ? this._width / rect.width : 1;
    return (ev.clientX - rect.left) * scale;
  }

  private _down(ev: PointerEvent) {
    if (ev.button !== 0) return;
    const band = (ev.target as Element).closest?.("[data-annotation]");
    if (band) return;
    (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId);
    const x = this._x(ev);
    this._drag = { x0: x, x1: x };
  }

  private _move(ev: PointerEvent) {
    if (!this._drag) return;
    this._drag = { ...this._drag, x1: this._x(ev) };
  }

  private _up(ev: PointerEvent) {
    if (!this._drag) return;
    const drag = { ...this._drag, x1: this._x(ev) };
    this._drag = null;
    const { start, end } = selection(drag.x0, drag.x1, this.range, this._width);
    this.dispatchEvent(
      new CustomEvent("annotate", {
        detail: { entityId: this.entityId, start, end },
        bubbles: true,
        composed: true,
      })
    );
  }

  private _edit(annotation: Annotation, ev: Event) {
    ev.stopPropagation();
    this.dispatchEvent(
      new CustomEvent("edit-annotation", {
        detail: { annotation },
        bubbles: true,
        composed: true,
      })
    );
  }

  private _band(start: number, end: number | null) {
    const x0 = xOf(start, this.range, this._width);
    const x1 = end === null ? x0 : xOf(end, this.range, this._width);
    return { x: x0, w: Math.max(3, x1 - x0) };
  }

  render() {
    const width = this._width;
    const path = linePath(this.points, this.range, width, HEIGHT);
    const drag = this._drag;
    return html`<svg
      viewBox="0 0 ${width} ${HEIGHT}"
      preserveAspectRatio="none"
      role="img"
      aria-label="History. Drag to annotate a span."
      @pointerdown=${this._down}
      @pointermove=${this._move}
      @pointerup=${this._up}
      @pointercancel=${() => (this._drag = null)}
    >
      ${this.annotations.map((a) => {
        const { x, w } = this._band(a.start, a.end);
        return svg`<rect class="band" data-annotation=${a.id} x=${x} y="0" width=${w} height=${HEIGHT}
          fill=${colorFor(a)} fill-opacity="0.22" stroke=${colorFor(a)} stroke-opacity="0.6"
          @click=${(ev: Event) => this._edit(a, ev)}><title>${a.label}</title></rect>`;
      })}
      ${this.highlight
        ? (() => {
            const { x, w } = this._band(
              this.highlight.start,
              this.highlight.end
            );
            return svg`<rect class="selection" x=${x} y="0" width=${w} height=${HEIGHT}></rect>`;
          })()
        : nothing}
      ${path
        ? svg`<path class="line" d=${path}></path>`
        : svg`<text class="empty" x="8" y=${HEIGHT / 2}>No numeric history in this period</text>`}
      ${drag
        ? svg`<rect class="selection" x=${Math.min(drag.x0, drag.x1)} y="0"
            width=${Math.max(1, Math.abs(drag.x1 - drag.x0))} height=${HEIGHT}></rect>`
        : nothing}
    </svg>`;
  }
}

if (!customElements.get("annotation-chart")) {
  customElements.define("annotation-chart", AnnotationChart);
}
