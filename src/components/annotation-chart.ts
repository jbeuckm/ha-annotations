import { LitElement, css, html, nothing, svg, type PropertyValues } from "lit";
import {
  bucketStarts,
  colorFor,
  linePath,
  msOf,
  pan,
  selection,
  shownPoints,
  snapToReadings,
  usageBuckets,
  markerX,
  xOf,
  zoom,
  type Range,
} from "../lib/timeline";
import {
  GUTTER,
  RIGHT,
  clockSpan,
  clockTime,
  dayTime,
  duration,
  formatReading,
  midnights,
  multiDay,
  timeTicks,
  valueAxis,
  weekday,
  whenText,
  type TimeAxis,
  type TimeOpts,
  type ValueAxis,
} from "../lib/axis";
import {
  amountText,
  calmChanges,
  bandVariants,
  chartGuess,
  cut,
  labelVariants,
  layoutLabels,
  type CalmChanges,
  type PlacedLabel,
} from "../lib/labels";
import {
  amountOver,
  energyReadout,
  costSuffix,
  formatCost,
  formatAmount,
  formatEnergy,
  formatSpan,
  isPowerUnit,
  valueAt,
} from "../lib/format";
import { DEFAULT_PLOT } from "../lib/heights";
import { clusterMoments, type MomentCluster } from "../lib/moments";
import {
  gripHits,
  isClick,
  moveGrip,
  snapEdge,
  snapMode,
  stepTime,
  type Grip,
  type Span,
} from "../lib/handles";
import {
  brushRange,
  panPixels,
  pinchRange,
  spanRange,
  wheelFactor,
} from "../lib/zoom";
import type { Annotation, HistoryPoint, UnlabeledChange } from "../lib/types";

/** Label strip above the plot (one to three rows of labels, each above
 * its band's start), the plot, the time axis below. */
const ROW_BASE = 12;
const ROW = 15;
const MAX_ROWS = 3;
/** A band is at least this wide, to see and tap at any zoom; narrower
 * ones close together are one mark with a count. */
const MIN_BAND = 6;
/** Room kept at the top right for "+N" labels not written. */
const MORE_PX = 36;

/** "3× Shower", or "5 annotations" for a mix. */
function clusterName(items: Annotation[]): string {
  const labels = new Set(items.map((a) => a.label.toLowerCase()));
  if (labels.size === 1) return `${items.length}× ${items[0].label}`;
  return items.every((a) => a.end === null)
    ? `${items.length} moments`
    : `${items.length} annotations`;
}
const stripFor = (rows: number) => ROW_BASE + ROW * (Math.max(1, rows) - 1) + 8;
const AXIS = 20;
const LANE_HEIGHT = 36;
/** Narrow changes can still be tapped across at least this many px. */
const HIT = 16;
/** A press held this long on a touch screen shows the readout. */
const HOLD_MS = 450;
/** At most this many unlabeled changes are drawn, the biggest. */
const CAP = 8;
/** A handle's hit area: 24 px with a mouse, 44 px on a touch screen. */
const COARSE =
  typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
const GRIP_HIT = COARSE ? 44 : 24;

interface Bucket {
  start: number;
  end: number;
  amount: number;
}

interface Layout {
  axis: TimeAxis;
  values: ValueAxis | null;
  calm: CalmChanges;
  bands: Array<{ a: Annotation; label: PlacedLabel }>;
  changes: Array<{
    c: UnlabeledChange;
    label: PlacedLabel | null;
    full: string;
    guess: string | null;
  }>;
  /** The "per hour" view of a meter: its usage in each hour (or day). */
  buckets: Bucket[] | null;
  /** Each reading, drawn as a dot once zoomed in far enough to see them. */
  dots: HistoryPoint[];
  /** Moments too close to tell apart, drawn as one with a count. */
  clusters: MomentCluster[];
  /** The past interval's usage per hour (or day), in the bars view. */
  ghostBuckets: Bucket[] | null;
  /** The label strip's height: as many rows as the labels need. */
  strip: number;
  /** Labels with no room to be written: "+N" at the top right. */
  more: string[];
}

interface Cursor {
  ms: number;
  via: "hover" | "hold" | "key";
}

/** One entity's history with its annotations as bands, a time axis below,
 * its values on the left, and a readout on hover, press-and-hold or the
 * arrow keys. Drag across it (mouse or touch) to mark a span, tap for a
 * moment, tap a band to edit it, tap a dashed unlabeled change to annotate
 * it. Emits `annotate` {entityId, start, end, amount?} and
 * `edit-annotation` {annotation}. */
export class AnnotationChart extends LitElement {
  static properties = {
    entityId: { attribute: "entity-id" },
    range: { attribute: false },
    points: { attribute: false },
    ghost: { attribute: false },
    annotations: { attribute: false },
    general: { attribute: false },
    lane: { type: Boolean, reflect: true },
    highlight: { attribute: false },
    changes: { attribute: false },
    names: { attribute: false },
    unit: {},
    cumulative: { type: Boolean },
    rate: { type: Boolean },
    time: { attribute: false },
    plotHeight: { type: Number, attribute: "plot-height" },
    color: {},
    ghostName: { attribute: false },
    outdoor: { attribute: false },
    outdoorUnit: { attribute: false },
    unitPrice: { attribute: false },
    flash: { attribute: false },
    _drag: { state: true },
    _brush: { state: true },
    _grip: { state: true },
    _said: { state: true },
    _width: { state: true },
    _cursor: { state: true },
    _all: { state: true },
  };

  declare entityId: string;
  declare range: Range;
  declare points: HistoryPoint[];
  /** A past interval's readings, moved into this one's time (and, on a
   * meter, onto its starting reading): drawn faintly to compare. */
  declare ghost: HistoryPoint[];
  declare annotations: Annotation[];
  /** General annotations (on no entity), drawn faintly across the chart. */
  declare general: Annotation[];
  /** The General lane: no history, a short strip of labeled bands. */
  declare lane: boolean;
  /** The selection while the editor is open: the shared span (with a
   * handle on each edge, or one on a moment) and this meter's own part. */
  declare highlight: (Span & { part?: Span | null }) | null;
  /** Changes with no annotation yet, drawn as quiet dashed marks; tap one
   * to annotate it. */
  declare changes: UnlabeledChange[];
  /** Entity names, for saying what else changed together. */
  declare names?: Record<string, string>;
  /** The entity's unit_of_measurement. */
  declare unit: string;
  /** A meter that only counts up: its axis shows the rise in the period. */
  declare cumulative: boolean;
  /** For a meter: draw its usage per hour (per day over long periods) as
   * bars instead of its running total, so one shower stands out on a week. */
  declare rate: boolean;
  /** HA's language, time zone and 12/24 h. */
  declare time: TimeOpts;
  /** The plot's height in px; the label strip and time axis are added. */
  declare plotHeight: number;
  /** The data's colour: the meter type's (Energy dashboard) colour. */
  declare color: string;
  /** What the faint past line or bars are ("Last week, same time"), for
   * the chart's two-item legend. */
  declare ghostName: string;
  /** The outdoor temperature, drawn faintly on its own right-hand axis
   * (the timeline's ⋮ → Show outdoor temperature); [] for none. */
  declare outdoor: HistoryPoint[];
  declare outdoorUnit: string;
  /** About what one unit costs now, for the live cost while dragging. */
  declare unitPrice: { price: number; currency: string } | null;
  /** An annotation just saved: drawn highlighted for a moment. */
  declare flash: string | null;
  declare _drag: { x0: number; x1: number } | null;
  /** A shift-drag along the time axis: the span to zoom to. */
  declare _brush: { x0: number; x1: number } | null;
  /** An edge (or the whole selection) being dragged: what was grabbed,
   * the span when it was, and the span now. */
  declare _grip: {
    grip: Grip;
    from: number;
    was: Span;
    now: Span;
  } | null;
  /** The last edge time, for screen readers. */
  declare _said: string;
  declare _width: number;
  declare _cursor: Cursor | null;
  /** "Show N more": every unlabeled change, not only the biggest. */
  declare _all: boolean;

  private _observer?: ResizeObserver;
  private _layout?: Layout;
  private _hold?: { timer: ReturnType<typeof setTimeout>; x: number };
  /** What a press started on: a band or change opens on a tap, and a drag
   * from it still makes a new annotation. */
  private _press?: { annotation?: Annotation; change?: UnlabeledChange };

  constructor() {
    super();
    this.entityId = "";
    this.range = { from: 0, to: 1 };
    this.points = [];
    this.ghost = [];
    this.annotations = [];
    this.general = [];
    this.lane = false;
    this.highlight = null;
    this.changes = [];
    this.unit = "";
    this.cumulative = false;
    this.rate = false;
    this.time = {};
    this.plotHeight = DEFAULT_PLOT;
    this.color = "var(--primary-color, #03a9f4)";
    this.ghostName = "";
    this.outdoor = [];
    this.outdoorUnit = "";
    this.unitPrice = null;
    this.flash = null;
    this._drag = null;
    this._brush = null;
    this._width = 600;
    this._cursor = null;
    this._all = false;
  }

