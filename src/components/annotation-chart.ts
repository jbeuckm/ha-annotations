import { LitElement, css, html, nothing, svg } from "lit";
import {
  colorFor,
  labelLines,
  linePath,
  selection,
  valueScale,
  xOf,
  type Range,
} from "../lib/timeline";
import { formatSpan } from "../lib/format";
import type { Annotation, HistoryPoint, UnlabeledChange } from "../lib/types";

const HEIGHT = 72;
const LANE_HEIGHT = 36;
/** Change labels: about this wide per character, this far apart per line. */
const CHAR = 6.2;
const LINE = 12;
/** Narrow changes can still be tapped across at least this many px. */
const HIT = 16;

/** One entity's history with its annotations as bands. Drag across it (mouse
 * or touch) to mark a span, tap for a moment, tap a band to edit it, tap a
 * dashed unlabeled change to annotate it. Emits `annotate` {entityId, start,
 * end, amount?} and `edit-annotation` {annotation}. */
export class AnnotationChart extends LitElement {
  static properties = {
    entityId: { attribute: "entity-id" },
    range: { attribute: false },
    points: { attribute: false },
    annotations: { attribute: false },
    general: { attribute: false },
    lane: { type: Boolean, reflect: true },
    highlight: { attribute: false },
    changes: { attribute: false },
    names: { attribute: false },
    _drag: { state: true },
    _width: { state: true },
  };

  declare entityId: string;
  declare range: Range;
  declare points: HistoryPoint[];
  declare annotations: Annotation[];
  /** General annotations (on no entity), drawn faintly across the chart. */
  declare general: Annotation[];
  /** The General lane: no history, a short strip of labelled bands. */
  declare lane: boolean;
  declare highlight: { start: number; end: number | null } | null;
  /** Changes with no annotation yet, drawn dashed; tap one to annotate it. */
  declare changes: UnlabeledChange[];
  /** Entity names, for saying what else changed together. */
  declare names?: Record<string, string>;
  declare _drag: { x0: number; x1: number } | null;
  declare _width: number;

  private _observer?: ResizeObserver;