  static styles = css`
    :host {
      display: block;
      position: relative;
    }
    svg {
      display: block;
      width: 100%;
      cursor: crosshair;
      /* Vertical swipes still scroll the page; horizontal ones select. */
      touch-action: pan-y;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }
    svg:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }
    /* The outdoor temperature: faint, dotted, on its own right axis. */
    .outdoor {
      fill: none;
      stroke: var(--secondary-text-color, #777);
      stroke-opacity: 0.55;
      stroke-width: 1.25;
      stroke-dasharray: 1 3;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
      pointer-events: none;
    }
    .outdoor-value {
      fill: var(--secondary-text-color, #777);
      font-size: 10px;
      opacity: 0.8;
    }
    /* The past interval: the same hue, muted and dashed. */
    .ghost {
      fill: none;
      /* Muted toward the text colour, so it shows over this period's bars
       * of the same hue too. */
      stroke: color-mix(
        in srgb,
        var(--meter-color, var(--primary-color, #03a9f4)) 55%,
        var(--primary-text-color, #222)
      );
      stroke-opacity: 0.75;
      stroke-width: 1.75;
      stroke-dasharray: 5 3;
    }
    .line {
      fill: none;
      stroke: var(--meter-color, var(--primary-color, #03a9f4));
      stroke-width: 1.75;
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
    .general {
      pointer-events: none;
    }
    .grid,
    .day {
      stroke: var(--secondary-text-color, #666);
      stroke-opacity: 0.18;
      stroke-width: 1;
      shape-rendering: crispEdges;
      pointer-events: none;
    }
    .day {
      stroke-opacity: 0.35;
      stroke-dasharray: 2 3;
    }
    .tick {
      stroke: var(--secondary-text-color, #666);
      stroke-opacity: 0.5;
    }
    .axis,
    .value,
    .unit {
      font-size: 12px;
      fill: var(--secondary-text-color, #666);
      pointer-events: none;
    }
    .axis.day-label,
    .unit {
      font-weight: 600;
    }
    .now {
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 1.5;
      pointer-events: none;
    }
    .axis.now-label {
      fill: var(--primary-color, #03a9f4);
      font-weight: 600;
    }
    .future {
      fill: var(--secondary-text-color, #666);
      fill-opacity: 0.06;
      pointer-events: none;
    }
    .change {
      cursor: pointer;
      fill: var(--secondary-text-color, #777);
      fill-opacity: 0.04;
      stroke: var(--secondary-text-color, #777);
      stroke-opacity: 0.55;
      stroke-dasharray: 3 3;
    }
    .change.yours {
      fill: var(--warning-color, #ff9800);
      fill-opacity: 0.08;
      stroke: var(--warning-color, #ff9800);
      stroke-opacity: 1;
      stroke-dasharray: 4 3;
    }
    .change.group {
      stroke-width: 2;
      stroke-opacity: 0.9;
      fill-opacity: 0.12;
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
    .marker {
      fill: var(--secondary-text-color, #777);
      pointer-events: none;
    }
    .background {
      fill: var(--secondary-text-color, #777);
      fill-opacity: 0.4;
    }
    .background-wash {
      fill: var(--secondary-text-color, #777);
      fill-opacity: 0.09;
      pointer-events: none;
    }
    .bar {
      fill: var(--meter-color, var(--primary-color, #03a9f4));
      fill-opacity: 0.85;
      pointer-events: none;
    }
    .band-edge {
      pointer-events: none;
    }
    .band.flash,
    .moment.flash line {
      animation: flash 0.7s ease-in-out 4 alternate;
    }
    @keyframes flash {
      to {
        fill-opacity: 0.6;
        stroke-width: 4;
      }
    }
    .leader {
      stroke-width: 1;
      pointer-events: none;
    }
    .badge-letter {
      fill: #fff;
      font-size: 10px;
      font-weight: 700;
      pointer-events: none;
    }
    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 2px 14px;
      margin-left: ${GUTTER}px;
      font-size: 12px;
      color: var(--secondary-text-color, #666);
    }
    .legend i {
      display: inline-block;
      width: 18px;
      height: 0;
      margin-right: 6px;
      vertical-align: middle;
      border-top: 2px solid var(--meter-color, var(--primary-color));
    }
    .legend i.outdoor {
      border-top: 2px dotted var(--secondary-text-color, #777);
      opacity: 0.7;
    }
    .legend i.past {
      border-top-style: dashed;
      border-top-color: color-mix(
        in srgb,
        var(--meter-color, var(--primary-color)) 55%,
        var(--primary-text-color, #222)
      );
      opacity: 0.75;
    }
    .drag-tip {
      position: absolute;
      top: 0;
      z-index: 2;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 12px;
      white-space: nowrap;
      color: var(--primary-text-color);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--meter-color, var(--primary-color));
      pointer-events: none;
      font-variant-numeric: tabular-nums;
    }
    .background-tick {
      stroke: var(--secondary-text-color, #777);
      stroke-opacity: 0.6;
      pointer-events: none;
    }
    .change-label,
    .band-label {
      fill: var(--secondary-text-color, #666);
      font-size: 12px;
      pointer-events: none;
      /* A halo keeps labels readable over bands and gridlines. */
      paint-order: stroke;
      stroke: var(--card-background-color, #fff);
      stroke-width: 3px;
      stroke-linejoin: round;
    }
    .band-label {
      fill: var(--primary-text-color, #222);
      font-weight: 500;
      /* Tap a label (cut short on a phone) to open it, full text and all. */
      pointer-events: auto;
      cursor: pointer;
    }
    .cluster-count {
      fill: #fff;
      font-size: 10px;
      font-weight: 700;
      pointer-events: none;
    }
    .moment {
      cursor: pointer;
    }
    .moment-hit,
    .grip-hit {
      fill: transparent;
    }
    .moment:focus-visible {
      outline: none;
    }
    .moment:focus-visible line {
      stroke-width: 3;
    }
    .grip {
      cursor: ew-resize;
      touch-action: none;
    }
    .grip:focus-visible {
      outline: none;
    }
    .grip-line {
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 2;
    }
    .grip-knob,
    .grip-head {
      fill: var(--primary-color, #03a9f4);
      stroke: var(--card-background-color, #fff);
      stroke-width: 1.5;
    }
    .grip:hover .grip-knob,
    .grip:focus-visible .grip-knob {
      stroke: var(--primary-text-color, #222);
    }
    .grip-head {
      pointer-events: none;
    }
    rect.selection[data-grip="body"] {
      cursor: move;
    }
    .part {
      fill: var(--primary-color, #03a9f4);
      fill-opacity: 0.7;
      pointer-events: none;
    }
    .edge-tip {
      position: absolute;
      top: 0;
      z-index: 2;
      padding: 2px 6px;
      border-radius: 6px;
      font-size: 12px;
      white-space: nowrap;
      color: var(--text-primary-color, #fff);
      background: var(--primary-color, #03a9f4);
      pointer-events: none;
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    .axis-hit {
      fill: transparent;
      cursor: grab;
    }
    .axis-hit:active {
      cursor: grabbing;
    }
    .brush {
      fill: var(--primary-color, #03a9f4);
      fill-opacity: 0.12;
      stroke: var(--primary-color, #03a9f4);
      stroke-dasharray: 4 3;
      pointer-events: none;
    }
    .dot {
      fill: var(--meter-color, var(--primary-color, #03a9f4));
      fill-opacity: 0.9;
      pointer-events: none;
    }
    .readout .zoom-to {
      pointer-events: auto;
      margin-top: 4px;
      font: inherit;
      color: var(--primary-color, #03a9f4);
      background: none;
      border: 1px solid var(--divider-color, #ddd);
      border-radius: 12px;
      padding: 2px 10px;
      cursor: pointer;
    }
    .selection {
      fill: var(--primary-color, #03a9f4);
      fill-opacity: 0.25;
      stroke: var(--primary-color, #03a9f4);
    }
    .cursor {
      stroke: var(--primary-text-color, #333);
      stroke-opacity: 0.5;
      stroke-dasharray: 2 2;
      pointer-events: none;
    }
    .cursor-dot {
      fill: var(--primary-color, #03a9f4);
      stroke: var(--card-background-color, #fff);
      stroke-width: 1.5;
      pointer-events: none;
    }
    .readout {
      position: absolute;
      top: 28px;
      z-index: 1;
      box-sizing: border-box;
      max-width: min(320px, 100%);
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 12px;
      line-height: 1.35;
      color: var(--primary-text-color, #222);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #ddd);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
      pointer-events: none;
      overflow-wrap: anywhere;
    }
    .readout .what {
      font-weight: 500;
    }
    .readout .muted {
      color: var(--secondary-text-color, #666);
    }
    .summary {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 8px;
      align-items: center;
      margin-left: ${GUTTER}px;
      font-size: 12px;
      color: var(--secondary-text-color, #666);
    }
    .summary button {
      font: inherit;
      color: var(--primary-color, #03a9f4);
      background: none;
      border: none;
      padding: 2px 0;
      cursor: pointer;
    }
    @media (max-width: 600px) {
      .summary button {
        min-height: 44px;
        padding: 0 8px;
      }
    }
    .empty {
      fill: var(--secondary-text-color);
      font-size: 12px;
    }
  `;

  connectedCallback(): void {
    super.connectedCallback();
    if (!this.lane) {
      this.addEventListener("gesturestart", this._gestureStart);
      this.addEventListener("gesturechange", this._gestureChange);
    }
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
    this._cancelHold();
    this.removeEventListener("gesturestart", this._gestureStart);
    this.removeEventListener("gesturechange", this._gestureChange);
  }

  /** The plot's width: the chart less the value labels on its left and
   * the room on its right for "now". */
  private get _pw(): number {
    return Math.max(40, this._width - GUTTER - RIGHT);
  }

  protected willUpdate(changed: PropertyValues): void {
    // Everything but the cursor and a drag: worked out once, not on every
    // mouse move.
    const inputs = [
      "range",
      "points",
      "ghost",
      "annotations",
      "changes",
      "unit",
      "cumulative",
      "rate",
      "time",
      "names",
      "_width",
      "_all",
      "lane",
      "plotHeight",
    ];
    if (!this._layout || inputs.some((k) => changed.has(k)))
      this._layout = this._makeLayout();
    // A range asked for and now shown: the next wheel step starts from it.
    if (changed.has("range")) this._asked = null;
  }

  /** The label strip's height, as the labels laid out need. */
  private get _strip(): number {
    return this._layout?.strip ?? stripFor(1);
  }

  /** The whole chart's height: label strip, plot and time axis. */
  private get _h(): number {
    return this._strip + this.plotHeight + AXIS;
  }

  /** Times need their day on a period longer than a day. */
  private get _days(): boolean {
    return multiDay(this.range);
  }

  private _makeLayout(): Layout {
    const pw = this._pw;
    const axis = timeTicks(this.range, pw, this.time, Date.now(), RIGHT);
    const buckets = this._buckets(this.points);
    const ghostBuckets =
      buckets && this.ghost.length ? this._buckets(this.ghost) : null;
    const calm = calmChanges(this.changes, { cap: CAP, all: this._all });
    // Moments, and ranges too narrow to see (a week of showers), close
    // together are one mark with a count.
    const { others, clusters } = clusterMoments(
      this.annotations,
      this.range,
      pw,
      undefined,
      MIN_BAND
    );
    const clusterItems = clusters.map((cl) => {
      const name = clusterName(cl.items);
      const labels = [...new Set(cl.items.map((m) => m.label))];
      return {
        a: { ...cl.items[0], id: `cluster:${cl.items[0].id}`, label: name },
        variants: [
          ...(labels.length > 1 ? [`${name}: ${labels.join(", ")}`] : []),
          name,
          `${cl.items.length}`,
        ],
        x: cl.x,
        w: 0,
      };
    });
    const bandItems = others.map((a) => {
      // A very short range says how long it is, so it isn't taken for a
      // moment.
      const narrow =
        a.end !== null &&
        xOf(a.end, this.range, pw) - xOf(a.start, this.range, pw) < 16;
      const { amount, cost } = this._annotationParts(a);
      const variants = bandVariants(
        a.label,
        amount,
        cost,
        narrow && a.end !== null ? duration(a.end - a.start) : null
      );
      return { a, variants, ...this._band(a.start, a.end) };
    });
    bandItems.push(...clusterItems);
    const changeItems = calm.shown.map((c) => {
      const guess = chartGuess(c.suggestions);
      const amount = amountText(c, this.unit, this.time?.language);
      const time = this._days
        ? `${weekday(c.start_ms, this.time)} ${clockTime(c.start_ms, this.time)}`
        : clockTime(c.start_ms, this.time);
      const others = c.group
        ? c.group.parts
            .filter((p) => p.entity_id !== this.entityId)
            .map((p) => this.names?.[p.entity_id] ?? p.entity_id)
        : [];
      const extra = others.length ? `(with ${others.join(", ")})` : "";
      const text = guess ? `${guess.label}?` : null;
      return {
        c,
        guess: text,
        variants: text ? labelVariants(text, amount, time, extra) : [],
        ...this._band(c.start_ms, c.end_ms),
      };
    });
    // Only your annotations and your own confident guesses are written on
    // the chart; other changes are quiet marks, read on hover or tap. Each
    // label sits above its band's start, in up to three rows.
    const labeled = changeItems.filter((i) => i.variants.length);
    // An annotation's label has a leader down to its band; a guess has none.
    const items = [
      ...bandItems.map((i) => ({ ...i, leader: true })),
      ...labeled.map((i) => ({ ...i, leader: false })),
    ].map((i) => ({
      x0: i.x,
      x1: i.x + i.w,
      variants: i.variants,
      leader: i.leader,
    }));
    // Up to 3 rows (2 over a week or more); what doesn't fit is counted in
    // a "+N" at the top right, its room kept clear.
    const rowCap = this._days ? 2 : MAX_ROWS;
    let placed = layoutLabels(items, pw + RIGHT, {
      rows: rowCap,
      anchor: "start",
    });
    let unwritten = placed.filter((p, i) => !p.text && i < bandItems.length);
    if (unwritten.length)
      placed = layoutLabels(items, pw + RIGHT - MORE_PX, {
        rows: rowCap,
        anchor: "start",
      });
    unwritten = placed.filter((p, i) => !p.text && i < bandItems.length);
    const more = unwritten.length
      ? bandItems.filter((_b, i) => !placed[i].text).map((b) => b.a.label)
      : [];
    const rows = Math.max(
      1,
      ...placed.filter((p) => p.text).map((p) => p.row + 1)
    );
    const strip = stripFor(rows);
    const bands = bandItems.map((b, i) => ({ a: b.a, label: placed[i] }));
    const changes = changeItems.map((item) => {
      const k = labeled.indexOf(item);
      return {
        c: item.c,
        guess: item.guess,
        label: k < 0 ? null : placed[bandItems.length + k],
        full: item.variants[0] ?? "",
      };
    });
    const values = buckets
      ? valueAxis(
          [
            [this.range.from, 0],
            ...[...buckets, ...(ghostBuckets ?? [])].map(
              (b): [number, number] => [
                Math.max(b.start, this.range.from),
                b.amount,
              ]
            ),
          ],
          this.range,
          strip + 4,
          this.plotHeight - 8,
          { usage: true, language: this.time.language }
        )
      : valueAxis(
          this.ghost.length
            ? [...this.points, ...this.ghost].sort((a, b) => a[0] - b[0])
            : this.points,
          this.range,
          strip + 4,
          this.plotHeight - 8,
          {
            cumulative: this.cumulative,
            language: this.time.language,
          }
        );
    const inView = buckets
      ? []
      : shownPoints(this.points, this.range).filter(
          ([t]) => t >= this.range.from
        );
    const dots = inView.length <= pw / 8 ? inView : [];
    return {
      axis,
      values,
      calm,
      bands,
      changes,
      buckets,
      dots,
      clusters,
      ghostBuckets,
      strip,
      more,
    };
  }

  /** A meter's usage per hour (or day), in the bars view. */
  private _buckets(points: HistoryPoint[]): Bucket[] | null {
    if (!this.rate || !this.cumulative || !points.length) return null;
    const { starts, size } = bucketStarts(this.range, (r) =>
      midnights(r, this.time.timeZone)
    );
    return usageBuckets(points, this.range, starts, size);
  }

  /** An annotation's amount ("20 ft³", "≈18 gal", "5.1 kWh") and cost
   * ("$0.24") on this entity, apart. */
  private _annotationParts(a: Annotation): {
    amount: string | null;
    cost: string | null;
  } {
    const whole = this._annotationAmount(a);
    const suffix = this._costSuffix(a);
    if (!whole) return { amount: null, cost: null };
    if (suffix && whole.endsWith(suffix))
      return {
        amount: whole.slice(0, -suffix.length) || null,
        cost: suffix.slice(3),
      };
    return { amount: whole, cost: null };
  }

  /** An annotation's amount on this entity, as text. One saved without an
   * amount shows what history measures for it, marked "≈": it is not
   * stored until the annotation is saved. */
  private _annotationAmount(a: Annotation): string | null {
    // A moment has no amount (nor a duration): just its time.
    if (a.end === null) return null;
    const own = a.parts?.[this.entityId];
    let amount =
      own?.amount ?? (a.entity_ids.length <= 1 ? (a.amount ?? null) : null);
    let prefix = "";
    if (amount == null && a.estimated?.[this.entityId] != null) {
      amount = a.estimated[this.entityId];
      prefix = "≈";
    }
    if (amount == null) return null;
    // What it cost at the Energy prices, where one applies: "· $0.21".
    const cost = this._costSuffix(a);
    // On a power sensor an annotation's amount is the energy it used.
    if (isPowerUnit(this.unit))
      return (
        prefix + formatEnergy(amount, this.unit, this.time?.language) + cost
      );
    const text = amountText(
      {
        kind: "usage",
        amount,
        start_ms: own?.start ?? a.start,
        end_ms: own?.end ?? a.end,
      },
      this.unit,
      this.time?.language
    );
    return text && prefix + text + cost;
  }

  /** For the readout over a band on a power sensor: its energy, average
   * and peak power ("9.2 kWh · avg 6.1 kW · peak 6.8 kW"). */
  private _powerReadout(a: Annotation): string | null {
    if (a.end === null || !isPowerUnit(this.unit)) return null;
    const own = a.parts?.[this.entityId];
    const start = own?.start ?? a.start;
    const end = own?.end ?? a.end;
    const amount =
      own?.amount ??
      (a.entity_ids.length <= 1 ? (a.amount ?? null) : null) ??
      a.estimated?.[this.entityId] ??
      null;
    if (amount == null || end <= start) return null;
    let peak: number | null = valueAt(this.points, start) ?? null;
    for (const [t, v] of this.points) {
      if (t > end) break;
      if (t >= start && (peak === null || v > peak)) peak = v;
    }
    return (
      energyReadout(amount, start, end, this.unit, peak, this.time?.language) +
      this._costSuffix(a) +
      this._pricedFrom(a)
    );
  }

  /** " · $0.21": what the annotation cost on this meter, where this meter
   * prices it; "" on one another meter prices it for (grid import beside
   * the EV charger), so one event shows one price. */
  private _costSuffix(a: Annotation): string {
    const own = a.costs?.[this.entityId];
    if (!own || own.counted === false) return "";
    return costSuffix(own, this.time?.language);
  }

  /** " · $6.04 priced from EV charger", for the readout on a meter whose
   * figure doesn't count. */
  private _pricedFrom(a: Annotation): string {
    const own = a.costs?.[this.entityId];
    if (!own || own.counted !== false || !a.cost?.priced_by?.length) return "";
    const from = a.cost.priced_by
      .map((id) => this.names?.[id] ?? id)
      .join(", ");
    return ` · ${formatCost(a.cost.total, a.cost.currency, this.time?.language)} priced from ${from}`;
  }

  /** x within the plot, from a pointer event. */
  private _x(ev: MouseEvent): number {
    const rect = (ev.currentTarget as Element).getBoundingClientRect();
    const scale = rect.width ? this._width / rect.width : 1;
    return (ev.clientX - rect.left) * scale - GUTTER;
  }

  /** y within the chart, from a pointer event. */
  private _y(ev: MouseEvent): number {
    const rect = (ev.currentTarget as Element).getBoundingClientRect();
    const scale = rect.height ? this._h / rect.height : 1;
    return (ev.clientY - rect.top) * scale;
  }

  private _msAt(x: number, range: Range = this.range): number {
    const pw = this._pw;
    return msOf(Math.max(0, Math.min(pw, x)), range, pw);
  }

  /** The range last asked for, until the timeline shows it: wheel steps
   * and pinches faster than a render build on it, not on the old range. */
  private _asked: Range | null = null;
  /** Touch pointers on the chart: x in the plot, by pointer id. */
  private _touches = new Map<number, number>();
  /** Two fingers down: where each started, on which range. */
  private _pinch?: {
    start: Range;
    ids: [number, number];
    a0: number;
    b0: number;
  };
  /** A drag along the time axis: pans, or with Shift picks a span. */
  private _axisDrag?: { x0: number; start: Range; brush: boolean };
  /** Two fingers touched: nothing is annotated until all are lifted. */
  private _gesture = false;
  /** A Safari trackpad pinch (gesture events), from its start. */
  private _safari?: { start: Range; at: number };

  private get _base(): Range {
    return this._asked ?? this.range;
  }

  /** Ask the timeline to show `range` (zoom, pan, pinch). */
  private _requestRange(range: Range) {
    this._asked = range;
    this.dispatchEvent(
      new CustomEvent("range-request", {
        detail: { range },
        bubbles: true,
        composed: true,
      })
    );
  }

  /** Ctrl/⌘ + wheel (and a trackpad pinch) zooms around the pointer;
   * Shift + wheel, or a sideways scroll, pans. A plain wheel scrolls the
   * page as usual. */
  private _wheel(ev: WheelEvent) {
    const sideways = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
    const base = this._base;
    if (ev.ctrlKey || ev.metaKey) {
      ev.preventDefault();
      const at = this._msAt(this._x(ev), base);
      this._requestRange(zoom(base, wheelFactor(ev.deltaY, ev.deltaMode), at));
    } else if (ev.shiftKey || sideways) {
      ev.preventDefault();
      const delta =
        (sideways ? ev.deltaX : ev.deltaY || ev.deltaX) *
        (ev.deltaMode === 1 ? 16 : 1);
      this._requestRange(panPixels(base, -delta, this._pw));
    }
  }