  constructor() {
    super();
    this.entityId = "";
    this.range = { from: 0, to: 1 };
    this.points = [];
    this.annotations = [];
    this.general = [];
    this.lane = false;
    this.highlight = null;
    this.changes = [];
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
    .band:focus-visible,
    g[data-change]:focus-visible .change {
      outline: none;
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 3;
      stroke-opacity: 1;
      stroke-dasharray: none;
    }
    g[data-change]:focus-visible {
      outline: none;
    }
    :host([lane]) svg {
      height: ${LANE_HEIGHT}px;
    }
    .band-label {
      font-size: 11px;
      fill: var(--primary-text-color, #333);
      pointer-events: none;
    }
    .general {
      pointer-events: none;
    }
    .change {
      cursor: pointer;
      fill: var(--warning-color, #ff9800);
      fill-opacity: 0.08;
      stroke: var(--warning-color, #ff9800);
      stroke-dasharray: 4 3;
    }
    .change.group {
      stroke-width: 2;
      fill-opacity: 0.14;
    }
    .change.g0 {
      stroke: #1e88e5;
      fill: #1e88e5;
    }
    .change.g1 {
      stroke: #8e24aa;
      fill: #8e24aa;
    }
    .change.g2 {
      stroke: #00897b;
      fill: #00897b;
    }
    .change.g3 {
      stroke: #e53935;
      fill: #e53935;
    }
    .change.g4 {
      stroke: #6d4c41;
      fill: #6d4c41;
    }
    .change.g5 {
      stroke: #3949ab;
      fill: #3949ab;
    }
    .change.outline {
      pointer-events: none;
    }
    .hit {
      fill: transparent;
      cursor: pointer;
    }
    .change-label,
    .band-label {
      fill: var(--secondary-text-color, #666);
      font-size: 11px;
      pointer-events: none;
      /* A halo keeps labels readable over the line and the bands. */
      paint-order: stroke;
      stroke: var(--card-background-color, #fff);
      stroke-width: 3px;
      stroke-linejoin: round;
    }
    .band-label {
      fill: var(--primary-text-color, #222);
      font-weight: 500;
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
    const band = (ev.target as Element).closest?.(
      "[data-annotation], [data-change]"
    );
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
    // A tap inside a dashed change (not only on its top strip) is about
    // that change, not a new moment.
    const tapped = end === null ? this._changeAt(drag.x1) : undefined;
    if (tapped) {
      this._annotateChange(tapped, ev);
      return;
    }
    this.dispatchEvent(
      new CustomEvent("annotate", {
        detail: { entityId: this.entityId, start, end },
        bubbles: true,
        composed: true,
      })
    );
  }

  /** The x range a change can be tapped in: at least HIT px wide. */
  private _hitBox(c: UnlabeledChange) {
    const { x, w } = this._band(c.start_ms, c.end_ms);
    const width = Math.max(HIT, w);
    return { x: x - (width - w) / 2, w: width };
  }

  /** The narrowest change drawn at x, if any. */
  private _changeAt(px: number): UnlabeledChange | undefined {
    let best: UnlabeledChange | undefined;
    let bestW = Infinity;
    for (const c of this.changes) {
      const { x, w } = this._hitBox(c);
      if (px >= x && px <= x + w && w < bestW) {
        best = c;
        bestW = w;
      }
    }
    return best;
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

  private _annotateChange(change: UnlabeledChange, ev: Event) {
    ev.stopPropagation();
    this.dispatchEvent(
      new CustomEvent("annotate", {
        detail: {
          entityId: this.entityId,
          start: change.start_ms,
          end: change.end_ms > change.start_ms ? change.end_ms : null,
          amount: change.amount ?? change.change ?? null,
          group: change.group,
          suggestions: change.group ? change.suggestions : undefined,
        },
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

  /** Where a label of `text` at a span goes: from its start, or ending at
   * its end when it would run off the right edge. */
  private _labelSpan(start: number, end: number | null, text: string) {
    const band = this._band(start, end);
    // A band reaching past either edge is labelled within the chart.
    const x = Math.max(0, band.x);
    const w = Math.min(this._width, band.x + band.w) - x;
    const width = text.length * CHAR;
    const right = x + Math.max(6, w);
    const atEnd = x + 3 + width > this._width && x > this._width / 2;
    return {
      atEnd,
      span: (atEnd
        ? [right - 3 - width, right - 3]
        : [x + 3, x + 3 + width]) as [number, number],
      x: atEnd ? right - 3 : x + 3,
    };
  }

  /** Labels for annotations (first, so they get the top lines) and for
   * unlabeled changes, each with its line; -1 is left out for lack of room. */
  private _labels() {
    const bands = this.annotations.map((a) => ({
      a,
      ...this._labelSpan(a.start, a.end, a.label),
    }));
    const changes = this._changeTexts().map((l) => ({
      ...l,
      ...this._labelSpan(l.c.start_ms, l.c.end_ms, l.text),
    }));
    const lines = labelLines([
      ...bands.map((b) => b.span),
      ...changes.map((c) => c.span),
    ]);
    return {
      bands: bands.map((b, i) => ({ ...b, line: lines[i] })),
      changes: changes.map((c, i) => ({ ...c, line: lines[bands.length + i] })),
    };
  }

  /** Each change with its label text. */
  private _changeTexts() {
    return this.changes.map((c) => {
      const best = c.suggestions[0];
      let text = best
        ? `${best.source === "typical" ? "maybe " : ""}${best.label}?`
        : "?";
      // A change together is marked on each of its charts with the same
      // colour, and says what else changed with it.
      const group = c.group;
      const others = group
        ? group.parts
            .filter((p) => p.entity_id !== this.entityId)
            .map((p) => this.names?.[p.entity_id] ?? p.entity_id)
        : [];
      if (group) text = `${text} (with ${others.join(", ")})`;
      return { c, text };
    });
  }

  /** General annotations behind everything: a faint full-height band for a
   * span, a thin line for a moment. They don't catch taps or drags. */
  private _general(height: number) {
    return this.general.map((a) => {
      const color = colorFor(a);
      if (a.end === null) {
        const x = xOf(a.start, this.range, this._width);
        return svg`<line class="general" data-general=${a.id} x1=${x} x2=${x} y1="0" y2=${height}
          stroke=${color} stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 2"><title>${a.label}</title></line>`;
      }
      const { x, w } = this._band(a.start, a.end);
      return svg`<rect class="general" data-general=${a.id} x=${x} y="0" width=${w} height=${height}
        fill=${color} fill-opacity="0.08"><title>${a.label}</title></rect>`;
    });
  }

  render() {
    const width = this._width;
    const height = this.lane ? LANE_HEIGHT : HEIGHT;
    if (this.lane) return this._renderLane(width, height);
    const path = linePath(this.points, this.range, width, HEIGHT);
    const scale = valueScale(this.points, this.range, HEIGHT);
    const drag = this._drag;
    const labels = this._labels();
    return html`<svg
      viewBox="0 0 ${width} ${HEIGHT}"
      preserveAspectRatio="none"
      role="group"
      aria-label=${`${this.names?.[this.entityId] ?? this.entityId} history. Drag across it to annotate a span, or tap for a moment.`}
      @pointerdown=${this._down}
      @pointermove=${this._move}
      @pointerup=${this._up}
      @pointercancel=${() => (this._drag = null)}
    >
      ${this._general(height)}
      ${this.annotations.map((a) => {
        const { x, w } = this._band(a.start, a.end);
        return svg`<rect class="band" data-annotation=${a.id} x=${x} y="0" width=${w} height=${HEIGHT}
          fill=${colorFor(a)} fill-opacity="0.22" stroke=${colorFor(a)} stroke-opacity="0.6"
          tabindex="0" role="button" aria-label=${`Edit ${a.label}, ${formatSpan(a.start, a.end)}`}
          @click=${(ev: Event) => this._edit(a, ev)}
          @keydown=${(ev: KeyboardEvent) => activate(ev, () => this._edit(a, ev))}
          ><title>${a.label}</title></rect>`;
      })}
      ${labels.changes.map(({ c, text, line, atEnd, x: textX }) => {
        const { x, w } = this._band(c.start_ms, c.end_ms);
        const hit = this._hitBox(c);
        const best = c.suggestions[0];
        const group = c.group;
        // An appliance's on/off is drawn as its own slab: from the level it
        // sat on to that plus its draw, so stacked ones show apart.
        let top = 1;
        let height = HEIGHT - 2;
        if (
          c.kind === "on_off" &&
          scale &&
          c.base !== undefined &&
          c.step !== undefined
        ) {
          const y0 = scale(c.base);
          const y1 = scale(c.base + c.step);
          top = Math.min(y0, y1);
          height = Math.max(4, Math.abs(y0 - y1));
        }
        // A long rise or drop would cover the chart and block drags and taps
        // there, so only its top strip, with the label, is tappable.
        const slab = c.kind === "on_off";
        const tone = group ? `group g${group.index}` : "";
        const spoken = `What was this? ${formatSpan(c.start_ms, c.end_ms > c.start_ms ? c.end_ms : null)}${
          best ? `, ${text}` : ""
        }`;
        return svg`<g data-change=${c.start_ms} data-group=${group ? group.index : ""}
          tabindex="0" role="button" aria-label=${spoken}
          @click=${(ev: Event) => this._annotateChange(c, ev)}
          @keydown=${(ev: KeyboardEvent) =>
            activate(ev, () => this._annotateChange(c, ev))}>
          <rect class="change ${slab ? "" : "outline"} ${tone}" x=${x} y=${top} width=${Math.max(6, w)} height=${height}></rect>
          <rect class="hit" x=${hit.x} y=${slab ? top : 0} width=${hit.w} height=${slab ? height : 16}>
            <title>What was this? ${best ? `Looks like ${best.label}` : ""}</title>
          </rect>
          ${
            line < 0
              ? nothing
              : svg`<text class="change-label" x=${textX}
            text-anchor=${atEnd ? "end" : "start"} y=${11 + LINE * line}>${text}</text>`
          }
        </g>`;
      })}
      ${labels.bands.map(({ a, line, atEnd, x }) =>
        line < 0
          ? nothing
          : svg`<text class="band-label" x=${x} text-anchor=${atEnd ? "end" : "start"}
              y=${11 + LINE * line}>${a.label}</text>`
      )}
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

  /** The General lane: general annotations as labelled bands (a moment is a
   * narrow one). Drag across it for a span, tap for a moment. */
  private _renderLane(width: number, height: number) {
    const drag = this._drag;
    return html`<svg
      viewBox="0 0 ${width} ${height}"
      preserveAspectRatio="none"
      role="img"
      aria-label="General annotations, on no entity. Drag to add one for a span; tap for a moment."
      @pointerdown=${this._down}
      @pointermove=${this._move}
      @pointerup=${this._up}
      @pointercancel=${() => (this._drag = null)}
    >
      ${this.annotations.map((a) => {
        const { x, w } = this._band(a.start, a.end);
        return svg`<g>
          <rect class="band" data-annotation=${a.id} x=${x} y="4" width=${w} height=${height - 8} rx="3"
            fill=${colorFor(a)} fill-opacity="0.35" stroke=${colorFor(a)} stroke-opacity="0.8"
            tabindex="0" role="button" aria-label=${`Edit ${a.label}, ${formatSpan(a.start, a.end)}`}
            @click=${(ev: Event) => this._edit(a, ev)}
            @keydown=${(ev: KeyboardEvent) => activate(ev, () => this._edit(a, ev))}
            ><title>${a.label}</title></rect>
          ${
            a.end === null
              ? svg`<text class="band-label" x=${x + 6} y=${height / 2 + 4}>${a.label}</text>`
              : w > a.label.length * CHAR + 6
                ? svg`<text class="band-label" x=${x + 4} y=${height / 2 + 4}>${a.label}</text>`
                : nothing
          }
        </g>`;
      })}
      ${this.highlight
        ? (() => {
            const { x, w } = this._band(
              this.highlight.start,
              this.highlight.end
            );
            return svg`<rect class="selection" x=${x} y="0" width=${w} height=${height}></rect>`;
          })()
        : nothing}
      ${drag
        ? svg`<rect class="selection" x=${Math.min(drag.x0, drag.x1)} y="0"
            width=${Math.max(1, Math.abs(drag.x1 - drag.x0))} height=${height}></rect>`
        : nothing}
    </svg>`;
  }
}

/** Enter or Space on a focused band or change, like a click. */
function activate(ev: KeyboardEvent, action: () => void) {
  if (ev.key !== "Enter" && ev.key !== " ") return;
  ev.preventDefault();
  action();
}

if (!customElements.get("annotation-chart")) {
  customElements.define("annotation-chart", AnnotationChart);
}