  private _gestureStart = (ev: Event) => {
    ev.preventDefault();
    const x = (ev as MouseEvent).clientX - this.getBoundingClientRect().left;
    this._safari = {
      start: this._base,
      at: this._msAt(
        x * (this._width / (this.offsetWidth || this._width)) - GUTTER
      ),
    };
  };

  private _gestureChange = (ev: Event) => {
    ev.preventDefault();
    const scale = (ev as Event & { scale?: number }).scale;
    if (!this._safari || !scale) return;
    this._requestRange(zoom(this._safari.start, 1 / scale, this._safari.at));
  };

  private _cancelHold() {
    if (this._hold) clearTimeout(this._hold.timer);
    this._hold = undefined;
  }

  private _down(ev: PointerEvent) {
    if (ev.pointerType === "touch") {
      this._touches.set(ev.pointerId, this._x(ev));
      if (this._touches.size >= 2) {
        // A second finger: pinch to zoom, or move both to pan.
        this._cancelHold();
        this._drag = null;
        this._axisDrag = undefined;
        this._brush = null;
        this._press = undefined;
        if (this._cursor?.via === "hold") this._cursor = null;
        this._gesture = true;
        const [[ia, a0], [ib, b0]] = [...this._touches.entries()];
        this._pinch = { start: this._base, ids: [ia, ib], a0, b0 };
        (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId);
        return;
      }
    }
    if (ev.button !== 0) return;
    if (this._cursor?.via === "hold") this._cursor = null;
    this._pressAt = Date.now();
    const grip = (ev.target as Element).closest?.("[data-grip]");
    if (grip && this.highlight) {
      // A handle (or the selection itself): move that edge, or all of it.
      ev.stopPropagation();
      (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId);
      let kind = grip.getAttribute("data-grip") as Grip;
      // Shift on a moment's handle pulls it out into a range.
      if (kind === "at" && ev.shiftKey) kind = "extend";
      const was = { start: this.highlight.start, end: this.highlight.end };
      this._grip = {
        grip: kind,
        from: this._msAt(this._x(ev)),
        was,
        now: was,
      };
      this._cursor = null;
      window.addEventListener("keydown", this._gripEscape, true);
      return;
    }
    if (!this.lane && this._y(ev) > this._strip + this.plotHeight) {
      // The time axis: drag it to pan, Shift+drag to zoom to a span.
      (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId);
      const x0 = this._x(ev);
      this._axisDrag = { x0, start: this._base, brush: ev.shiftKey };
      if (ev.shiftKey) this._brush = { x0, x1: x0 };
      this._cursor = null;
      return;
    }
    const target = ev.target as Element;
    const band = target.closest?.("[data-annotation]");
    const mark = target.closest?.("[data-change]");
    this._press = {
      // The band under the pointer, or else the annotation at that time:
      // the plotted line and dots sit on top of a band, and a tap on them
      // is still a tap on the annotation.
      annotation: band
        ? [...this.annotations].find(
            (a) => a.id === band.getAttribute("data-annotation")
          )
        : mark
          ? undefined
          : this._annotationAt(this._x(ev), ev.pointerType === "touch"),
      change: mark
        ? this._layout?.changes[Number(mark.getAttribute("data-i"))]?.c
        : undefined,
    };
    const x = this._x(ev);
    if (ev.pointerType === "touch") {
      // Press and hold for the readout; move first to select instead.
      this._cancelHold();
      this._hold = {
        x,
        timer: setTimeout(() => {
          this._hold = undefined;
          this._drag = null;
          this._cursor = { ms: this._msAt(x), via: "hold" };
        }, HOLD_MS),
      };
    }
    // Even from a band or a change: a drag makes a new annotation over it,
    // and a tap without moving opens what was tapped (see _up).
    (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId);
    this._drag = { x0: x, x1: x };
  }

  private _move(ev: PointerEvent) {
    const x = this._x(ev);
    if (this._touches.has(ev.pointerId)) this._touches.set(ev.pointerId, x);
    if (this._pinch) {
      const { ids, a0, b0, start } = this._pinch;
      const a1 = this._touches.get(ids[0]);
      const b1 = this._touches.get(ids[1]);
      if (a1 !== undefined && b1 !== undefined)
        this._requestRange(pinchRange(start, a0, b0, a1, b1, this._pw));
      return;
    }
    if (this._gesture) return;
    if (this._grip) {
      const { grip, from, was } = this._grip;
      const raw = this._msAt(x);
      const at =
        grip === "body"
          ? raw
          : snapEdge(raw, {
              mode: snapMode(ev),
              points: this.points,
              edges: this.changes.flatMap((c) => [c.start_ms, c.end_ms]),
              range: this.range,
              width: this._pw,
            });
      const now = moveGrip(was, grip, at, from);
      this._grip = { ...this._grip, now };
      this._emitSpan(now, false);
      return;
    }
    if (this._axisDrag) {
      const { x0, start, brush } = this._axisDrag;
      if (brush) this._brush = { x0, x1: x };
      else this._requestRange(panPixels(start, x - x0, this._pw));
      return;
    }
    if (this._hold && Math.abs(x - this._hold.x) > 8) this._cancelHold();
    if (this._cursor?.via === "hold") {
      this._cursor = { ms: this._msAt(x), via: "hold" };
      return;
    }
    if (this._drag) {
      this._drag = { ...this._drag, x1: x };
      return;
    }
    if (ev.pointerType === "mouse" || ev.pointerType === "pen")
      this._cursor = { ms: this._msAt(x), via: "hover" };
  }

  private _up(ev: PointerEvent) {
    this._cancelHold();
    this._touches.delete(ev.pointerId);
    if (this._gesture) {
      // A pinch ends when a finger lifts; the other one then does nothing.
      this._pinch = undefined;
      this._drag = null;
      if (!this._touches.size) this._gesture = false;
      return;
    }
    if (this._grip) {
      const { now, was } = this._grip;
      this._endGrip();
      if (now.start !== was.start || now.end !== was.end)
        this._emitSpan(now, true);
      return;
    }
    if (this._axisDrag) {
      const { x0, start, brush } = this._axisDrag;
      this._axisDrag = undefined;
      this._brush = null;
      if (brush) {
        const range = brushRange(start, x0, this._x(ev), this._pw);
        if (range) this._requestRange(range);
      }
      return;
    }
    const press = this._press;
    this._press = undefined;
    if (this._cursor?.via === "hold") {
      // The readout stays until the next touch, and lifting the finger
      // opens nothing, even over a band.
      this._drag = null;
      return;
    }
    if (!this._drag) return;
    const drag = { ...this._drag, x1: this._x(ev) };
    this._drag = null;
    // A small or quick movement is a click: a moment, or what was tapped.
    // Measured in screen px, so a tap on a phone is judged as a tap.
    const rect = (
      ev.currentTarget as Element | null
    )?.getBoundingClientRect?.();
    const scale = rect && rect.width ? this._width / rect.width : 1;
    const click = isClick(
      (drag.x1 - drag.x0) / scale,
      Date.now() - this._pressAt,
      ev.pointerType === "touch"
    );
    if (click) {
      if (press?.annotation) return this._edit(press.annotation, ev);
      if (press?.change) return this._annotateChange(press.change, ev);
    }
    const { start, end } = click
      ? { start: Math.round(this._msAt(drag.x0)), end: null }
      : this._dragSpan(drag.x0, drag.x1);
    // A tap inside a dashed change (not only on its top strip) is about
    // that change, not a new moment.
    const tapped = end === null ? this._changeAt(drag.x1) : undefined;
    if (tapped) {
      this._annotateChange(tapped, ev);
      return;
    }
    this._emitAnnotate(start, end);
  }

  private _pressAt = 0;

  /** Tell the editor where the selection is now (`done` once dropped). */
  private _emitSpan(span: Span, done: boolean) {
    this._said = this._edgeText(span);
    this.dispatchEvent(
      new CustomEvent("edge-change", {
        detail: { start: span.start, end: span.end, done },
        bubbles: true,
        composed: true,
      })
    );
  }

  private _edgeText(span: Span): string {
    const t = (ms: number) =>
      this._days
        ? `${weekday(ms, this.time)} ${clockTime(ms, this.time)}`
        : clockTime(ms, this.time);
    return span.end === null
      ? `At ${t(span.start)}`
      : `${t(span.start)} to ${t(span.end)}, ${duration(span.end - span.start)}`;
  }

  private _endGrip() {
    this._grip = null;
    window.removeEventListener("keydown", this._gripEscape, true);
  }

  /** Escape while dragging an edge puts it back. */
  private _gripEscape = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape" || !this._grip) return;
    ev.preventDefault();
    ev.stopPropagation();
    const { was } = this._grip;
    this._endGrip();
    this._emitSpan(was, false);
  };

  /** Arrow keys on a focused handle: one reading (or minute) at a time,
   * Shift for ten. Home/End are left to the chart. */
  private _gripKey(ev: KeyboardEvent, grip: Grip) {
    if (!this.highlight || (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight"))
      return;
    ev.preventDefault();
    ev.stopPropagation();
    const span = { start: this.highlight.start, end: this.highlight.end };
    const dir = ev.key === "ArrowRight" ? 1 : -1;
    const at = grip === "end" ? (span.end ?? span.start) : span.start;
    const next = stepTime(at, dir, ev.shiftKey, this.points);
    this._emitSpan(
      moveGrip(span, grip, grip === "body" ? at + (next - at) : next, at),
      true
    );
  }

  private _cancel(ev: PointerEvent) {
    if (this._grip) {
      const { was } = this._grip;
      this._endGrip();
      this._emitSpan(was, false);
    }
    this._touches.delete(ev.pointerId);
    if (!this._touches.size) this._gesture = false;
    this._pinch = undefined;
    this._axisDrag = undefined;
    this._brush = null;
    this._grip = null;
    this._said = "";
    this._drag = null;
    this._cancelHold();
  }

  private _leave() {
    if (this._cursor?.via === "hover") this._cursor = null;
  }

  private _emitAnnotate(start: number, end: number | null) {
    this.dispatchEvent(
      new CustomEvent("annotate", {
        detail: { entityId: this.entityId, start, end },
        bubbles: true,
        composed: true,
      })
    );
  }

  /** Arrow keys move the readout across the chart (Shift: further); Home
   * and End go to the ends; Enter notes a moment there; Escape hides it. */
  private _key(ev: KeyboardEvent) {
    if (ev.target !== ev.currentTarget) return;
    const span = this.range.to - this.range.from;
    const at = this._cursor?.ms ?? Math.min(Date.now(), this.range.to);
    const step = ev.shiftKey ? span / 8 : span / 48;
    let ms: number | null = null;
    if (ev.key === "ArrowLeft") ms = at - step;
    else if (ev.key === "ArrowRight") ms = at + step;
    else if (ev.key === "+" || ev.key === "=") {
      ev.preventDefault();
      this._requestRange(zoom(this._base, 0.5, this._cursor?.ms));
      return;
    } else if (ev.key === "-" || ev.key === "_") {
      ev.preventDefault();
      this._requestRange(zoom(this._base, 2, this._cursor?.ms));
      return;
    } else if (ev.key === "[" || ev.key === "PageUp") {
      ev.preventDefault();
      this._requestRange(pan(this._base, -0.25));
      return;
    } else if (ev.key === "]" || ev.key === "PageDown") {
      ev.preventDefault();
      this._requestRange(pan(this._base, 0.25));
      return;
    } else if ((ev.key === "z" || ev.key === "Z") && this._cursor) {
      const span = this._readout(this._cursor.ms).span;
      if (span) {
        ev.preventDefault();
        this._zoomTo(span);
      }
      return;
    } else if (ev.key === "Home") ms = this.range.from;
    else if (ev.key === "End") ms = this.range.to;
    else if (ev.key === "Escape") {
      this._cursor = null;
      return;
    } else if (ev.key === "Enter" && this._cursor) {
      ev.preventDefault();
      this._emitAnnotate(Math.round(this._cursor.ms), null);
      return;
    }
    if (ms === null) return;
    ev.preventDefault();
    this._cursor = {
      ms: Math.max(this.range.from, Math.min(this.range.to, ms)),
      via: "key",
    };
  }

  /** Show a band or change with room either side. */
  private _zoomTo(span: { start: number; end: number | null }) {
    this._requestRange(spanRange(span.start, span.end));
  }

  /** The x range a change can be tapped in: at least HIT px wide. */
  private _hitBox(c: UnlabeledChange) {
    const { x, w } = this._band(c.start_ms, c.end_ms);
    const width = Math.max(HIT, w);
    return { x: x - (width - w) / 2, w: width };
  }

  /** The narrowest change drawn at x, if any. */
  /** The annotation drawn at plot x `px`: the narrowest band that covers
   * it, else the nearest moment within a finger's (or pointer's) reach. */
  private _annotationAt(px: number, touch: boolean): Annotation | undefined {
    let best: Annotation | undefined;
    let bestW = Infinity;
    const reach = touch ? 12 : 6;
    for (const a of this.annotations) {
      if (a.end === null) {
        const d = Math.abs(xOf(a.start, this.range, this._pw) - px);
        if (d <= reach && d < bestW) {
          best = a;
          bestW = d;
        }
        continue;
      }
      const { x, w } = this._band(a.start, a.end);
      if (px >= x && px <= x + w && w < bestW) {
        best = a;
        bestW = w;
      }
    }
    return best;
  }

  private _changeAt(px: number): UnlabeledChange | undefined {
    let best: UnlabeledChange | undefined;
    let bestW = Infinity;
    for (const c of this._layout?.calm.shown ?? []) {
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

  /** A span's x and width within the plot. */
  private _band(start: number, end: number | null) {
    const pw = this._pw;
    const x0 = xOf(start, this.range, pw);
    const x1 = end === null ? x0 : xOf(end, this.range, pw);
    return { x: x0, w: Math.max(MIN_BAND, x1 - x0) };
  }

  /** "label · 10:06–10:18 · 12 min · 12 ft³", or for a change with no label
   * "12 ft³ · 07:22–07:35 · 13 min". */
  private _describe(
    label: string | null,
    start: number,
    end: number | null,
    amount: string | null
  ): string {
    const span = whenText(start, end, this.time, this._days);
    const long = end !== null && end > start ? duration(end - start) : null;
    const parts = label
      ? [label, span, long, amount]
      : [amount ?? "Change", span, long];
    return parts.filter((p) => p).join(" · ");
  }

  /** What the readout says about a time: what is there, then the time and
   * the reading. */
  private _readout(ms: number): {
    what: string | null;
    when: string;
    span: { start: number; end: number | null } | null;
    missing: string[];
  } {
    const x = xOf(ms, this.range, this._pw);
    const layout = this._layout!;
    let what: string | null = null;
    let span: { start: number; end: number | null } | null = null;
    let missing: string[] = [];
    const change = this._changeAt(x);
    const bands = this.annotations
      .filter((a) => ms >= a.start && ms <= (a.end ?? a.start) + 1)
      .sort(
        (a, b) => (a.end ?? a.start) - a.start - ((b.end ?? b.start) - b.start)
      );
    if (change) {
      const item = layout.changes.find((i) => i.c === change);
      what = this._describe(
        item?.guess ?? null,
        change.start_ms,
        change.end_ms,
        amountText(change, this.unit, this.time?.language)
      );
      span = { start: change.start_ms, end: change.end_ms };
      // Meters that changed with it but have no chart here.
      missing = (change.group?.parts ?? [])
        .map((p) => p.entity_id)
        .filter((id) => id !== this.entityId && !this.names?.[id]);
    } else if (bands[0]) {
      const a = bands[0];
      what = this._describe(
        a.label,
        a.start,
        a.end,
        this._powerReadout(a) ??
          (this._annotationAmount(a) === null
            ? null
            : `${this._annotationAmount(a)}${this._pricedFrom(a)}`)
      );
      span = { start: a.start, end: a.end };
      missing = a.entity_ids.filter(
        (id) => id !== this.entityId && !this.names?.[id]
      );
    } else {
      const stretch = layout.calm.background?.stretches.find(
        (s) => ms >= s.start && ms <= s.end
      );
      if (stretch) span = { start: stretch.start, end: stretch.end };
      if (stretch)
        what = `${stretch.count} small ${stretch.count === 1 ? "change" : "changes"} · ${whenText(stretch.start, stretch.end, this.time, this._days)}`;
    }
    const value = valueAt(this.points, ms);
    let reading = "";
    const bucket = layout.buckets?.find((b) => ms >= b.start && ms < b.end);
    if (bucket) {
      reading = `${formatAmount(bucket.amount, this.unit, this.time?.language)} used ${clockSpan(
        bucket.start,
        bucket.end - bucket.start > 2 * 3_600_000 ? null : bucket.end,
        this.time
      )}`;
    } else if (value !== undefined) {
      reading = formatReading(value, this.unit, this.time.language);
      if (this.cumulative && layout.values) {
        const rise = Math.max(0, value - layout.values.base);
        const since = this._days
          ? `${weekday(this.range.from, this.time)} ${clockTime(this.range.from, this.time)}`
          : clockTime(this.range.from, this.time);
        reading += ` (+${formatAmount(rise, this.unit, this.time?.language)} since ${since})`;
      }
    }
    return {
      what,
      when: [dayTime(ms, this.time), reading].filter((p) => p).join(" · "),
      span,
      missing,
    };
  }

  private _backgroundText(): string {
    const bg = this._layout?.calm.background;
    if (!bg) return "";
    const each = amountText(
      { kind: "usage", amount: bg.typical, start_ms: 0, end_ms: null },
      this.unit,
      this.time?.language
    );
    const n = bg.count;
    return `${n} small ${n === 1 ? "use" : "uses"}${each ? ` (about ${each} each)` : ""} ${n === 1 ? "isn't" : "aren't"} labeled — shaded grey`;
  }

  /** General annotations behind everything: a faint full-height band for a
   * span, a thin line for a moment. They don't catch taps or drags. */
  private _general(top: number, height: number) {
    return this.general.map((a) => {
      const color = colorFor(a);
      if (a.end === null) {
        const x = markerX(xOf(a.start, this.range, this._pw), this._pw, 1);
        return svg`<line class="general" data-general=${a.id} x1=${x} x2=${x} y1=${top} y2=${top + height}
          stroke=${color} stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 2"><title>${a.label}</title></line>`;
      }
      const { x, w } = this._band(a.start, a.end);
      return svg`<rect class="general" data-general=${a.id} x=${x} y=${top} width=${w} height=${height}
        fill=${color} fill-opacity="0.08"><title>${a.label}</title></rect>`;
    });
  }

  private _renderAxes(layout: Layout) {
    const pw = this._pw;
    const bottom = this._strip + this.plotHeight;
    const { axis, values } = layout;
    const nowX = axis.now ? Math.min(pw - 0.75, axis.now.x) : 0;
    return svg`
      ${axis.days.map((ms) => {
        const x = Math.round(xOf(ms, this.range, pw)) + 0.5;
        return svg`<line class="day" x1=${x} x2=${x} y1=${this._strip} y2=${bottom}></line>`;
      })}
      ${(values?.ticks ?? []).map((t) => {
        const y = Math.round(t.y) + 0.5;
        return svg`<line class="grid" x1="0" x2=${pw} y1=${y} y2=${y}></line>`;
      })}
      <line class="grid" x1="0" x2=${pw} y1=${bottom - 0.5} y2=${bottom - 0.5}></line>
      ${axis.ticks.map(
        (t) => svg`
          <line class="tick" x1=${t.x} x2=${t.x} y1=${bottom} y2=${bottom + (t.day ? 5 : 3)}></line>
          ${
            t.label
              ? svg`<text class="axis ${t.day ? "day-label" : ""}" x=${t.x} y=${this._h - 3}
                  text-anchor=${t.anchor}>${t.label}</text>`
              : nothing
          }`
      )}
      ${
        axis.now
          ? svg`
            ${
              axis.now.x < pw - 1
                ? svg`<rect class="future" x=${axis.now.x} y=${this._strip} width=${pw - axis.now.x} height=${this.plotHeight}></rect>`
                : nothing
            }
            <line class="now" x1=${nowX} x2=${nowX} y1=${this._strip} y2=${bottom + 4}></line>

            <text class="axis now-label" x=${axis.now.x} y=${this._h - 3}
              text-anchor=${axis.now.anchor}>${axis.now.label}</text>`
          : nothing
      }`;
  }

  /** The meter's usage per hour (or day) as bars from the bottom. */
  private _renderBars(buckets: Bucket[], values: ValueAxis) {
    const pw = this._pw;
    const zero = values.y(0);
    return buckets
      .filter((b) => b.amount > 0)
      .map((b) => {
        const x0 = Math.max(0, xOf(b.start, this.range, pw));
        const x1 = Math.min(pw, xOf(b.end, this.range, pw));
        const top = values.y(b.amount);
        return svg`<rect class="bar" x=${x0 + 0.5} y=${top}
          width=${Math.max(1, x1 - x0 - 1)} height=${Math.max(1, zero - top)}></rect>`;
      });
  }

  /** The past interval's usage per hour (or day): a dashed step along
   * where its bars would reach, over this period's bars. */
  private _ghostBars(buckets: Bucket[], values: ValueAxis): string {
    const pw = this._pw;
    let d = "";
    for (const b of buckets) {
      const x0 = Math.max(0, xOf(b.start, this.range, pw));
      const x1 = Math.min(pw, xOf(b.end, this.range, pw));
      if (x1 <= x0) continue;
      const y = Math.round(values.y(b.amount) * 10) / 10;
      d += d ? `H${x0}V${y}H${x1}` : `M${x0} ${y}H${x1}`;
    }
    return d;
  }

  /** Value labels in the gutter, left of the plot. */
  private _renderValues(values: ValueAxis | null) {
    if (!values) return nothing;
    const per = this._layout?.buckets
      ? this._layout.buckets[0] &&
        this._layout.buckets[0].end - this._layout.buckets[0].start >
          2 * 3_600_000
        ? "/day"
        : "/h"
      : "";
    return svg`
      ${
        this.unit
          ? svg`<text class="unit" x="2" y=${this._strip - 6} text-anchor="start">${this.unit}${per}</text>`
          : nothing
      }
      ${values.ticks.map(
        (t) =>
          svg`<text class="value" x=${GUTTER - 6} y=${t.y + 3.5} text-anchor="end">${t.label}</text>`
      )}`;
  }

  private _renderChanges(layout: Layout) {
    const scale = layout.values?.y ?? null;
    return layout.changes.map(({ c, label, full, guess }, i) => {
      const { x, w } = this._band(c.start_ms, c.end_ms);
      const hit = this._hitBox(c);
      const group = c.group;
      // An appliance's on/off is drawn as its own slab: from the level it
      // sat on to that plus its draw, so stacked ones show apart.
      let top = this._strip + 1;
      let height = this.plotHeight - 2;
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
      // there, so only its top strip is tappable.
      const slab = c.kind === "on_off";
      const tone = group ? `group g${group.index}` : guess ? "yours" : "";
      const described = this._describe(
        guess,
        c.start_ms,
        c.end_ms,
        amountText(c, this.unit, this.time?.language)
      );
      return svg`<g data-change=${c.start_ms} data-i=${i} data-group=${group ? group.index : ""}
        tabindex="0" role="button" aria-label=${`What was this? ${described}`}
        @click=${(ev: MouseEvent) => notPointer(ev) && this._annotateChange(c, ev)}
        @keydown=${(ev: KeyboardEvent) =>
          activate(ev, () => this._annotateChange(c, ev))}>
        <rect class="change ${slab ? "" : "outline"} ${tone}" x=${x} y=${top} width=${Math.max(6, w)} height=${height}></rect>
        <rect class="hit" x=${hit.x} y=${slab ? top : this._strip} width=${hit.w} height=${slab ? height : 16}>
          <title>${full || described}</title>
        </rect>
        ${
          label?.text
            ? svg`<text class="change-label" x=${label.x} y=${ROW_BASE + ROW * label.row}>${label.text}</text>`
            : label
              ? svg`<path class="marker" d="M${x + w / 2 - 3} ${this._strip - 5}h6l-3 4z"></path>`
              : nothing
        }
      </g>`;
    });
  }

  /** Background changes as quiet bands, one per stretch (a night's
   * heating), with a tick per change when there are few enough to see. */
  private _renderBackground(layout: Layout) {
    const bg = layout.calm.background;
    if (!bg) return nothing;
    const y = this._strip + this.plotHeight - 5;
    const pw = this._pw;
    return svg`<g class="background-strip">
      ${bg.stretches.map((s) => {
        const { x, w } = this._band(s.start, s.end);
        return svg`<rect class="background-wash" x=${x} y=${this._strip} width=${w} height=${this.plotHeight}></rect>
          <rect class="background" x=${x} y=${y} width=${w} height="4" rx="2">
            <title>${s.count} small ${s.count === 1 ? "change" : "changes"}</title>
          </rect>`;
      })}
      ${
        bg.items.length <= pw / 6
          ? bg.items.map((c) => {
              const cx = xOf(c.start_ms, this.range, pw);
              return svg`<line class="background-tick" x1=${cx} x2=${cx} y1=${y - 2} y2=${y + 6}></line>`;
            })
          : nothing
      }
    </g>`;
  }

  /** The outdoor line's own scale, beside the meter's: its path and a few
   * labeled ticks for the right edge. Null without readings in view. */
  private _outdoorAxis(): {
    path: string;
    ticks: { y: number; label: string }[];
  } | null {
    if (!this.outdoor?.length) return null;
    const axis = valueAxis(
      this.outdoor,
      this.range,
      this._strip,
      this.plotHeight,
      {
        language: this.time.language,
      }
    );
    if (!axis) return null;
    const path = linePath(
      this.outdoor,
      this.range,
      this._pw,
      this._h,
      0,
      axis.y
    );
    if (!path) return null;
    // Three or four labels: enough to read it, not a second grid.
    const every = Math.max(1, Math.ceil(axis.ticks.length / 4));
    const ticks = axis.ticks
      .filter((_t, i) => i % every === 0)
      .map((t) => ({ y: t.y, label: `${t.label}°` }));
    return { path, ticks };
  }

  private _renderOutdoorAxis(
    outdoor: { ticks: { y: number; label: string }[] } | null
  ) {
    if (!outdoor) return nothing;
    const right = this._width - 2;
    return svg`<g class="outdoor-axis" aria-hidden="true">
      ${outdoor.ticks.map(
        (t) =>
          svg`<text class="outdoor-value" x=${right} y=${t.y + 3.5} text-anchor="end">${t.label}</text>`
      )}
    </g>`;
  }

  /** "Outdoor 41 °F" in the readout while the line is shown. */
  private _outdoorAt(ms: number) {
    if (!this.outdoor?.length) return nothing;
    const value = valueAt(this.outdoor, ms);
    if (value === undefined) return nothing;
    return html`<div class="muted outdoor-readout">
      Outdoor
      ${value.toLocaleString(this.time.language, {
        maximumFractionDigits: 0,
      })}
      ${this.outdoorUnit}
    </div>`;
  }

  private _renderReadout() {
    const cursor = this._cursor;
    if (!cursor || !this._layout) return { line: nothing, box: nothing };
    const pw = this._pw;
    const x = xOf(cursor.ms, this.range, pw);
    const value = this._layout.buckets
      ? this._layout.buckets.find(
          (b) => cursor.ms >= b.start && cursor.ms < b.end
        )?.amount
      : valueAt(this.points, cursor.ms);
    const y =
      value !== undefined && this._layout.values
        ? this._layout.values.y(value)
        : null;
    const { what, when, span, missing } = this._readout(cursor.ms);
    // Held on a phone or read with the keys, the readout stays put, so it
    // can offer to zoom to what it is over.
    const zoomable = span && cursor.via !== "hover";
    // Beside the cursor, on whichever side has room; updated() then keeps
    // it inside the chart once its width is known (a phone is narrow).
    const style = `top: ${this._strip}px; ${
      x > pw / 2
        ? `right: ${Math.max(0, this._width - (GUTTER + x) + 8)}px`
        : `left: ${GUTTER + x + 8}px`
    }`;
    const spoken = cursor.via === "key";
    return {
      line: svg`<line class="cursor" x1=${x} x2=${x} y1=${this._strip} y2=${this._strip + this.plotHeight}></line>
        ${y !== null ? svg`<circle class="cursor-dot" cx=${x} cy=${y} r="3"></circle>` : nothing}`,
      box: html`<div
        class="readout"
        style=${style}
        role=${spoken ? "status" : nothing}
        aria-live=${spoken ? "polite" : nothing}
      >
        ${what ? html`<div class="what">${what}</div>` : nothing}
        <div class="muted">${when}</div>
        ${this._outdoorAt(cursor.ms)}
        ${zoomable
          ? html`<button
              class="zoom-to"
              title="Zoom to this (Z)"
              @click=${() => {
                this._cursor = null;
                this._zoomTo(span);
              }}
            >
              Zoom to this
            </button>`
          : nothing}
        ${zoomable
          ? missing.map(
              (id) =>
                html`<button
                  class="zoom-to show-entity"
                  @click=${() =>
                    this.dispatchEvent(
                      new CustomEvent("show-entity", {
                        detail: { entityId: id },
                        bubbles: true,
                        composed: true,
                      })
                    )}
                >
                  + Chart ${id}
                </button>`
            )
          : nothing}
      </div>`,
    };
  }

  /** One line under the chart, in plain words: what is outlined, what is
   * shaded, and a button for the outlines left out: "The 8 biggest
   * unlabeled uses are outlined; 31 small uses (about 8 ft³ each) aren't
   * labeled — shaded grey. Mark 85 more". */
  protected updated(): void {
    const box = this.renderRoot.querySelector<HTMLElement>(".readout");
    if (box) clampInside(box, this._width);
    // The edge's time, centred on the edge but kept inside the chart.
    // The legend and live tip, outside the SVG, in the meter's colour too.
    this.style.setProperty("--meter-color", this.color);
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>(
      ".drag-tip"
    )) {
      el.style.left = `${Number(el.dataset.x) - el.offsetWidth / 2}px`;
      clampInside(el, this._width);
    }
    const tip = this.renderRoot.querySelector<HTMLElement>(".edge-tip");
    if (tip) {
      const x = Number(tip.dataset.x);
      tip.style.left = `${x - tip.offsetWidth / 2}px`;
      tip.style.right = "";
      clampInside(tip, this._width);
    }
  }

  private _renderSummary(layout: Layout) {
    const { background, hidden, shown } = layout.calm;
    if (!background && !hidden && !this._all) return nothing;
    const n = shown.length;
    const parts = [
      hidden
        ? `The ${n} biggest unlabeled uses are outlined`
        : n
          ? `${n} unlabeled ${n === 1 ? "use is" : "uses are"} outlined`
          : "",
      background ? this._backgroundText() : "",
    ].filter((p) => p);
    const said = parts.join("; ");
    return html`<div class="summary">
      <span class="background-text"
        >${said ? `${said[0].toUpperCase()}${said.slice(1)}.` : ""}</span
      >
      ${hidden
        ? html`<button class="more" @click=${() => (this._all = true)}>
            Mark ${hidden} more
          </button>`
        : this._all
          ? html`<button class="more" @click=${() => (this._all = false)}>
              Mark fewer
            </button>`
          : nothing}
    </div>`;
  }

  render() {
    if (this.lane) return this._renderLane(this._width, LANE_HEIGHT);
    const width = this._width;
    const pw = this._pw;
    const layout = this._layout ?? this._makeLayout();
    const path =
      layout.values && !layout.buckets
        ? linePath(this.points, this.range, pw, this._h, 0, layout.values.y)
        : "";
    const ghost =
      layout.values && layout.ghostBuckets
        ? this._ghostBars(layout.ghostBuckets, layout.values)
        : layout.values && !layout.buckets && this.ghost.length
          ? linePath(this.ghost, this.range, pw, this._h, 0, layout.values.y)
          : "";
    const outdoor = this._outdoorAxis();
    const drag = this._drag;
    const readout = this._renderReadout();
    const name = this.names?.[this.entityId] ?? this.entityId;
    const strip = this._strip;
    const past = ghost && this.ghostName;
    return html`${past || outdoor
        ? html`<div class="legend" aria-label="Legend">
            ${past
              ? html`<span><i></i>This period</span>
                  <span><i class="past"></i>${this.ghostName}</span>`
              : nothing}
            ${outdoor
              ? html`<span class="outdoor-legend"
                  ><i class="outdoor"></i>Outdoor temperature
                  (${this.outdoorUnit || "°"}, right axis)</span
                >`
              : nothing}
          </div>`
        : nothing}<svg
        viewBox="0 0 ${width} ${this._h}"
        style="height: ${this._h}px; --meter-color: ${this.color}"
        preserveAspectRatio="none"
        role="group"
        tabindex="0"
        aria-label=${`${name} history. Drag across it to annotate a span, or tap for a moment. Drag the time axis to pan. Arrow keys read the value at a time; Enter notes a moment there; + and − zoom, [ and ] pan, Z zooms to what the readout is on.`}
        @pointerdown=${this._down}
        @pointermove=${this._move}
        @pointerup=${this._up}
        @pointerleave=${this._leave}
        @pointercancel=${(ev: PointerEvent) => this._cancel(ev)}
        @wheel=${this._wheel}
        @contextmenu=${(ev: Event) => ev.preventDefault()}
        @keydown=${this._key}
        @blur=${() => {
          if (this._cursor?.via === "key") this._cursor = null;
        }}
      >
        ${this._renderValues(layout.values)} ${this._renderOutdoorAxis(outdoor)}
        <g transform="translate(${GUTTER} 0)">
          ${this._general(strip, this.plotHeight)} ${this._renderAxes(layout)}
          ${layout.clusters.map((cl) =>
            this._cluster(cl, strip, this.plotHeight)
          )}
          ${this.annotations.map((a) => {
            if (layout.clusters.some((cl) => cl.items.includes(a)))
              return nothing;
            if (a.end === null) return this._moment(a, strip, this.plotHeight);
            return this._bandShape(a, strip);
          })}
          ${this._renderBackground(layout)} ${this._renderChanges(layout)}
          ${layout.bands.map(({ a, label }) => this._bandLabel(a, label))}
          ${layout.more.length
            ? svg`<text class="band-label more-labels" x=${pw + RIGHT - 2} y=${ROW_BASE} text-anchor="end"
                >+${layout.more.length}<title>${`Not written here (zoom in to see them): ${layout.more.join(", ")}`}</title></text>`
            : nothing}
          ${layout.buckets && layout.values
            ? this._renderBars(layout.buckets, layout.values)
            : path
              ? svg`<path class="line" d=${path}></path>`
              : svg`<text class="empty" x="8" y=${strip + this.plotHeight / 2}>No numeric history in this period</text>`}
          ${ghost ? svg`<path class="ghost" d=${ghost}></path>` : nothing}
          ${outdoor
            ? svg`<path class="outdoor" d=${outdoor.path}></path>`
            : nothing}
          ${layout.dots.map(
            ([t, v]) =>
              svg`<circle class="dot" cx=${xOf(t, this.range, pw)} cy=${layout.values?.y(v) ?? 0} r="2.5"></circle>`
          )}
          ${readout.line}
          ${drag
            ? svg`<rect class="selection" x=${Math.min(drag.x0, drag.x1)} y=${strip}
              width=${Math.max(1, Math.abs(drag.x1 - drag.x0))} height=${this.plotHeight}></rect>`
            : nothing}
          ${this._renderSelection(strip, this.plotHeight)}
          <rect
            class="axis-hit"
            x="0"
            y=${strip + this.plotHeight}
            width=${pw}
            height=${AXIS}
          >
            <title>Drag to pan; Shift+drag to zoom to a span</title>
          </rect>
          ${this._brush
            ? svg`<rect class="brush" x=${Math.min(this._brush.x0, this._brush.x1)} y=${strip}
              width=${Math.max(1, Math.abs(this._brush.x1 - this._brush.x0))} height=${this.plotHeight + AXIS}></rect>`
            : nothing}
        </g>
      </svg>
      ${readout.box} ${this._renderEdgeTip()} ${this._renderDragTip()}
      ${this._renderSummary(layout)}`;
  }

  /** A saved range: a band at least 4 px wide, filled lightly in its
   * label's colour, with a darker edge at each end (the start's wider), so
   * it is found at any zoom and on either theme. */
  private _bandShape(a: Annotation, top: number) {
    const { x, w } = this._band(a.start, a.end);
    const color = colorFor(a);
    // The full colour: darker than the light fill on either theme.
    const edge = color;
    const time = this.time;
    const height = this.plotHeight;
    return svg`<g>
      <rect class="band ${this.flash === a.id ? "flash" : ""}" data-annotation=${a.id} x=${x} y=${top} width=${w} height=${height}
        fill=${color} fill-opacity="0.2" stroke=${edge} stroke-opacity="0" stroke-width="0"
        tabindex="0" role="button" aria-label=${`Edit ${a.label}, ${formatSpan(a.start, a.end, time.language, time.timeZone)}`}
        @click=${(ev: MouseEvent) => notPointer(ev) && this._edit(a, ev)}
        @keydown=${(ev: KeyboardEvent) => activate(ev, () => this._edit(a, ev))}
        ><title>${this._describe(a.label, a.start, a.end, this._annotationAmount(a))}</title></rect>
      <line class="band-edge" x1=${x + 1} x2=${x + 1} y1=${top} y2=${top + height} stroke=${edge} stroke-width="2"></line>
      ${w > 6 ? svg`<line class="band-edge" x1=${x + w - 0.5} x2=${x + w - 0.5} y1=${top} y2=${top + height} stroke=${edge} stroke-width="1"></line>` : nothing}
    </g>`;
  }

  /** A band's label above its start, with a short leader down to it; with
   * no room for any text, a badge with its first letter (not colour
   * alone). Tapping either opens the annotation, full text and all. */
  private _bandLabel(a: Annotation, label: PlacedLabel) {
    const color = colorFor(a);
    // The full colour: darker than the light fill on either theme.
    const edge = color;
    const { x } = this._band(a.start, a.end);
    const cluster = a.id.startsWith("cluster:");
    const open = cluster ? undefined : a.id;
    if (label.text) {
      const y = ROW_BASE + ROW * label.row;
      return svg`<g>
        <line class="leader" x1=${x + 1} x2=${x + 1} y1=${y + 3} y2=${this._strip} stroke=${edge}></line>
        <text class="band-label" data-annotation=${open ?? nothing} x=${label.x} y=${y}>${label.text}</text>
      </g>`;
    }
    if (a.end === null) return nothing;
    const cx = Math.min(this._pw + RIGHT - 7, Math.max(7, x + 1));
    // Inside the plot's top, clear of the labels above it.
    const cy = this._strip + 8;
    return svg`<g class="badge" data-annotation=${open ?? nothing}>
      <circle cx=${cx} cy=${cy} r="7" fill=${edge}></circle>
      <text class="badge-letter" x=${cx} y=${cy + 3.5} text-anchor="middle">${(a.label.trim()[0] ?? "•").toUpperCase()}</text>
      <title>${a.label}</title>
    </g>`;
  }

  /** While dragging across a meter: the span's amount and, at about
   * today's price, its cost, above the selection. */
  private _renderDragTip() {
    const drag = this._drag;
    if (!drag || !this.cumulative || Math.abs(drag.x1 - drag.x0) < 6)
      return nothing;
    const span = this._dragSpan(drag.x0, drag.x1);
    const amount = amountOver(this.points, span.start, span.end);
    if (amount === null) return nothing;
    const price = this.unitPrice;
    const cost =
      price && amount > 0
        ? ` · ≈${formatCost(amount * price.price, price.currency, this.time.language)}`
        : "";
    const x = GUTTER + (drag.x0 + drag.x1) / 2;
    return html`<div class="drag-tip" data-x=${Math.round(x)} role="status">
      ${formatAmount(amount, this.unit, this.time?.language)}${cost} ·
      ${clockSpan(span.start, span.end, this.time)}
    </div>`;
  }

  /** The span a drag from x0 to x1 selects: on bars, moved to the
   * readings either side (see snapToReadings). */
  private _dragSpan(x0: number, x1: number): { start: number; end: number } {
    const { start, end } = selection(x0, x1, this.range, this._pw, 0);
    const to = end ?? start;
    return this._layout?.buckets
      ? snapToReadings(start, to, this.points)
      : { start, end: to };
  }

  /** A saved moment: a thin line in its colour with a diamond at the top,
   * not a box; easy to tap (a wide invisible hit area around it). */
  private _moment(a: Annotation, top: number, height: number) {
    // The diamond is 10 px wide (and its stroke): drawn whole at an edge.
    // Drawn whole even at "now", in the room right of the plot.
    const x = markerX(xOf(a.start, this.range, this._pw), this._pw + RIGHT, 6);
    const color = colorFor(a);
    const time = this.time;
    return svg`<g class="moment ${this.flash === a.id ? "flash" : ""}" data-annotation=${a.id} tabindex="0" role="button"
      aria-label=${`Edit ${a.label}, a moment at ${formatSpan(a.start, null, time.language, time.timeZone)}`}
      @click=${(ev: MouseEvent) => notPointer(ev) && this._edit(a, ev)}
      @keydown=${(ev: KeyboardEvent) => activate(ev, () => this._edit(a, ev))}>
      <rect class="moment-hit" x=${x - GRIP_HIT / 2} y=${top} width=${GRIP_HIT} height=${height}></rect>
      <line x1=${x} x2=${x} y1=${top} y2=${top + height} stroke=${color} stroke-width="2" stroke-dasharray="5 3"></line>
      <path d="M${x} ${top - 6}l5 5-5 5-5-5z" fill=${color}></path>
      <title>${this._describe(a.label, a.start, null, null)}</title>
    </g>`;
  }

  /** Moments too close to tell apart: one line and diamond with their
   * count. Tapping it zooms in until they come apart. */
  private _cluster(cl: MomentCluster, top: number, height: number) {
    const color = colorFor(cl.items[0]);
    const count = String(cl.items.length);
    const zoom = () =>
      this._requestRange(
        spanRange(cl.start, cl.end > cl.start ? cl.end : null, 0.5, 15 * 60_000)
      );
    return svg`<g class="moment cluster" data-cluster=${cl.items.length} tabindex="0" role="button"
      aria-label=${`${count} moments: ${cl.items.map((m) => m.label).join(", ")}. Zoom in to tell them apart`}
      @click=${(ev: MouseEvent) => {
        ev.stopPropagation();
        zoom();
      }}
      @pointerdown=${(ev: PointerEvent) => ev.stopPropagation()}
      @keydown=${(ev: KeyboardEvent) => activate(ev, zoom)}>
      <rect class="moment-hit" x=${cl.x - GRIP_HIT / 2} y=${top} width=${GRIP_HIT} height=${height}></rect>
      <line x1=${cl.x} x2=${cl.x} y1=${top} y2=${top + height} stroke=${color} stroke-width="2" stroke-dasharray="5 3"></line>
      <circle cx=${markerX(cl.x, this._pw, 9)} cy=${top + 2} r="8" fill=${color}></circle>
      <text class="cluster-count" x=${markerX(cl.x, this._pw, 9)} y=${top + 6} text-anchor="middle">${count}</text>
      <title>${cl.items.map((m) => this._describe(m.label, m.start, null, null)).join("\n")}</title>
    </g>`;
  }

  /** The selection while the editor is open: a band with a handle on each
   * edge (drag the band itself to move both), or for a moment its line
   * with one handle. Handles are 24 px wide to grab (44 px on touch) and
   * take the arrow keys. */
  private _renderSelection(top: number, height: number) {
    const hl = this.highlight;
    if (!hl) return nothing;
    const span = this._grip?.now ?? hl;
    const pw = this._pw;
    const x0 = xOf(span.start, this.range, pw);
    const t = (ms: number) =>
      this._days
        ? `${weekday(ms, this.time)} ${clockTime(ms, this.time)}`
        : clockTime(ms, this.time);
    const grip = (
      kind: Grip,
      x: number,
      label: string,
      at: number,
      hit: [number, number] = [x - GRIP_HIT / 2, x + GRIP_HIT / 2]
    ) =>
      svg`<g class="grip" data-grip=${kind} tabindex="0" role="slider"
        aria-label=${label} aria-valuetext=${t(at)} aria-valuenow=${Math.round(at / 1000)}
        @keydown=${(ev: KeyboardEvent) => this._gripKey(ev, kind)}>
        <rect class="grip-hit" x=${hit[0]} y=${top} width=${hit[1] - hit[0]} height=${height}></rect>
        <line class="grip-line" x1=${x} x2=${x} y1=${top} y2=${top + height}></line>
        <rect class="grip-knob" x=${x - 4} y=${top + height / 2 - 12} width="8" height="24" rx="4"></rect>
      </g>`;
    if (span.end === null) {
      return svg`<g class="selection-moment">
        ${grip("at", x0, "Moment: arrow keys move it; Shift+drag pulls it into a range", span.start)}
        <path class="grip-head" d="M${x0} ${top - 6}l5 5-5 5-5-5z"></path>
      </g>`;
    }
    const x1 = xOf(span.end, this.range, pw);
    // Close edges (a short span, a finger's wide handles): side by side,
    // not one over the other.
    const hits = gripHits(x0, x1, GRIP_HIT);
    const part = !this._grip ? hl.part : null;
    const p0 = part ? xOf(part.start, this.range, pw) : 0;
    const p1 = part && part.end !== null ? xOf(part.end, this.range, pw) : p0;
    return svg`
      <rect class="selection" data-grip="body" x=${x0} y=${top} width=${Math.max(2, x1 - x0)} height=${height}>
        <title>Drag to move the selection; drag an edge to change it</title>
      </rect>
      ${part && p1 > p0 ? svg`<rect class="part" x=${p0} y=${top + height - 4} width=${p1 - p0} height="4"><title>This meter's own change</title></rect>` : nothing}
      ${grip("start", x0, "Start of the selection", span.start, hits.start)}
      ${grip("end", x1, "End of the selection", span.end, hits.end)}`;
  }

  /** While an edge is dragged: its time beside it, and (for screen
   * readers) the selection after each move or key press. */
  private _renderEdgeTip() {
    const grip = this._grip;
    const live = html`<div class="sr" aria-live="polite">
      ${grip ? "" : this._said}
    </div>`;
    if (!grip) return live;
    const edge =
      grip.grip === "end" ? (grip.now.end ?? grip.now.start) : grip.now.start;
    const x = GUTTER + xOf(edge, this.range, this._pw);
    return html`${live}
      <div class="edge-tip" data-x=${Math.round(x)}>${this._said}</div>`;
  }

  /** The General lane: general annotations as labeled bands (a moment is a
   * narrow one), lined up with the charts' plots. Drag across it for a
   * span, tap for a moment. */
  private _renderLane(width: number, height: number) {
    const drag = this._drag;
    const pw = this._pw;
    const lane = clusterMoments(this.annotations, this.range, pw);
    const laneLabels = laneLabeled(
      lane.others.map((a) => {
        const { x, w } = this._band(a.start, a.end);
        return { a, x, w, text: a.label };
      }),
      pw
    );
    const time = this.time;
    return html`<svg
        viewBox="0 0 ${width} ${height}"
        preserveAspectRatio="none"
        role="img"
        aria-label="General annotations, on no entity. Drag to add one for a span; tap for a moment."
        @pointerdown=${this._down}
        @pointermove=${this._move}
        @pointerup=${this._up}
        @pointercancel=${(ev: PointerEvent) => this._cancel(ev)}
      >
        <g transform="translate(${GUTTER} 0)">
          ${lane.clusters.map((cl) => this._cluster(cl, 6, height - 6))}
          ${lane.others.map((a) => {
            const { x, w } = this._band(a.start, a.end);
            const shown = laneLabels.get(a);
            if (a.end === null)
              return svg`<g>${this._moment(a, 6, height - 6)}
              ${shown ? svg`<text class="band-label" x=${x + 7} y=${height / 2 + 4}>${shown}</text>` : nothing}</g>`;
            return svg`<g>
            <rect class="band ${this.flash === a.id ? "flash" : ""}" data-annotation=${a.id} x=${x} y="4" width=${w} height=${height - 8} rx="3"
              fill=${colorFor(a)} fill-opacity="0.35" stroke=${colorFor(a)} stroke-opacity="0.8"
              tabindex="0" role="button" aria-label=${`Edit ${a.label}, ${formatSpan(a.start, a.end, time.language, time.timeZone)}`}
              @click=${(ev: MouseEvent) => notPointer(ev) && this._edit(a, ev)}
              @keydown=${(ev: KeyboardEvent) => activate(ev, () => this._edit(a, ev))}
              ><title>${a.label}</title></rect>
            ${
              shown
                ? svg`<text class="band-label" x=${x + 4} y=${height / 2 + 4}>${shown}</text>`
                : nothing
            }
          </g>`;
          })}
          ${drag
            ? svg`<rect class="selection" x=${Math.min(drag.x0, drag.x1)} y="0"
              width=${Math.max(1, Math.abs(drag.x1 - drag.x0))} height=${height}></rect>`
            : nothing}
          ${this._renderSelection(0, height)}
        </g>
      </svg>
      ${this._renderEdgeTip()}`;
  }
}

/** A click that no pointer press made (a screen reader's, or a test's):
 * presses are handled on pointerup, so a drag from a band can start a new
 * annotation and a press-and-hold opens nothing. */
function notPointer(ev: MouseEvent): boolean {
  return !ev.detail;
}

/** Keeps an absolutely placed box within `width` px of its container. */
export function clampInside(box: HTMLElement, width: number): void {
  const w = box.offsetWidth;
  if (!w || !width) return;
  const left = box.style.left
    ? parseFloat(box.style.left)
    : width - parseFloat(box.style.right || "0") - w;
  const clamped = Math.max(0, Math.min(width - w, left));
  if (clamped !== left || box.style.right) {
    box.style.left = `${clamped}px`;
    box.style.right = "auto";
  }
}

/** Enter or Space on a focused band or change, like a click. */
function activate(ev: KeyboardEvent, action: () => void) {
  if (ev.key !== "Enter" && ev.key !== " ") return;
  ev.preventDefault();
  action();
}

/** Which General-lane labels fit without overlapping, and their text:
 * left to right, a label is written only inside its band (a moment's
 * after its line, up to the next label) and never over the one before;
 * one too long for its room is cut short ("Furnace serv…") rather than
 * left out, so a narrow band on a phone isn't a blank box. Exported for
 * tests. */
export function laneLabeled<T>(
  items: Array<{ a: T; x: number; w: number; text: string }>,
  width: number,
  charPx = 6.2
): Map<T, string> {
  const sorted = [...items].sort((p, q) => p.x - q.x);
  const out = new Map<T, string>();
  let free = -Infinity;
  sorted.forEach((item, i) => {
    const start = item.x + (item.w > 0 ? 4 : 7);
    const next = sorted[i + 1]?.x ?? width;
    const room = item.w > 0 ? item.w - 6 : Math.min(next, width) - start - 4;
    const fits = Math.floor(room / charPx);
    // At least three letters and "…", or nothing.
    const text =
      fits >= item.text.length
        ? item.text
        : fits >= 4
          ? cut(item.text, fits)
          : null;
    if (start >= free && text) {
      out.set(item.a, text);
      free = start + text.length * charPx + 6;
    }
  });
  return out;
}

if (!customElements.get("annotation-chart")) {
  customElements.define("annotation-chart", AnnotationChart);
}
