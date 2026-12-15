import { LitElement, css, html, nothing, svg } from "lit";
import {
  CHANGED_EVENT,
  fetchChanges,
  fetchChangesTogether,
  fetchHistory,
  fetchLabels,
  listAnnotations,
  priceWithReasons,
  rejectGuess,
} from "../lib/api";
import { amountText } from "../lib/labels";
import {
  HA_TAGS,
  MDI_HEIGHT,
  actionChip,
  alertBox,
  menu,
  whenDefined,
  type MenuItem,
} from "../lib/ha";
import { meterColor, meterKind } from "../lib/meters";
import {
  amountOver,
  colorScheme,
  entityName,
  entityUnit,
  formatSpan,
  fromLocalInput,
  isCumulative,
  numericEntities,
  toLocalInput,
} from "../lib/format";
import {
  clockSpan,
  dateText,
  dayRange,
  dayStart,
  whichDay,
  GUTTER,
  duration,
  formatReading,
  timeOpts,
  timeTicks,
  zoned,
} from "../lib/axis";
import {
  HOUR,
  PERIODS,
  colorFor,
  entitiesWithAnnotations,
  isGeneral,
  lastPeriod,
  linePath,
  pan,
  plottedEntities,
  shownPoints,
  markerX,
  perDay,
  xOf,
  zoom,
  type Range,
} from "../lib/timeline";
import { fetchRange, spanRange, within } from "../lib/zoom";
import type { Span } from "../lib/handles";
import {
  DEFAULT_PLOT,
  MAX_PLOT,
  MIN_PLOT,
  SIZES,
  clampPlot,
  focusPlot,
  loadHeights,
  saveHeight,
  sizeName,
} from "../lib/heights";
import {
  deepLinkRange,
  parseViewHash,
  viewHash,
  type DeepLink,
} from "../lib/deeplink";
import type {
  Annotation,
  AnnotationDraft,
  HassLike,
  HistoryPoint,
  UnlabeledChange,
  ChangeGroup,
  LabelUse,
} from "../lib/types";
import type { EditorState } from "./annotation-editor";
import "./annotation-chart";
import "./annotation-editor";
import "./entity-picker";
import {
  deleteView,
  lastView,
  loadViews,
  mergeViews,
  noteRecent,
  replaceViews,
  saveView,
  setLastView,
  setViewsImported,
  viewsImported,
  type SavedView,
} from "../lib/picker";
import { weatherLines } from "../lib/weather";
import {
  fetchCompare,
  fetchOutdoor,
  fetchStatistics,
  fetchViews,
  storeViews,
  type Against,
  type CompareResult,
} from "../lib/api";
import {
  AGAINST,
  againstName,
  againstShort,
  alignGhost,
  diffText,
  noReadings,
  noReadingsText,
  sidesText,
} from "../lib/compare";
import {
  CONTEXT_EVENT,
  canEdit,
  currentContext,
  loadContext,
  rankContext,
  recentList,
} from "../lib/entity-context";
import { usageMeters } from "../lib/rank";
import { agoText } from "../lib/format";
import { isRecalled, recall, noReading } from "../lib/recall";
import { buttonStyles } from "./shared-styles";
import "./star-button";

/** The timeline graph: every annotation in a period as bands, and a chart
 * row for each entity that has annotations in view (plus any you add).
 * `entities` fixes the rows instead (the card). */
export class AnnotationsTimeline extends LitElement {
  static properties = {
    hass: { attribute: false },
    entities: { attribute: false },
    hours: { type: Number },
    range: { attribute: false },
    chartHeight: { attribute: false },
    syncUrl: { type: Boolean, attribute: "sync-url" },
    _focus: { state: true },
    _heights: { state: true },
    _focusHeight: { state: true },
    _full: { state: true },
    _annotations: { state: true },
    _history: { state: true },
    _added: { state: true },
    _removed: { state: true },
    _draft: { state: true },
    _labels: { state: true },
    _adding: { state: true },
    _views: { state: true },
    _view: { state: true },
    _viewRows: { state: true },
    _naming: { state: true },
    _loading: { state: true },
    _changes: { state: true },
    _showChanges: { state: true },
    _editorAt: { state: true },
    _addError: { state: true },
    _totals: { state: true },
    _prices: { state: true },
    _flash: { state: true },
    _saved: { state: true },
    _uses: { state: true },
    _hint: { state: true },
    _live: { state: true },
    _confirmClear: { state: true },
    _recentOpen: { state: true },
    _compare: { state: true },
    _compared: { state: true },
    _showOutdoor: { state: true },
    _outdoor: { state: true },
    _ghost: { state: true },
  };

  declare hass?: HassLike;
  declare entities: string[] | null;
  declare hours: number;
  declare range: Range;
  /** The card's `chart_height`: each chart's plot height unless one was
   * chosen for that entity. */
  declare chartHeight: number | null;
  /** The panel keeps the period and focus in the URL's hash, so back and
   * forward step through them. */
  declare syncUrl: boolean;
  /** The one entity shown, tall, in the focus view; null for all. */
  declare _focus: string | null;
  /** Plot heights chosen per entity (S–XL or dragged), remembered. */
  declare _heights: Record<string, number>;
  /** The focused chart's height once dragged (not remembered). */
  declare _focusHeight: number | null;
  /** Full screen (or, where that isn't offered, filling the window). */
  declare _full: boolean;
  declare _annotations: Annotation[];
  declare _history: Record<string, HistoryPoint[]>;
  declare _added: string[];
  declare _removed: string[];
  declare _draft: AnnotationDraft | null;
  declare _labels: string[];
  declare _adding: boolean;
  /** Saved views ("Utilities", "Basement"): named sets of charts, kept in
   * this browser. */
  declare _views: SavedView[];
  /** The view shown, or null for the automatic one (entities with
   * annotations in view, plus those added). */
  declare _view: string | null;
  declare _viewRows: string[] | null;
  /** Typing a name to save the charts as a view. */
  declare _naming: boolean;
  declare _loading: boolean;
  declare _changes: Record<string, UnlabeledChange[]>;
  /** The period `_changes` were found over, and the latest ask for them:
   * a slow answer for the last period (24 h) never lands over this one's
   * (7 d), and a period they don't cover isn't summarised from them ("72
   * small uses" for a day and a half, read as the week's). */
  private _changesFor: Range | null = null;
  private _changeLoads = 0;
  declare _showChanges: boolean;
  /** The row the editor opens under: the chart it was opened from. */
  declare _editorAt: string | null;
  declare _addError: string;
  /** Meters shown as their running total; the rest show their usage per
   * hour (or day) as bars. Remembered per chart in this browser. */
  declare _totals: string[];
  /** About what a unit of each meter costs now, for the live cost while
   * dragging across it. */
  declare _prices: Record<string, { price: number; currency: string } | null>;
  /** An annotation just saved, highlighted for a moment. */
  declare _flash: string | null;
  /** "Saved “Shower”" with Show and Undo, for a few seconds after a save. */
  declare _saved: { annotation: Annotation; undo: (() => void) | null } | null;
  private _savedTimer?: number;
  /** Each label's use, for the editor's label chips. */
  declare _uses: LabelUse[];
  private _flashTimer?: number;
  /** The one-line "drag to annotate, hold to read" tip, until dismissed. */
  declare _hint: boolean;
  declare _confirmClear: boolean;
  /** The Energy dashboard's entities, offered when there is no chart. */
  /** The Recent list is open. */
  declare _recentOpen: boolean;
  /** "Compare with…": the past interval the period is compared with, or
   * null. A custom one has its start. */
  declare _compare: { against: Against; start?: number } | null;
  declare _compared: CompareResult | null;
  /** The faint outdoor temperature line on meter charts (⋮ menu; off
   * until asked, remembered in this browser). */
  declare _showOutdoor: boolean;
  declare _outdoor: { points: HistoryPoint[]; unit: string } | null;
  /** Each chart's past interval, moved into the period shown. */
  declare _ghost: Record<string, HistoryPoint[]>;
  /** What the open editor holds now (after Snap, a tick): its span, meters
   * and each meter's own part, for the highlight on each chart. */
  declare _live: EditorState | null;

  /** What history and annotations were fetched for: a period with room
   * either side (zooming in and small pans need no new fetch). */
  private _fetched: Range | null = null;
  private _fetchedRows = "";
  private _reloadTimer?: ReturnType<typeof setTimeout>;
  /** The last chosen period length, for Reset zoom. */
  private _preset = 24 * HOUR;
  /** The hash last written or read, and when one was last pushed. */
  private _hash = "";
  private _pushedAt = 0;
  /** Each reload's number: an older one finishing late is dropped, so
   * jumping to an item's range shows that range's history. */
  private _reloads = 0;
  private _order: string[] = [];
  private _unsubscribe?: () => void;
  private _subscribed = false;

  constructor() {
    super();
    this.entities = null;
    this.hours = 24;
    this.range = lastPeriod(24 * HOUR, Date.now());
    this.chartHeight = null;
    this.syncUrl = false;
    this._focus = null;
    this._heights = {};
    this._focusHeight = null;
    this._full = false;
    this._annotations = [];
    this._history = {};
    this._added = [];
    this._removed = [];
    this._draft = null;
    this._live = null;
    this._labels = [];
    this._adding = false;
    this._views = [];
    this._view = null;
    this._viewRows = null;
    this._naming = false;
    this._loading = false;
    this._changes = {};
    // Off until asked for: the chart shows your own annotations first.
    this._showChanges = false;
    this._editorAt = null;
    this._addError = "";
    this._totals = [];
    this._prices = {};
    this._flash = null;
    this._saved = null;
    this._uses = [];
    this._hint = false;
    this._confirmClear = false;
    this._recentOpen = false;
    this._compare = null;
    this._compared = null;
    this._showOutdoor = false;
    this._outdoor = null;
    this._ghost = {};
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        background: var(--card-background-color, #fff);
        border-bottom: 1px solid var(--divider-color, #e0e0e0);
      }
      /* The toolbar and the save note under it, kept in view while the
       * charts scroll under them: the note never covers a form's Save. */
      .top-bar {
        position: sticky;
        top: 0;
        z-index: 4;
      }
      nav .period-select {
        display: none;
      }
      nav details.more .phone-only {
        display: none;
      }
      nav .range {
        flex: 1 1 12em;
        text-align: center;
        font-weight: 500;
      }
      .steps {
        display: flex;
        gap: 6px;
      }
      /* In a card or on a phone: the period on its own line, the buttons
       * on one line under it. */
      @container (max-width: 600px) {
        /* On a phone: one row of period, Bars | Total and Compare; moving
         * and zooming are in the ⋮ menu (and on the chart, by touch). */
        nav {
          flex-wrap: nowrap;
          gap: 4px;
          padding: 4px 8px;
        }
        nav .range,
        nav > button,
        nav .steps {
          display: none;
        }
        nav .period-select {
          display: inline-block;
        }
        nav details.more .phone-only {
          display: revert;
        }
        nav .period-select {
          /* "Yesterday" whole, with its arrow. */
          min-width: 8.5em;
          flex: 1 0 auto;
        }
        nav .compare select {
          max-width: 34vw;
        }
        nav details.more .menu-items {
          right: 0;
        }
      }
      nav button[aria-pressed="true"] {
        border-color: var(--primary-color);
        color: var(--primary-color);
      }
      .lane {
        /* Lined up with the charts' plots below, which sit inside 16px
         * padding and right of their value labels. */
        display: block;
        width: calc(100% - 32px - ${GUTTER}px);
        margin: 0 16px 0 ${16 + GUTTER}px;
        height: 40px;
        overflow: visible;
      }
      .lane text {
        font-size: 11px;
        fill: var(--primary-text-color);
        pointer-events: none;
      }
      .lane rect,
      .lane path {
        cursor: pointer;
      }
      .lane .moment-hit {
        fill: transparent;
      }
      .lane g:focus-visible {
        outline: none;
      }
      .lane g:focus-visible rect {
        stroke: var(--primary-color, #03a9f4);
        stroke-width: 2;
      }
      :host([full]) {
        position: fixed;
        inset: 0;
        z-index: 8;
        overflow: auto;
        background: var(--card-background-color, #fff);
      }
      :host(:fullscreen) {
        overflow: auto;
        background: var(--card-background-color, #fff);
      }
      .compare-weather {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 16px;
        padding: 4px 16px;
        font-size: 0.92em;
      }
      .focus-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        padding: 0 16px 8px;
      }
      .resize {
        height: 12px;
        margin: 2px 0 0 ${GUTTER}px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: ns-resize;
        touch-action: none;
        border-radius: 6px;
      }
      .resize span {
        width: 40px;
        height: 4px;
        border-radius: 2px;
        background: var(--divider-color, #ccc);
      }
      .resize:hover span,
      .resize:focus-visible span {
        background: var(--primary-color, #03a9f4);
      }
      .resize:focus-visible {
        outline: none;
      }
      select.size {
        padding: 2px 4px;
        border-radius: 12px;
      }
      .strip {
        padding: 2px 16px 4px;
        border-top: 1px solid var(--divider-color, #eee);
      }
      .strip-name {
        padding: 0 4px;
        font-size: 0.85em;
      }
      .strip-plot {
        display: block;
        width: calc(100% - ${GUTTER}px);
        margin-left: ${GUTTER}px;
        height: 22px;
      }
      .strip-line {
        fill: none;
        stroke: var(--secondary-text-color, #666);
        stroke-width: 1.2;
        vector-effect: non-scaling-stroke;
      }
      .strip-change {
        fill: none;
        stroke: var(--secondary-text-color, #777);
        stroke-dasharray: 2 2;
        vector-effect: non-scaling-stroke;
      }
      .row {
        padding: 4px 16px 8px;
        border-top: 1px solid var(--divider-color, #eee);
      }
      .row header {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9em;
      }
      .row header .name {
        flex: 1;
      }
      .row header .period {
        font-size: 0.9em;
      }
      /* As narrow as a phone, a phone or a card in a dashboard column:
       * the name, then Bars | Total, height and ✕ on one line; the
       * period's figures on their own line under it. */
      @container (max-width: 480px) {
        .row header {
          flex-wrap: wrap;
          gap: 4px;
        }
        .row header .name {
          flex: 1 1 0;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .row header .period,
        .row header .compare-note {
          order: 3;
          flex-basis: 100%;
        }
      }
      .general-row header .name {
        flex: none;
        font-weight: 500;
      }
      .general-row header .lane-note {
        flex: 1;
        font-size: 0.9em;
      }
      .general-row annotation-chart[lane] {
        display: block;
        border-radius: 6px;
        outline: 1px dashed var(--divider-color, #ccc);
        margin-top: 2px;
      }
      .first-run {
        padding: 24px 16px;
      }
      .first-run p {
        margin: 0 0 8px;
        max-width: 40em;
      }
      .first-run .lead {
        font-size: 1.15em;
        font-weight: 500;
      }
      .first-run .small {
        font-size: 0.85em;
      }
      .compare {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .compare select,
      .compare input {
        font: inherit;
        font-size: 0.9em;
      }
      .compare-span {
        font-size: 0.85em;
      }
      .compare-note {
        font-size: 0.85em;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .openers {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .recent-list {
        list-style: none;
        margin: 4px 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
        flex-basis: 100%;
      }
      .recent-list li {
        display: flex;
        gap: 8px;
        align-items: baseline;
        flex-wrap: wrap;
      }
      .first-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 12px 0 8px;
      }
      .confirm {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .add {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 8px 16px;
        align-items: center;
      }
      .add button {
        white-space: nowrap;
      }
      .add input {
        flex: 1;
      }
      .empty {
        padding: 16px;
      }
      .rows {
        display: flex;
        flex-direction: column;
      }
      [hidden] {
        display: none !important;
      }
      .axis {
        font-size: 10px;
        fill: var(--secondary-text-color);
      }
      .axis.day {
        font-weight: 600;
      }
      .axis.now {
        fill: var(--primary-color);
        font-weight: 600;
      }
      .hint {
        margin: 8px 16px;
        font-size: 0.95em;
      }
      .hint button {
        white-space: nowrap;
      }
      .guess-list {
        flex-basis: 100%;
      }
      .guess-list h3 {
        margin: 8px 0 4px;
        font-size: 1em;
        font-weight: 500;
      }
      .guess-list ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .guess-list li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 12px;
        padding: 6px 0;
        border-top: 1px solid var(--divider-color, #ddd);
      }
      .guess-list .what {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .guess-list .what > span:last-child {
        display: flex;
        flex-wrap: wrap;
        gap: 2px 8px;
        align-items: baseline;
      }
      .guess-list .actions {
        display: flex;
        gap: 4px;
      }
      .snackbar {
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        right: 0;
        z-index: 5;
        display: flex;
        align-items: center;
        gap: 4px 8px;
        width: fit-content;
        max-width: calc(100% - 32px);
        margin: 8px auto;
        padding: 4px 8px 4px 16px;
        border-radius: 8px;
        background: var(--inverse-surface-color, #323232);
        color: var(--inverse-on-surface-color, #f1f1f1);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
      }
      .snackbar button.quiet {
        background: transparent;
        color: var(--inverse-primary-color, #8ecbff);
        font-weight: 500;
      }
      .legend {
        flex-basis: 100%;
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        font-size: 0.85em;
      }
      .legend .key {
        display: inline-block;
        width: 14px;
        height: 10px;
        margin-right: 4px;
        vertical-align: middle;
        box-sizing: border-box;
      }
      .key.range {
        background: rgba(59, 130, 246, 0.25);
        border-left: 1px solid #3b82f6;
        border-right: 1px solid #3b82f6;
      }
      .key.moment {
        width: 2px;
        margin: 0 8px 0 6px;
        background: #3b82f6;
      }
      .key.dashed {
        border: 1px dashed var(--secondary-text-color, #777);
      }
      .key.yours {
        border: 1px dashed var(--warning-color, #ff9800);
        background: rgba(255, 152, 0, 0.12);
      }
      .key.together {
        border: 2px dotted #1e88e5;
        background: rgba(30, 136, 229, 0.15);
      }
      .key.shaded {
        background: var(--secondary-text-color, #777);
        opacity: 0.35;
      }
    `,
  ];

  private _laneObserver?: ResizeObserver;
  private _laneWidth = 1000;

  connectedCallback(): void {
    super.connectedCallback();
    // Home Assistant's chips, alert and switches, once its frontend has
    // loaded them.
    whenDefined(this, HA_TAGS);
    this._subscribed = false;
    if (typeof ResizeObserver !== "undefined") {
      this._laneObserver = new ResizeObserver((entries) => {
        const width = Math.round(
          (entries[0]?.contentRect.width ?? 0) - 32 - GUTTER
        );
        if (width > 0 && width !== this._laneWidth) {
          this._laneWidth = width;
          this.requestUpdate();
        }
      });
      this._laneObserver.observe(this);
    }
    if (!this.entities) {
      this._loadEnergy();
      this._loadRows();
      this._views = loadViews();
      const last = lastView();
      if (last) this._useView(last);
      void this._loadServerViews();
      window.addEventListener(CONTEXT_EVENT, this._onContext);
    }
    this._heights = loadHeights();
    if (this.syncUrl) {
      window.addEventListener("popstate", this._onPopState);
      this._readHash();
      // No period in the address (opened from the sidebar): the one last
      // chosen in this browser.
      if (!this._restored) this._restoreSavedPeriod();
    }
    document.addEventListener("fullscreenchange", this._onFullscreen);
    this.addEventListener("keydown", this._onEscape);
    this._tick = setInterval(this._roll, 60_000);
  }

  private _onContext = () => this.requestUpdate();

  private _energyLoaded = false;
  private _energyReady = false;
  private _loadEnergy() {
    const hass = this.hass;
    if (!hass || this._energyLoaded) return;
    this._energyLoaded = true;
    loadContext(hass)
      .then(() => {
        this._energyReady = true;
        this.requestUpdate();
      })
      .catch(() => undefined);
  }

  /** The Energy dashboard's meters to offer, worked out from Home
   * Assistant as it is now (a meter with no state yet joins when it is
   * known); with no Energy dashboard, the usage meters the house has. */
  private _energyMeters(): string[] {
    const hass = this.hass;
    if (!hass || !this._energyReady) return [];
    const ctx = currentContext();
    const energy = firstRunEntities(hass, ctx.consumers);
    return energy.length
      ? energy
      : firstRunEntities(hass, usageMeters(hass, rankContext(ctx)));
  }

  /** Saved views live on the server, so they follow the user to every
   * browser. This browser's own views are brought in once; its copy stays
   * as a fallback (and is all a non-admin, who can't save there, has). */
  private async _loadServerViews() {
    const hass = this.hass;
    if (!hass) return;
    let server: SavedView[];
    try {
      const got = await fetchViews(hass);
      server = got.views;
      const local = loadViews();
      if (canEdit(hass) && !viewsImported() && local.length) {
        const merged = mergeViews(server, local);
        server = (await storeViews(hass, merged)).views;
        setViewsImported();
      } else if (!got.stored) {
        return;
      }
    } catch {
      return; // This browser's copy.
    }
    replaceViews(server);
    this._views = server;
    const last = lastView();
    if (last && !this._view && server.some((v) => v.name === last))
      this._useView(last);
  }

  /** Save the views on the server (an admin) and in this browser. */
  private _persistViews(views: SavedView[]) {
    this._views = views;
    const hass = this.hass;
    if (!hass || !canEdit(hass)) return;
    storeViews(hass, views)
      .then(() => setViewsImported())
      .catch(() => undefined);
  }

  /** One click to open a set of charts: favourites, Energy meters, every
   * entity with annotations, or one from Recent (newest first). */
  private _renderOpeners(firstRun: boolean) {
    const hass = this.hass;
    if (!hass) return nothing;
    const ctx = currentContext();
    const has = (id: string) => Boolean(hass.states[id]);
    const shown = new Set(this.rows());
    const fresh = (ids: string[]) => ids.filter((id) => !shown.has(id));
    const favourites = ctx.favourites.filter(has);
    const energy = this._energyMeters().filter(has);
    const annotated = [
      ...new Set([
        ...ctx.activity.map((a) => a.entity_id),
        ...entitiesWithAnnotations(this._annotations),
      ]),
    ].filter(has);
    const recent = recentList(ctx, 12).filter((r) => has(r.id));
    const names = (ids: string[]) =>
      ids.map((id) => entityName(hass, id)).join(", ");
    // Never filled in: a filled chip reads as selected, and these only open
    // charts (none of them is "on" while its charts aren't shown).
    const opener = (cls: string, label: string, ids: string[]) =>
      actionChip({
        cls,
        label: `${label} (${ids.length})`,
        disabled: !fresh(ids).length,
        // Starts with the words shown, as it is read out.
        title: `${label} (${ids.length}): ${
          fresh(ids).length ? `opens ${names(fresh(ids))}` : "all shown already"
        }`,
        onClick: () => this.addEntities(fresh(ids)),
      });
    return html`<span
        class="openers ${firstRun ? "first-actions" : ""}"
        role="group"
        aria-label="Open charts"
      >
        ${firstRun ? nothing : html`<span class="muted">Open:</span>`}
        ${favourites.length
          ? opener("open-favourites", "★ Favourites", favourites)
          : nothing}
        ${energy.length || firstRun
          ? opener("show-energy", "Energy meters", energy)
          : nothing}
        ${annotated.length || firstRun
          ? opener("open-annotated", "Entities with annotations", annotated)
          : nothing}
        ${recent.length || firstRun
          ? actionChip({
              cls: "open-recent",
              label: `Recent ${this._recentOpen ? "▴" : "▾"}`,
              expanded: this._recentOpen,
              controls: "recent-list",
              disabled: !recent.length,
              title: recent.length
                ? "Entities viewed or annotated lately, newest first"
                : "Nothing viewed or annotated yet",
              onClick: () => (this._recentOpen = !this._recentOpen),
            })
          : nothing}
        ${firstRun
          ? html`<button
              class=${energy.length || favourites.length
                ? "choose"
                : "primary choose"}
              @click=${() => this._openPicker()}
            >
              Choose entities…
            </button>`
          : nothing}
      </span>
      ${this._recentOpen && recent.length
        ? html`<ul id="recent-list" class="recent-list" aria-label="Recent">
            ${recent.map(
              (r) =>
                html`<li>
                  <button
                    class="quiet open-one"
                    ?disabled=${shown.has(r.id)}
                    @click=${() => this.addEntities([r.id])}
                  >
                    ${entityName(hass, r.id)}
                  </button>
                  <span class="muted"
                    >${r.why === "annotated" ? "annotated" : "viewed"}
                    ${agoText(r.at)}${shown.has(r.id) ? " · shown" : ""}</span
                  >
                </li>`
            )}
          </ul>`
        : nothing}`;
  }

  /** No chart yet (a first visit, or after Clear charts): say what the
   * panel is for and offer one click to the likely charts. */
  private _renderEmpty() {
    const hass = this.hass;
    if (!hass) return nothing;
    if (!this.entities && !this._energyLoaded) this._loadEnergy();
    const energy = this._energyMeters().filter((id) => hass.states[id]);
    const names = energy.map((id) => entityName(hass, id)).join(", ");
    return html`<div class="empty first-run">
      <p class="lead">Pick what to look at.</p>
      <p class="muted">
        Each entity gets a chart of its history. Drag across a chart to note
        what happened then ("that was the shower"), or tap for a moment.
      </p>
      ${this._renderOpeners(true)}
      ${energy.length
        ? html`<p class="muted small">
            Energy meters:
            ${names}${currentContext().consumers.length
              ? ", from the Energy dashboard"
              : ""}.
          </p>`
        : nothing}
    </div>`;
  }

  /** The panel remembers the rows you added or removed, and their order,
   * across visits (in this browser). */
  private _loadRows() {
    try {
      const saved = JSON.parse(
        window.localStorage.getItem(ROWS_KEY) ?? "null"
      ) as {
        added?: string[];
        removed?: string[];
        order?: string[];
        changes?: boolean;
        rate?: string[];
        totals?: string[];
        outdoor?: boolean;
      } | null;
      this._hint = window.localStorage.getItem(HINT_KEY) === null;
      if (!saved) return;
      // Before 0.5 a meter was bars only when asked ("rate"); now bars are
      // the default and a meter is a total only when asked.
      this._totals = saved.totals ?? [];
      this._added = saved.added ?? [];
      this._removed = saved.removed ?? [];
      this._order = saved.order ?? [];
      this._showChanges = saved.changes === true;
      this._showOutdoor = saved.outdoor === true;
    } catch {
      // Storage unavailable or not ours: start fresh.
    }
  }

  private _saveRows() {
    if (this.entities) return;
    try {
      window.localStorage.setItem(
        ROWS_KEY,
        JSON.stringify({
          added: this._added,
          removed: this._removed,
          order: this._order.slice(-50),
          changes: this._showChanges,
          totals: this._totals,
          outdoor: this._showOutdoor,
        })
      );
    } catch {
      // Not saved; rows reset on the next visit.
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._laneObserver?.disconnect();
    this._unsubscribe?.();
    this._unsubscribe = undefined;
    clearTimeout(this._reloadTimer);
    this._reloadTimer = undefined;
    clearInterval(this._tick);
    this._tick = undefined;
    window.removeEventListener(CONTEXT_EVENT, this._onContext);
    window.removeEventListener("popstate", this._onPopState);
    document.removeEventListener("fullscreenchange", this._onFullscreen);
    this.removeEventListener("keydown", this._onEscape);
  }

  // ── period, focus and the URL ──────────────────────────────────────────

  /** Show `range` (and `focus`), as the person asked: written to the URL
   * in the panel. A burst of zooming or panning is one history entry. */
  go(range: Range, focus: string | null = this._focus): void {
    const focusChanged = focus !== this._focus;
    this.range = range;
    this._focus = focus;
    // A period that ends now keeps ending now (rolling); one paged back or
    // zoomed away from now stays where it is.
    this._rolling = isLive(range, Date.now());
    this._writeHash(focusChanged);
  }

  /** The period ends now and moves with it, until paged back. */
  private _rolling = true;
  /** The period moved by the clock (not by you) since the last update. */
  private _rolled = false;
  private _tick?: ReturnType<typeof setInterval>;

  /** Keep a rolling period ending now, once a minute, while nothing is
   * being edited. */
  private _roll = () => {
    if (!this._rolling || this._draft) return;
    const now = Date.now();
    const shift = now - this.range.to;
    if (shift < 30_000) return;
    this._rolled = true;
    // Today so far grows from its midnight (the next one after midnight).
    const zone = timeOpts(this.hass).timeZone;
    if (Math.abs(this.range.from - dayStart(this.range.to, zone)) < 60_000) {
      this.range = { from: dayStart(now, zone), to: now };
      return;
    }
    this.range = { from: this.range.from + shift, to: now };
  };

  private _writeHash(push: boolean) {
    if (!this.syncUrl) return;
    const today =
      whichDay(this.range, Date.now(), timeOpts(this.hass).timeZone) ===
      "today";
    const hash = viewHash({
      range: this.range,
      focus: this._focus,
      ...(this._rolling ? { last: this.range.to - this.range.from } : {}),
      ...(today ? { day: "today" as const } : {}),
    });
    if (hash === this._hash) return;
    this._hash = hash;
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    const now = Date.now();
    try {
      if (push || now - this._pushedAt > 1500) {
        window.history.pushState(window.history.state, "", url);
      } else {
        window.history.replaceState(window.history.state, "", url);
      }
    } catch {
      // History unavailable: back and forward leave the panel as it is.
    }
    this._pushedAt = now;
  }

  /** The period and focus in the URL, from back, forward or a reload. */
  private _readHash() {
    const hash = window.location.hash;
    if (hash === this._hash) return;
    this._hash = hash;
    const now = Date.now();
    const view = parseViewHash(hash, now);
    if (view.day === "today")
      view.range = dayRange("today", now, timeOpts(this.hass).timeZone);
    if (view.range) {
      this.range = view.range;
      this._restored = true;
      if (view.last) this._preset = view.last;
    }
    this._rolling = view.range ? isLive(view.range, now) : this._rolling;
    this._focus = view.focus;
    if (view.focus) this._plot(view.focus);
  }

  private _onPopState = () => this._readHash();

  /** The period was set from the address or this browser's last choice
   * (a card's `hours` doesn't replace it). */
  private _restored = false;

  /** The period last chosen with its button (Today, Yesterday, 6 h…), as
   * this browser remembers it. */
  private _restoreSavedPeriod() {
    const saved = loadPeriod();
    if (!saved) return;
    const now = Date.now();
    if (saved.day) {
      this.range = dayRange(saved.day, now, timeOpts(this.hass).timeZone);
    } else if (saved.last) {
      this.range = lastPeriod(saved.last, now);
      this._preset = saved.last;
    } else return;
    this._rolling = isLive(this.range, now);
    this._restored = true;
  }

  private _onFullscreen = () => {
    if (!document.fullscreenElement && this._full) this._full = false;
  };

  private _onEscape = (ev: KeyboardEvent) => {
    if (ev.key === "Escape" && this._full && !this._draft) {
      void this._setFull(false);
    }
  };

  /** Full screen where the browser offers it, else fill the window (an
   * iPhone has no full screen for a page element). */
  private async _setFull(on: boolean) {
    this._full = on;
    try {
      if (on && document.fullscreenEnabled && !document.fullscreenElement)
        await this.requestFullscreen();
      else if (!on && document.fullscreenElement === this)
        await document.exitFullscreen();
    } catch {
      // Filling the window instead.
    }
  }

  /** Make sure `id` has a chart (a link may name one not shown). */
  private _plot(id: string) {
    if (this.entities) return;
    if (this._removed.includes(id))
      this._removed = this._removed.filter((e) => e !== id);
    if (!this._added.includes(id)) this._added = [...this._added, id];
  }

  /** Show one entity tall, with the General lane and the others as thin
   * strips; null goes back to every chart. */
  /** Opens the entity picker and brings it on screen (it sits under the
   * last chart, which may be far down). */
  private async _openPicker() {
    this._adding = true;
    await this.updateComplete;
    this.renderRoot
      .querySelector("annotations-entity-picker")
      ?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }

  focusOn(id: string | null): void {
    if (id) this._plot(id);
    this._focusHeight = null;
    if (!id && this._full) void this._setFull(false);
    this.go(this.range, id);
  }

  /** Open what a link asks for: `?entity=…&start=…&end=…&new=1`. */
  openLink(link: DeepLink): void {
    const range = deepLinkRange(link);
    const entities = link.entities?.length
      ? link.entities
      : link.entity
        ? [link.entity]
        : [];
    for (const id of entities) this._plot(id);
    // One entity is focused; several are shown side by side.
    this.go(
      range ?? this.range,
      entities.length === 1 ? entities[0] : this._focus
    );
    if (!link.create) return;
    this._editorAt = link.entity;
    this._openedEditor = true;
    this._draft = {
      start: link.start ?? Math.floor(Date.now() / 60_000) * 60_000,
      end: link.end,
      label: link.label,
      note: link.note,
      tags: [],
      entity_ids: entities,
      amount: null,
    };
  }

  private _onRangeRequest(ev: CustomEvent) {
    ev.stopPropagation();
    this.go((ev.detail as { range: Range }).range);
  }

  private _zoomTo(start: number, end: number | null) {
    this.go(spanRange(start, end));
  }

  // ── chart heights ──────────────────────────────────────────────────────

  /** A row's plot height: tall when focused, else as chosen. */
  plotFor(id: string): number {
    if (this._focus === id) {
      const viewport = window.innerHeight || 800;
      if (this._full) return clampPlot(viewport * 0.8 - 120);
      return (
        this._focusHeight ?? Math.max(this._chosen(id), focusPlot(viewport))
      );
    }
    return this._chosen(id);
  }

  private _chosen(id: string): number {
    return this._heights[id] ?? this.chartHeight ?? DEFAULT_PLOT;
  }

  private _setHeight(id: string, px: number, remember = true) {
    if (this._focus === id) {
      this._focusHeight = clampPlot(px);
      return;
    }
    this._heights = remember
      ? saveHeight(id, px)
      : { ...this._heights, [id]: clampPlot(px) };
  }

  /** Drag the bar under a chart to make it taller or shorter. */
  private _resizeStart(ev: PointerEvent, id: string) {
    if (ev.button !== 0) return;
    ev.preventDefault();
    const bar = ev.currentTarget as HTMLElement;
    bar.setPointerCapture?.(ev.pointerId);
    const y0 = ev.clientY;
    const px0 = this.plotFor(id);
    let last = px0;
    const move = (e: PointerEvent) => {
      last = clampPlot(px0 + e.clientY - y0);
      this._setHeight(id, last, false);
    };
    const up = () => {
      bar.removeEventListener("pointermove", move);
      bar.removeEventListener("pointerup", up);
      bar.removeEventListener("pointercancel", up);
      if (last !== px0) this._setHeight(id, last);
    };
    bar.addEventListener("pointermove", move);
    bar.addEventListener("pointerup", up);
    bar.addEventListener("pointercancel", up);
  }

  private _resizeKey(ev: KeyboardEvent, id: string) {
    const step = ev.shiftKey ? 80 : 20;
    const now = this.plotFor(id);
    if (ev.key === "ArrowDown") this._setHeight(id, now + step);
    else if (ev.key === "ArrowUp") this._setHeight(id, now - step);
    else return;
    ev.preventDefault();
  }

  protected willUpdate(changed: Map<string, unknown>): void {
    // `hours` (the card's hours_to_show) sets the period, unless the range
    // itself was changed in the same update. The constructor's default range
    // shows up as changed on the first update too, with no old value.
    const rangeMoved =
      changed.has("range") && changed.get("range") !== undefined;
    if (changed.has("hours") && !rangeMoved && this.hours && !this._restored) {
      this.range = lastPeriod(this.hours * HOUR, Date.now());
      this._preset = this.hours * HOUR;
    }
    // A chart whose entity has no state now (after a restart): as last
    // known, so it draws its history instead of going.
    const hass = this.hass;
    if (hass && changed.has("hass")) {
      const missing = this.rows().filter((id) => noReading(hass.states[id]));
      if (missing.length) void recall(hass, missing);
    }
  }

  private _openedEditor = false;

  protected updated(): void {
    this.toggleAttribute("full", this._full);
    if (this._openedEditor && this._draft) {
      this._openedEditor = false;
      void this._focusEditor();
    }
    if (!this.hass) return;
    if (!this._subscribed) {
      this._subscribed = true;
      void this._subscribe();
    }
    if (!this._fetched) {
      // The first load (or after a save) at once.
      void this.reload();
    } else if (this._stale() && !this._reloadTimer) {
      // While zooming or panning, once it pauses. The minute's roll of a
      // period ending now adds no chart by itself.
      const adopt = !this._rolled;
      this._reloadTimer = setTimeout(() => {
        this._reloadTimer = undefined;
        if (this._stale()) void this.reload(adopt);
      }, 200);
    }
    this._rolled = false;
  }

  /** History is needed for a period (or rows) not fetched yet, or the
   * fetch was much wider than what is shown now (zoomed far in: unlabeled
   * changes are found again for the narrower period). */
  private _stale(): boolean {
    const fetched = this._fetched;
    const span = this.range.to - this.range.from;
    return (
      !fetched ||
      !within(this.range, fetched) ||
      fetched.to - fetched.from > 8 * span ||
      this.rows().join(",") !== this._fetchedRows
    );
  }

  /** Fetch again on the next update (something was saved). */
  private _invalidate() {
    this._fetched = null;
  }

  private async _subscribe() {
    const subscribe = this.hass?.connection.subscribeEvents;
    if (!subscribe) return;
    try {
      this._unsubscribe = await subscribe.call(
        this.hass!.connection,
        () => {
          // Saved elsewhere (another device, or anyone): the annotations
          // update, but no chart appears under the pointer by itself.
          this._invalidate();
          void this.reload(false);
        },
        CHANGED_EVENT
      );
    } catch {
      // Non-admin users cannot subscribe to custom events; reload on save.
    }
  }

  /** Bring the editor into view next to its chart, and put the cursor in
   * its label. */
  private async _focusEditor(): Promise<void> {
    const editor = this.renderRoot.querySelector("annotation-editor") as
      | (HTMLElement & { updateComplete?: Promise<unknown> })
      | null;
    if (!editor) return;
    await editor.updateComplete;
    editor.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    editor.shadowRoot
      ?.querySelector<HTMLInputElement>("input[name=label]")
      ?.focus({ preventScroll: true });
  }

  /** The entity rows shown, each staying where it first appeared (saving
   * an annotation doesn't reorder the charts). */
  rows(): string[] {
    if (this.entities) return this.entities;
    if (this._viewRows)
      return plottedEntities(this._viewRows, this._added, this._removed);
    // A chart once shown stays (in this browser): zooming or paging to a
    // time with no annotations on it, a reload, another tab of the panel,
    // or annotations saved or deleted elsewhere don't take it away. Only ✕
    // or Clear charts does. Entities with annotations in view join when
    // the period is loaded (see `reload`), never while you point at it.
    const shown = shownCharts();
    const rows = plottedEntities(shown, this._added, this._removed);
    if (this.isConnected && rows.some((id) => !shown.includes(id)))
      saveShownCharts([...new Set([...shown, ...rows])]);
    const fresh = rows.filter((id) => !this._order.includes(id));
    if (fresh.length) {
      this._order = [...this._order, ...fresh];
      this._saveRows();
    }
    return rows.sort((a, b) => this._order.indexOf(a) - this._order.indexOf(b));
  }

  /** Give each entity with annotations in view a chart, after those shown
   * (unless you took it away with ✕ or Clear charts). */
  private _adopt() {
    const shown = shownCharts();
    const annotated = entitiesWithAnnotations(this._inView()).filter(
      (id) => !this._removed.includes(id)
    );
    const fresh = annotated.filter((id) => !shown.includes(id));
    if (fresh.length && this.isConnected) saveShownCharts([...shown, ...fresh]);
  }

  /** Annotations in the period shown (more are fetched either side). */
  private _inView(list: Annotation[] = this._annotations): Annotation[] {
    const { from, to } = this.range;
    return list.filter((a) => a.start <= to && (a.end ?? a.start) >= from);
  }

  /** Fetch the period's annotations and history. With `adopt`, entities
   * with annotations in view get a chart (a period you chose, or your own
   * save); without it (a save elsewhere, the minute's roll) the charts
   * stay as they are. */
  async reload(adopt = true): Promise<void> {
    if (!this.hass) return;
    const hass = this.hass;
    clearTimeout(this._reloadTimer);
    this._reloadTimer = undefined;
    const fetched = fetchRange(this.range, Date.now());
    this._fetched = fetched;
    this._fetchedRows = this.rows().join(",");
    const { from, to } = fetched;
    const reload = ++this._reloads;
    this._loading = true;
    try {
      const [annotations, labels] = await Promise.all([
        listAnnotations(hass, {
          start_ms: Math.floor(from),
          end_ms: Math.ceil(to),
          entity_ids: this.entities ?? undefined,
          include_general: this.entities ? true : undefined,
          limit: 2000,
        }),
        fetchLabels(hass).catch(() => ({ labels: [], tags: [], uses: [] })),
      ]);
      if (reload !== this._reloads) return;
      this._annotations = annotations;
      this._labels = labels.labels;
      this._uses = labels.uses;
      if (adopt && !this.entities && !this._viewRows) this._adopt();
      const rows = this.rows();
      this._fetchedRows = rows.join(",");
      const history = await fetchHistory(hass, rows, from, to).catch(
        () => ({})
      );
      if (reload !== this._reloads) return;
      this._history = history;
      void this._loadPrices(rows);
      void this._loadOutdoor({ from, to });
    } finally {
      if (reload === this._reloads) this._loading = false;
    }
    void this._loadChanges(fetched);
    void this._loadCompare();
  }

  private _compares = 0;
  /** The period shown beside a past interval as long: each chart's change
   * in amount and cost, and its past line drawn faintly under it. */
  private async _loadCompare(): Promise<void> {
    const hass = this.hass;
    const choice = this._compare;
    const rows = this.rows();
    const ask = ++this._compares;
    if (!hass || !choice || !rows.length) {
      this._compared = null;
      this._ghost = {};
      return;
    }
    if (choice.against === "custom" && choice.start === undefined) return;
    const { from, to } = this.range;
    // Today so far is the day in progress: compared as far as it has got
    // (yesterday to the same time), not with the hours before midnight.
    const zone = timeOpts(hass).timeZone;
    const today = whichDay(this.range, Date.now(), zone) === "today";
    try {
      const found = await fetchCompare(hass, {
        entity_ids: rows,
        start_ms: from,
        end_ms: today ? dayStart(from + 12 * HOUR, zone, 1) : to,
        against: choice.against,
        compare_start_ms: choice.start,
      });
      if (ask !== this._compares) return;
      const offset = found.start - found.compare_start;
      const pastEnd = found.compare_start + (to - from);
      const past = await fetchHistory(
        hass,
        rows,
        found.compare_start,
        pastEnd
      ).catch(() => ({}) as Record<string, HistoryPoint[]>);
      // Where state history doesn't reach back, the hourly statistics
      // draw the past line (as Compare's figures come from them).
      const short = rows.filter(
        (id) => !(past[id] ?? []).some(([t]) => t <= found.compare_start)
      );
      if (short.length) {
        const stats = await fetchStatistics(
          hass,
          short,
          found.compare_start,
          pastEnd,
          (id) => isCumulative(hass, id)
        ).catch(() => ({}) as Record<string, HistoryPoint[]>);
        for (const id of short) if (stats[id]?.length) past[id] = stats[id];
      }
      if (ask !== this._compares) return;
      this._compared = found;
      this._ghost = Object.fromEntries(
        rows.map((id) => [
          id,
          alignGhost(past[id] ?? [], offset, {
            cumulative: isCumulative(hass, id),
            current: this._history[id] ?? [],
            from,
          }),
        ])
      );
    } catch {
      if (ask !== this._compares) return;
      this._compared = null;
      this._ghost = {};
    }
  }

  /** The outdoor temperature over what is fetched, while its line is on. */
  private async _loadOutdoor(
    range: Range | null = this._fetched
  ): Promise<void> {
    const hass = this.hass;
    if (!hass || !this._showOutdoor || !range) {
      this._outdoor = null;
      return;
    }
    const ask = ++this._outdoors;
    try {
      const found = await fetchOutdoor(
        hass,
        range.from,
        Math.min(range.to, Date.now())
      );
      if (ask !== this._outdoors) return;
      this._outdoor = found.entity_id
        ? { points: found.points, unit: found.unit }
        : { points: [], unit: "" };
    } catch {
      if (ask === this._outdoors) this._outdoor = null;
    }
  }

  private _outdoors = 0;

  /** Compare the period with a past one (null: stop comparing). */
  compareWith(choice: { against: Against; start?: number } | null): void {
    this._compare = choice;
    void this._loadCompare();
  }

  private _renderCompare() {
    const hass = this.hass;
    if (!hass || this.entities) return nothing;
    const choice = this._compare;
    return html`<span class="compare">
      <select
        aria-label="Compare with"
        title="Compare the period with a past one as long: each chart draws it faintly and says the difference"
        @change=${(e: Event) => {
          const value = (e.target as HTMLSelectElement).value as Against | "";
          this.compareWith(
            value
              ? {
                  against: value,
                  start:
                    value === "custom"
                      ? (choice?.start ?? this.range.from - 7 * 24 * HOUR)
                      : undefined,
                }
              : null
          );
        }}
      >
        <option value="" ?selected=${!choice}>Compare with…</option>
        ${AGAINST.map(
          (a) =>
            html`<option value=${a} ?selected=${choice?.against === a}>
              ${this._againstLabel(a)}${a === "custom" ? "…" : ""}
            </option>`
        )}
      </select>
      ${choice?.against === "custom"
        ? html`<input
            type="datetime-local"
            class="compare-start"
            aria-label="Compare with the interval starting"
            .value=${toLocalInput(choice.start ?? this.range.from)}
            @change=${(e: Event) => {
              const ms = fromLocalInput((e.target as HTMLInputElement).value);
              if (ms !== null)
                this.compareWith({ against: "custom", start: ms });
            }}
          />`
        : nothing}
    </span>`;
  }

  /** What a comparison is called, the same in the menu and the charts'
   * legends: "Yesterday, same time", "Same time last week". */
  private _againstLabel(a: Against): string {
    const hass = this.hass;
    const span = this.range.to - this.range.from;
    const day = hass
      ? whichDay(this.range, Date.now(), timeOpts(hass).timeZone)
      : null;
    if (a === "previous" && day)
      return day === "today" ? "Yesterday, same time" : "The day before";
    return againstName(a, periodName(span));
  }

  /** The legend's words for the faint past line: its name and when
   * ("Same time last week · Sat, Dec 5, 4:40 PM – Sun 4:40 PM"). */
  private _ghostName(): string {
    const choice = this._compare;
    const found = this._compared;
    const hass = this.hass;
    if (!choice || !hass) return "";
    const name = this._againstLabel(choice.against);
    if (!found) return name;
    const opts = timeOpts(hass);
    return `${name} · ${dateText(found.compare_start, opts)}, ${clockSpan(
      found.compare_start,
      found.compare_end,
      opts
    )}`;
  }

  /** "vs last week", or for Today and Yesterday "vs yesterday" and "vs
   * the day before" rather than "vs before". */
  private _againstShort(against: Against): string {
    if (against !== "previous") return againstShort(against);
    const day = whichDay(this.range, Date.now(), timeOpts(this.hass).timeZone);
    return day === "today"
      ? "vs yesterday"
      : day === "yesterday"
        ? "vs the day before"
        : againstShort(against);
  }

  /** Beside a comparison of a day or more: the weather, "12% more gas,
   * but 20% colder: 7% less per degree-day", or why there is none. */
  private _compareWeather() {
    const hass = this.hass;
    const found = this._compared;
    if (!hass || !this._compare || !found?.weather) return nothing;
    const lines = weatherLines(
      found.weather,
      (id) => entityName(hass, id),
      this._againstShort(this._compare.against).replace(/^vs /, ""),
      hass.locale?.language
    );
    if (!lines) return nothing;
    const text = lines.missing
      ? [lines.missing]
      : lines.sentences.length
        ? lines.sentences
        : lines.seasons;
    if (!text.length) return nothing;
    return html`<div class="compare-weather muted" role="note">
      ${text.map((t) => html`<span>${t}</span>`)}
    </div>`;
  }

  /** "vs last week: 12 ft³ more (up 18%) · $0.13 more" on a row. Each
   * chart is its meter's own figure, whichever would price a label. */
  private _compareNote(id: string) {
    const hass = this.hass;
    const row = this._compared?.rows.find((r) => r.entity_id === id);
    if (!hass || !this._compare || !row) return nothing;
    const text = diffText(row, hass.locale?.language, true);
    if (!text && noReadings(row.then, row))
      // Said, not left out: the past interval had nothing to compare.
      return html`<span class="compare-note none"
        >${noReadingsText(this._compare.against)}</span
      >`;
    if (!text) return nothing;
    return html`<span
      class="compare-note"
      title=${sidesText(row, hass.locale?.language)}
      >${this._againstShort(this._compare.against)}: ${text}</span
    >`;
  }

  /** Unlabeled changes on each row, for periods up to a week. */
  private async _loadChanges(
    range: Range = this._fetched ?? this.range
  ): Promise<void> {
    const hass = this.hass;
    const { from, to } = range;
    if (
      !hass ||
      !this._showChanges ||
      this.range.to - this.range.from > 8 * 24 * HOUR
    ) {
      this._changeLoads++;
      this._changes = {};
      return;
    }
    const rows = this.rows();
    const until = Math.min(to, Date.now());
    const load = ++this._changeLoads;
    const [found, groups] = await Promise.all([
      Promise.all(
        // More than are drawn: frequent small ones are summarised.
        rows.map((id) =>
          fetchChanges(hass, id, from, until, 100).catch(() => [])
        )
      ),
      fetchChangesTogether(hass, rows, from, until).catch(() => []),
    ]);
    if (load !== this._changeLoads) return;
    this._changesFor = { from, to: until };
    this._changes = withGroups(
      Object.fromEntries(rows.map((id, i) => [id, found[i]])),
      groups
    );
  }

  /** An entity's unlabeled changes, when found over the whole period in
   * view (up to now); none while the ones for it are still coming. */
  private _changesOf(id: string): UnlabeledChange[] {
    const f = this._changesFor;
    const { from, to } = this.range;
    if (!this._showChanges || !f) return [];
    if (f.from > from || f.to < Math.min(to, Date.now()) - 15 * 60_000)
      return [];
    return this._changes[id] ?? [];
  }

  /** Labels already used on this entity, or all labels if it has none. */
  private _labelsFor(entityId?: string): string[] {
    if (!entityId) return this._labels;
    const own = new Set(
      this._annotations
        .filter((a) => a.entity_ids.includes(entityId) && !a.one_off)
        .map((a) => a.label.toLowerCase())
    );
    const mine = this._labels.filter((l) => own.has(l.toLowerCase()));
    return mine.length ? mine : this._labels;
  }

  setRange(range: Range): void {
    this.go(range);
  }

  private _period(ms: number) {
    this._preset = ms;
    if (this.syncUrl) savePeriod({ last: ms });
    this.go(lastPeriod(ms, Date.now()));
  }

  /** Today so far (rolling, from midnight) or all of yesterday. */
  private _day(which: "today" | "yesterday") {
    if (this.syncUrl) savePeriod({ day: which });
    this.go(dayRange(which, Date.now(), timeOpts(this.hass).timeZone));
  }

  private _onAnnotate(ev: CustomEvent) {
    this._editorAt = (ev.detail as { entityId: string }).entityId;
    this._openedEditor = true;
    const {
      entityId,
      start,
      end,
      amount: given,
      group,
      suggestions,
    } = ev.detail as {
      entityId: string;
      start: number;
      end: number | null;
      amount?: number | null;
      group?: UnlabeledChange["group"];
      suggestions?: UnlabeledChange["suggestions"];
    };
    if (!entityId) {
      // The General lane: on no entity.
      this._draft = {
        start,
        end,
        label: "",
        note: "",
        tags: [],
        entity_ids: [],
      };
      return;
    }
    if (group) {
      // Meters that changed together: one annotation across all of them.
      const first = group.parts[0];
      this._draft = {
        start: group.start_ms,
        end: group.end_ms > group.start_ms ? group.end_ms : null,
        label: "",
        note: "",
        tags: [],
        entity_ids: group.parts.map((p) => p.entity_id),
        amount: first?.amount ?? null,
        parts: Object.fromEntries(
          group.parts.map((p) => [
            p.entity_id,
            { amount: p.amount, start_ms: p.start_ms, end_ms: p.end_ms },
          ])
        ),
        suggestions,
      };
      return;
    }
    const hass = this.hass;
    const points = this._history[entityId] ?? [];
    const amount =
      given ??
      (hass && end !== null && isCumulative(hass, entityId)
        ? amountOver(points, start, end)
        : null);
    this._draft = {
      start,
      end,
      label: "",
      note: "",
      tags: [],
      entity_ids: [entityId],
      amount,
    };
  }

  /** Unlabeled changes in view that look like one of your labels, newest
   * first (at most 8): each with its guess, Yes (opens the editor with it
   * filled in; you still save) and No (not offered for it again). */
  private _renderGuessList(rows: string[]) {
    const hass = this.hass;
    if (!hass || !this._showChanges) return nothing;
    const seen = new Set<string>();
    const items = rows
      .flatMap((id) =>
        this._changesOf(id)
          .filter(
            (c) =>
              !c.background &&
              c.start_ms >= this.range.from &&
              c.start_ms <= this.range.to &&
              c.suggestions.some((g) => g.source === "yours")
          )
          .map((c) => ({ id, c }))
      )
      .filter(({ c }) => {
        // A change together is listed once, not once per meter.
        const key = c.group ? `g${c.group.start_ms}` : `${c.start_ms}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => b.c.start_ms - a.c.start_ms)
      .slice(0, 8);
    if (!items.length) return nothing;
    const time = timeOpts(hass);
    return html`<section
      class="guess-list"
      aria-label="Unlabeled changes that look like your labels"
    >
      <h3>Unlabeled, and looks like…</h3>
      <ul>
        ${items.map(({ id, c }) => {
          const g = c.suggestions.find((s) => s.source === "yours")!;
          const sure =
            g.likelihood ?? (g.confidence >= 0.6 ? "likely" : "maybe");
          const names = c.group
            ? c.group.parts
                .map((p) => entityName(hass, p.entity_id))
                .join(" + ")
            : entityName(hass, id);
          return html`<li>
            <span class="what"
              ><span class="muted"
                >${dateText(c.start_ms, time)},
                ${clockSpan(
                  c.start_ms,
                  c.end_ms > c.start_ms ? c.end_ms : null,
                  time
                )}
                · ${names} ·
                ${amountText(
                  c,
                  entityUnit(hass, id),
                  hass.locale?.language
                )}</span
              >
              <span
                ><b>${g.label}?</b>
                <span class="muted"
                  >${sure} · ${Math.round(g.confidence * 100)}%</span
                >
                ${g.reason
                  ? html`<span class="muted">${g.reason}</span>`
                  : nothing}</span
              ></span
            >
            <span class="actions">
              <button
                class="yes"
                aria-label="Yes, ${g.label}: open it to save"
                @click=${() => this._acceptListed(id, c, g.label)}
              >
                Yes
              </button>
              <button
                class="quiet no"
                aria-label="No, not ${g.label}"
                @click=${() => void this._rejectListed(id, c, g.label)}
              >
                No
              </button>
            </span>
          </li>`;
        })}
      </ul>
    </section>`;
  }

  private _acceptListed(id: string, c: UnlabeledChange, label: string) {
    this._onAnnotate(
      new CustomEvent("annotate", {
        detail: {
          entityId: id,
          start: c.start_ms,
          end: c.end_ms > c.start_ms ? c.end_ms : null,
          amount: c.amount ?? null,
          group: c.group,
          suggestions: c.suggestions,
        },
      })
    );
    if (this._draft) this._draft = { ...this._draft, label };
  }

  private async _rejectListed(id: string, c: UnlabeledChange, label: string) {
    const hass = this.hass;
    if (!hass) return;
    const ids = c.group ? c.group.parts.map((p) => p.entity_id) : [id];
    const drop = (x: UnlabeledChange) =>
      (c.group ? x.group?.start_ms === c.group.start_ms : x === c)
        ? {
            ...x,
            suggestions: x.suggestions.filter((s) => s.label !== label),
          }
        : x;
    this._changes = Object.fromEntries(
      Object.entries(this._changes).map(([k, list]) => [k, list.map(drop)])
    );
    await rejectGuess(hass, ids, c.group?.start_ms ?? c.start_ms, label).catch(
      () => undefined
    );
  }

  /** A new annotation without dragging (keyboard, screen readers): a
   * moment now, or at the end of the period shown; "Snap to change" then
   * finds the change around it. */
  private _newAnnotation(entityId: string) {
    this._editorAt = entityId;
    this._openedEditor = true;
    this._draft = {
      start: newMoment(this.range, Date.now()),
      end: null,
      label: "",
      note: "",
      tags: [],
      entity_ids: [entityId],
      amount: null,
    };
  }

  /** A new general annotation from now, from the "Add annotation" button. */
  addGeneral(): void {
    this._editorAt = null;
    this._openedEditor = true;
    this._draft = {
      start: Math.floor(Date.now() / 60_000) * 60_000,
      end: null,
      label: "",
      note: "",
      tags: [],
      entity_ids: [],
    };
  }

  private _onEdit(ev: CustomEvent) {
    // A tap meant for the save note's Show, landing just as the note went:
    // it would open whatever band was under it, not the one saved.
    if (Date.now() - this._savedGoneAt < 700) return;
    const chart = ev.target as { entityId?: string } | null;
    this.edit(
      (ev.detail as { annotation: Annotation }).annotation,
      chart?.entityId
    );
  }

  /** Open an annotation in the editor, under `row` if it is shown, else
   * under the first of its entities that is. */
  edit(a: Annotation, row?: string): void {
    const rows = this.rows();
    this._editorAt =
      row && rows.includes(row)
        ? row
        : (a.entity_ids.find((id) => rows.includes(id)) ?? null);
    this._openedEditor = true;
    this._draft = {
      id: a.id,
      start: a.start,
      end: a.end,
      label: a.label,
      note: a.note,
      tags: a.tags,
      entity_ids: a.entity_ids,
      amount: a.amount ?? null,
      one_off: a.one_off ?? false,
      parts: a.parts
        ? Object.fromEntries(
            Object.entries(a.parts).map(([id, p]) => [
              id,
              {
                // Measured over the span when read, for one saved
                // before each meter was ("≈", not stored).
                amount: p.amount ?? a.estimated?.[id] ?? null,
                start_ms: p.start ?? a.start,
                end_ms: p.end ?? a.end,
              },
            ])
          )
        : undefined,
    };
  }

  /** The span highlighted on a row while the editor is open: that meter's
   * own part if it has one, else the annotation's span; nothing on a meter
   * that isn't ticked. `id` "" is the General lane. */
  highlightFor(
    id: string
  ): { start: number; end: number | null; part?: Span | null } | null {
    const draft = this._draft;
    if (!draft) return null;
    const live =
      this._live && this._live.draft === draft
        ? this._live
        : {
            start: draft.start,
            end: draft.end,
            entity_ids: draft.entity_ids,
            parts: draft.parts,
          };
    if (id === "") {
      return live.entity_ids.length
        ? null
        : { start: live.start, end: live.end };
    }
    if (!live.entity_ids.includes(id)) return null;
    // One shared span on every ticked chart (its handles move it on all of
    // them), with this meter's own change marked under it.
    const part = live.parts?.[id];
    const own =
      part &&
      part.start_ms !== null &&
      part.end_ms !== null &&
      part.end_ms > part.start_ms
        ? { start: part.start_ms, end: part.end_ms }
        : null;
    return { start: live.start, end: live.end, part: own };
  }

  /** A chart's handles moved the selection: the editor follows. */
  private _onEdge(ev: CustomEvent) {
    ev.stopPropagation();
    const { start, end, done } = ev.detail as {
      start: number;
      end: number | null;
      done: boolean;
    };
    const editor = this.renderRoot.querySelector("annotation-editor") as
      | (HTMLElement & {
          setSpan?: (s: number, e: number | null, d: boolean) => void;
        })
      | null;
    editor?.setSpan?.(start, end, done);
  }

  /** Saved from the editor here: say so, with Show (zoom to it, and
   * highlight it) and Undo, and highlight it where it is drawn. */
  private _onSaved = (ev: CustomEvent) => {
    ev.preventDefault();
    const { annotation, undo } = ev.detail as {
      annotation: Annotation;
      undo: (() => void) | null;
    };
    this._closeEditor();
    window.clearTimeout(this._savedTimer);
    this._saved = { annotation, undo };
    this._savedTimer = window.setTimeout(() => {
      this._saved = null;
      this._savedGoneAt = Date.now();
    }, 8000);
    this._flashOn(annotation.id);
  };

  /** Highlight an annotation for a moment (a few pulses of its band). */
  private _flashOn(id: string) {
    window.clearTimeout(this._flashTimer);
    this._flash = id;
    this._flashTimer = window.setTimeout(() => (this._flash = null), 3000);
  }

  /** The annotation just saved: zoomed to (unless already in view) and
   * highlighted. */
  private _savedGoneAt = 0;

  private _showSaved() {
    const a = this._saved?.annotation;
    if (!a) return;
    const end = a.end ?? a.start;
    if (a.start < this.range.from || end > this.range.to)
      this.go(spanRange(a.start, a.end));
    this._flashOn(a.id);
    window.clearTimeout(this._savedTimer);
    this._saved = null;
    // Bring the saved one (not another under the pointer) into view.
    void this.updateComplete.then(() => this._scrollToFlash(a.id));
  }

  private async _scrollToFlash(id: string) {
    for (const chart of this.renderRoot.querySelectorAll<
      HTMLElement & { updateComplete?: Promise<unknown> }
    >("annotation-chart")) {
      await chart.updateComplete;
      const found = chart.shadowRoot?.querySelector(
        `[data-annotation="${CSS.escape(id)}"]`
      );
      if (found) {
        chart.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
        return;
      }
    }
  }

  private _renderSaved() {
    const saved = this._saved;
    if (!saved) return nothing;
    return html`<div class="snackbar" role="status">
      <span>Saved “${saved.annotation.label}”</span>
      <button class="quiet" @click=${() => this._showSaved()}>Show</button>
      ${saved.undo
        ? html`<button
            class="quiet"
            @click=${() => {
              saved.undo?.();
              this._saved = null;
            }}
          >
            Undo
          </button>`
        : nothing}
    </div>`;
  }

  private _closeEditor() {
    this._draft = null;
    this._editorAt = null;
    this._invalidate();
    void this.reload();
    // Recent and "Entities with annotations" follow what was just saved.
    if (this.hass) void loadContext(this.hass, true).catch(() => undefined);
  }

  /** Add a chart by a typed entity id or name (scripts, tests). */
  addEntity(value: string): void {
    const text = value.trim();
    if (!text || !this.hass) return;
    const id = findEntity(this.hass, text);
    if (!id) {
      this._addError = `No sensor called “${text}”. Pick one from the list.`;
      return;
    }
    this._addError = "";
    this.addEntities([id]);
  }

  private _removeEntity(id: string) {
    if (this._viewRows && this._view) {
      // Only the charts change; the saved view stays as it was until
      // Save ("modified · Save / Revert").
      this._viewRows = this._viewRows.filter((e) => e !== id);
      this._added = this._added.filter((e) => e !== id);
      return;
    }
    this._added = this._added.filter((e) => e !== id);
    if (!this._removed.includes(id)) this._removed = [...this._removed, id];
    this._saveRows();
  }

  /** Charts for entities picked in the picker (in a saved view, they join
   * the view). */
  addEntities(ids: string[]): void {
    noteRecent(ids);
    if (this._viewRows && this._view) {
      const rows = this._viewRows;
      this._viewRows = [...rows, ...ids.filter((id) => !rows.includes(id))];
    } else {
      this._removed = this._removed.filter((e) => !ids.includes(e));
      this._added = [
        ...this._added,
        ...ids.filter((id) => !this._added.includes(id)),
      ];
      this._saveRows();
    }
    this._adding = false;
  }

  /** Make sure an entity has a chart, as when its name is tapped in an
   * annotation (List, editor, readout). */
  showEntity(id: string): void {
    if (this.entities || this.rows().includes(id)) return;
    noteRecent([id]);
    this._plot(id);
    this._saveRows();
  }

  /** Switch to a saved view by name; null (or an unknown name) goes back
   * to the automatic charts. Remembered as the last view used. */
  private _useView(name: string | null) {
    const view = name ? this._views.find((v) => v.name === name) : undefined;
    this._view = view ? view.name : null;
    this._viewRows = view ? [...view.rows] : null;
    if (view) {
      this._added = [];
      this._removed = [];
    } else {
      this._loadRows();
    }
    setLastView(this._view);
  }

  /** Whether the charts differ from the saved view they came from. */
  viewModified(): boolean {
    if (!this._view || !this._viewRows) return false;
    const saved = this._views.find((v) => v.name === this._view);
    if (!saved) return false;
    const now = this.rows();
    return (
      now.length !== saved.rows.length ||
      now.some((id) => !saved.rows.includes(id))
    );
  }

  /** Save the charts into the view they came from. */
  saveViewChanges(): void {
    if (!this._view) return;
    this._viewRows = this.rows();
    this._persistViews(saveView({ name: this._view, rows: this._viewRows }));
  }

  /** Back to the charts the view was saved with. */
  revertView(): void {
    if (this._view) this._useView(this._view);
  }

  /** Take every chart away (in a view, until it is saved or reverted). */
  clearCharts(): void {
    if (this._viewRows && this._view) {
      this._viewRows = [];
      this._added = [];
      return;
    }
    const rows = this.rows();
    this._added = [];
    saveShownCharts([]);
    this._removed = [...new Set([...this._removed, ...rows])];
    this._focus = null;
    this._saveRows();
  }

  private _saveAsView(name: string) {
    const text = name.trim();
    if (!text) return;
    this._persistViews(saveView({ name: text, rows: this.rows() }));
    this._naming = false;
    const saved = this._views.find(
      (v) => v.name.toLowerCase() === text.toLowerCase()
    );
    this._useView(saved?.name ?? text);
  }

  private _renderViews() {
    return html`<span class="views">
      <select
        aria-label="View"
        title="Saved views: named sets of charts, kept in Home Assistant so they follow you to any browser"
        @change=${(e: Event) => {
          const select = e.target as HTMLSelectElement;
          if (select.value === SAVE_VIEW) {
            this._naming = true;
            select.value = this._view ?? "";
            return;
          }
          this._useView(select.value || null);
        }}
      >
        <option value="" ?selected=${!this._view}>
          View: with annotations
        </option>
        ${this._views.map(
          (v) =>
            html`<option value=${v.name} ?selected=${this._view === v.name}>
              View: ${v.name} (${v.rows.length})
            </option>`
        )}
        <option value=${SAVE_VIEW}>Save these charts as a view…</option>
      </select>
      ${this._naming
        ? html`<input
              class="view-name"
              aria-label="Name for this view"
              placeholder="e.g. Utilities"
              autofocus
              @keydown=${(e: KeyboardEvent) => {
                if (e.key === "Enter")
                  this._saveAsView((e.target as HTMLInputElement).value);
                if (e.key === "Escape") this._naming = false;
              }}
            /><button
              class="save-view"
              @click=${(e: Event) =>
                this._saveAsView(
                  (
                    (e.target as HTMLElement)
                      .previousElementSibling as HTMLInputElement
                  ).value
                )}
            >
              Save view
            </button>`
        : this._view
          ? html`${this.viewModified()
                ? html`<span class="muted view-modified"
                    >modified ·
                    <button
                      class="quiet save-view-changes"
                      title="Save these charts as “${this._view}”"
                      @click=${() => this.saveViewChanges()}
                    >
                      Save
                    </button>
                    /
                    <button
                      class="quiet revert-view"
                      title="Back to the charts “${this._view}” was saved with"
                      @click=${() => this.revertView()}
                    >
                      Revert
                    </button></span
                  >`
                : nothing}<button
                class="quiet delete-view"
                title="Delete the view “${this._view}” (the charts stay)"
                @click=${() => {
                  this._persistViews(deleteView(this._view!));
                  this._useView(null);
                }}
              >
                Delete view
              </button>`
          : nothing}
    </span>`;
  }

  private _renderLane() {
    // Drawn at its real size (not stretched), so text keeps its shape.
    const width = Math.max(100, this._laneWidth);
    const range = this.range;
    const sorted = this._inView().sort((a, b) => a.start - b.start);
    // Stack overlapping bands into up to three tracks.
    const trackEnds: number[] = [];
    const placed = sorted.map((a) => {
      const end = a.end ?? a.start;
      let track = trackEnds.findIndex((e) => e < a.start);
      if (track === -1) {
        track = Math.min(trackEnds.length, 2);
      }
      trackEnds[track] = Math.max(trackEnds[track] ?? 0, end);
      return { a, track };
    });
    // A label is written only where it fits inside its band and clear of
    // the last label on the same track (bands past the third track share
    // it, and at 30 d their labels would overlap).
    const free: number[] = [];
    const labeled = new Set<Annotation>();
    for (const { a, track } of placed) {
      if (a.end === null) continue;
      const x0 = Math.max(0, xOf(a.start, range, width));
      const x1 = Math.min(width, xOf(a.end, range, width));
      const need = a.label.length * 6.2 + 6;
      if (x1 - x0 > need && x0 >= (free[track] ?? -Infinity)) {
        labeled.add(a);
        free[track] = x0 + need;
      } else {
        free[track] = Math.max(free[track] ?? -Infinity, x0 + 3);
      }
    }
    const axis = timeTicks(range, width, timeOpts(this.hass), Date.now());
    return html`<svg
      class="lane"
      viewBox="0 0 ${width} 40"
      role="group"
      aria-label="All annotations in this period"
    >
      ${axis.ticks.map((t) =>
        t.label
          ? svg`<text class="axis ${t.day ? "day" : ""}" x=${t.x} y="39" text-anchor=${t.anchor}>${t.label}</text>`
          : nothing
      )}
      ${axis.now
        ? svg`<text class="axis now" x=${axis.now.x} y="39" text-anchor=${axis.now.anchor}>now</text>`
        : nothing}
      ${placed.map(({ a, track }) => {
        const x0 =
          a.end === null
            ? markerX(xOf(a.start, range, width), width, 6)
            : Math.max(0, xOf(a.start, range, width));
        const x1 = Math.min(width, xOf(a.end ?? a.start, range, width));
        const w = Math.max(3, x1 - x0);
        const y = 2 + track * 10;
        return svg`<g tabindex="0" role="button"
          aria-label=${`Edit ${a.label}, ${formatSpan(a.start, a.end, this.hass?.locale?.language)}`}
          @click=${() => this.edit(a)}
          @keydown=${(ev: KeyboardEvent) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              this.edit(a);
            }
          }}>
          ${
            a.end === null
              ? svg`<path d="M${x0} ${y - 1}l5.5 5.5-5.5 5.5-5.5-5.5z" fill=${colorFor(a)}><title>${a.label}</title></path>
              <rect class="moment-hit" x=${x0 - 12} y=${y} width="24" height="9"></rect>`
              : svg`<rect x=${x0} y=${y} width=${w} height="9" rx="2" fill=${colorFor(a)} fill-opacity="0.8"><title>${a.label}</title></rect>`
          }
          ${
            a.end === null
              ? nothing
              : labeled.has(a)
                ? svg`<text x=${x0 + 3} y=${y + 8}>${a.label}</text>`
                : nothing
          }
        </g>`;
      })}
    </svg>`;
  }

  /** For a meter: how much it rose in the period, and its reading now,
   * since its axis counts from the period's start. */
  private _periodNote(id: string) {
    const hass = this.hass;
    if (!hass || !isCumulative(hass, id)) return nothing;
    const shown = shownPoints(this._history[id] ?? [], this.range);
    if (!shown.length) return nothing;
    const unit = entityUnit(hass, id);
    const first = shown[0][1];
    const last = shown[shown.length - 1][1];
    return html`<span class="muted period"
      >+${formatReading(Math.max(0, last - first), unit, hass.locale?.language)}
      in this period · reads
      ${formatReading(last, unit, hass.locale?.language)}</span
    >`;
  }

  /** Whether a meter is drawn as bars of its usage per hour (or day):
   * the default for meters; a power sensor or a temperature is a line. */
  private _bars(id: string): boolean {
    return (
      !!this.hass && isCumulative(this.hass, id) && !this._totals.includes(id)
    );
  }

  /** Show meters as bars or as their running total: one meter, or (with
   * no id) every meter shown. */
  private _setBars(bars: boolean, id?: string) {
    const ids = id ? [id] : this.rows();
    this._totals = bars
      ? this._totals.filter((e) => !ids.includes(e))
      : [...new Set([...this._totals, ...ids])];
    this._saveRows();
  }

  /** For a meter: Bars (its usage per hour, or per day on a week or
   * more) or Total (its running total). On a week of a gas meter the total
   * climbs steadily with the furnace and a shower is a small step in it;
   * as bars it is a bar of its own. `id` unset: for every meter shown. */
  private _barsToggle(id?: string) {
    const hass = this.hass;
    if (!hass) return nothing;
    const meters = (id ? [id] : this.rows()).filter((e) =>
      isCumulative(hass, e)
    );
    if (!meters.length) return nothing;
    const bars = meters.every((e) => this._bars(e));
    const total = meters.every((e) => !this._bars(e));
    const per = perDay(this.range) ? "day" : "hour";
    return html`<span
      class="seg"
      role="group"
      aria-label=${id ? `Show ${entityName(hass, id)} as` : "Show meters as"}
    >
      <button
        aria-pressed=${bars ? "true" : "false"}
        title="Usage per ${per}, as bars"
        @click=${() => this._setBars(true, id)}
      >
        Bars
      </button>
      <button
        aria-pressed=${total ? "true" : "false"}
        title="The meter's running total, as a line"
        @click=${() => this._setBars(false, id)}
      >
        Total
      </button>
    </span>`;
  }

  /** About what one unit of each meter shown costs now (HA's Energy
   * price), for the live cost while dragging across its bars. */
  private async _loadPrices(rows: string[]): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const missing = rows.filter(
      (id) => !(id in this._prices) && isCumulative(hass, id)
    );
    if (!missing.length) return;
    const now = Date.now();
    const { costs } = await priceWithReasons(
      hass,
      missing.map((entity_id) => ({
        entity_id,
        amount: 1,
        start_ms: now - HOUR,
        end_ms: now,
      }))
    ).catch(() => ({ costs: missing.map(() => null) }));
    const next = { ...this._prices };
    missing.forEach((id, i) => {
      const c = costs[i];
      next[id] =
        c && Number.isFinite(c.cost) && c.currency
          ? { price: c.cost, currency: c.currency }
          : null;
    });
    this._prices = next;
  }

  /** What the marks mean, while unlabeled changes are shown. */
  private _legend() {
    return html`<div class="legend muted" role="note">
      <span><i class="key range"></i>an annotated range (two edges)</span>
      <span><i class="key moment"></i>an annotated moment (one time)</span>
      <span
        ><i class="key dashed"></i>an unlabeled change: tap it to say what it
        was</span
      >
      <span><i class="key yours"></i>looks like one of your labels</span>
      <span
        ><i class="key together"></i>changed with another meter (one colour
        each)</span
      >
      <span
        ><i class="key shaded"></i>many small changes, shaded instead of
        marked</span
      >
    </div>`;
  }

  private _dismissHint() {
    this._hint = false;
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      // Shown again next time.
    }
  }

  /** The editor, hidden when nothing is being edited. It sits under the
   * chart it was opened from (rows are ordered with CSS, so the one editor
   * moves without being re-created), else above the charts. */
  private _renderEditor(rows: string[], candidates: string[]) {
    const at = this._editorAt ? rows.indexOf(this._editorAt) : -1;
    return html`<annotation-editor
      ?hidden=${!this._draft}
      style="order: ${at < 0 ? -1 : 2 * at + 1}"
      .hass=${this.hass}
      .draft=${this._draft}
      .labels=${this._labelsFor(this._draft?.entity_ids[0])}
      .uses=${this._uses}
      @guesses-off=${() => void this._loadChanges()}
      .candidates=${candidates}
      @editor-change=${(ev: CustomEvent) =>
        (this._live = ev.detail as EditorState)}
      @show-entity=${(ev: CustomEvent) =>
        this.showEntity((ev.detail as { entityId: string }).entityId)}
      @zoom-to=${(ev: CustomEvent) => {
        const { start, end } = ev.detail as {
          start: number;
          end: number | null;
        };
        this._zoomTo(start, end);
      }}
      @saved=${this._onSaved}
      @deleted=${this._closeEditor}
      @cancel=${() => {
        this._draft = null;
        this._editorAt = null;
      }}
    ></annotation-editor>`;
  }

  /** A chart's height (S–XL) and Focus, or Full screen when focused. */
  private _rowTools(id: string, name: string) {
    const focused = this._focus === id;
    const size =
      focused && this._focusHeight === null ? null : sizeName(this.plotFor(id));
    const SIZE_NAMES: Record<string, string> = {
      S: "Small",
      M: "Medium",
      L: "Large",
      XL: "Extra large",
    };
    return html`${menu({
      label: `Height of ${name}`,
      icon: MDI_HEIGHT,
      className: "size",
      items: SIZES.map((s) => ({
        text: SIZE_NAMES[s.name] ?? s.name,
        value: s.name,
        checked: size === s.name,
        action: () => this._setHeight(id, s.px),
      })),
    })}
    ${focused
      ? html`<button
          class="full"
          aria-pressed=${this._full ? "true" : "false"}
          title=${this._full ? "Leave full screen" : "Fill the screen"}
          @click=${() => void this._setFull(!this._full)}
        >
          ${this._full ? "Exit full screen" : "Full screen"}
        </button>`
      : html`<button
          class="focus"
          aria-label="Focus on ${name}"
          title="Show only ${name}, tall"
          @click=${() => this.focusOn(id)}
        >
          Focus
        </button>`}`;
  }

  /** The bar under a chart: drag it (or use the arrow keys) to make the
   * chart taller or shorter. Remembered per entity. */
  private _resizeBar(id: string, name: string) {
    return html`<div
      class="resize"
      role="separator"
      aria-orientation="horizontal"
      tabindex="0"
      aria-label="Height of ${name}: drag, or press the up and down arrow keys"
      aria-valuenow=${this.plotFor(id)}
      aria-valuemin=${MIN_PLOT}
      aria-valuemax=${MAX_PLOT}
      title="Drag to make the chart taller or shorter"
      @pointerdown=${(e: PointerEvent) => this._resizeStart(e, id)}
      @keydown=${(e: KeyboardEvent) => this._resizeKey(e, id)}
    >
      <span></span>
    </div>`;
  }

  /** In the focus view, every other chart as a thin strip: its line, its
   * annotations and its unlabeled changes, lined up with the tall chart.
   * Tap its name to focus on it instead. */
  private _renderStrip(id: string, visible: Annotation[]) {
    const hass = this.hass!;
    const name = entityName(hass, id);
    const width = Math.max(100, this._laneWidth);
    const h = 22;
    const range = this.range;
    const path = linePath(this._history[id] ?? [], range, width, h, 3);
    const bands = visible.filter((a) => a.entity_ids.includes(id));
    const changes = this._changesOf(id).filter(
      (c) => c.start_ms <= range.to && c.end_ms >= range.from
    );
    const x = (ms: number) => xOf(ms, range, width);
    return html`<div class="strip" style="order: ${10_000}">
      <button
        class="quiet strip-name"
        title="Focus on ${name}"
        @click=${() => this.focusOn(id)}
      >
        ${name}
      </button>
      <svg
        class="strip-plot"
        viewBox="0 0 ${width} ${h}"
        preserveAspectRatio="none"
        role="img"
        aria-label="${name}: ${bands.length} ${bands.length === 1
          ? "annotation"
          : "annotations"} and ${changes.length} unlabeled ${changes.length ===
        1
          ? "change"
          : "changes"} in view"
      >
        ${bands.map((a) => {
          const x0 = Math.max(0, x(a.start));
          const w = Math.max(2, Math.min(width, x(a.end ?? a.start)) - x0);
          return svg`<rect x=${x0} y="0" width=${w} height=${h} fill=${colorFor(a)} fill-opacity="0.3"><title>${a.label}</title></rect>`;
        })}
        ${changes.map((c) => {
          const x0 = x(c.start_ms);
          const w = Math.max(2, x(c.end_ms) - x0);
          return svg`<rect class="strip-change" x=${x0} y="1" width=${w} height=${h - 2}></rect>`;
        })}
        ${path ? svg`<path class="strip-line" d=${path}></path>` : nothing}
      </svg>
    </div>`;
  }

  render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const range = this.range;
    const all = this.rows();
    const focus = this._focus && all.includes(this._focus) ? this._focus : null;
    const rows = focus ? [focus] : all;
    const visible = this._inView();
    const general = visible.filter(isGeneral);
    const span = range.to - range.from;
    const time = timeOpts(hass);
    const day = whichDay(range, Date.now(), time.timeZone);
    const preset =
      day !== null || PERIODS.some((p) => Math.abs(span - p.ms) < 60_000);
    const when = (ms: number, date: boolean) =>
      new Date(ms).toLocaleString(time.language, {
        ...(date ? { weekday: "short", month: "short", day: "numeric" } : {}),
        hour: "numeric",
        minute: "2-digit",
        hour12: time.hour12,
        timeZone: time.timeZone,
      });
    const [a, b] = [
      zoned(range.from, time.timeZone),
      zoned(range.to, time.timeZone),
    ];
    const sameDay = a.y === b.y && a.mo === b.mo && a.d === b.d;
    // The period's start and end, in HA's time zone and 12/24 h: a rolling
    // "Last 24 h", or the dates of a period paged back.
    const label =
      day === "today"
        ? `Today · ${when(range.from, true)} – now`
        : isLive(range, Date.now())
          ? `Last ${periodName(span)} · ${when(range.from, true)} – now`
          : `${when(range.from, true)} – ${when(range.to, !sameDay)}`;
    const inView = (c: UnlabeledChange) =>
      c.start_ms <= range.to && c.end_ms >= range.from;
    const periodValue = day ?? (preset ? String(span) : "");
    const meterRows = all.filter((e) => isCumulative(hass, e));
    const more: MenuItem[] = [
      {
        text: `Back ${duration(span / 2)}`,
        cls: "more-back phone-only",
        action: () => this.go(pan(range, -0.5)),
      },
      {
        text: `Forward ${duration(span / 2)}`,
        cls: "more-forward phone-only",
        action: () => this.go(pan(range, 0.5)),
      },
      {
        text: `Zoom out to ${duration(span * 2)}`,
        cls: "phone-only",
        action: () => this.go(zoom(range, 2)),
      },
      {
        text: `Zoom in to ${duration(span / 2)}`,
        cls: "phone-only",
        action: () => this.go(zoom(range, 0.5)),
      },
      // Each chart has its own Bars | Total; these set them all.
      ...(this.entities || !meterRows.length
        ? []
        : [
            {
              text: "All meters as bars",
              cls: "all-bars",
              checked: meterRows.every((e) => this._bars(e)),
              action: () => this._setBars(true),
            },
            {
              text: "All meters as running totals",
              cls: "all-totals",
              checked: meterRows.every((e) => !this._bars(e)),
              action: () => this._setBars(false),
            },
          ]),
      ...(preset
        ? []
        : [
            {
              text: `Reset zoom (last ${duration(this._preset)})`,
              action: () => this._period(this._preset),
            },
          ]),
      {
        text: this._showChanges
          ? "Hide unlabeled changes"
          : "Show unlabeled changes",
        action: () => {
          this._showChanges = !this._showChanges;
          this._saveRows();
          void this._loadChanges();
        },
      },
      ...(this.entities || !all.length
        ? []
        : [
            {
              text: "Show outdoor temperature",
              cls: "outdoor",
              checked: this._showOutdoor,
              action: () => {
                this._showOutdoor = !this._showOutdoor;
                this._saveRows();
                void this._loadOutdoor();
              },
            },
          ]),
      {
        text: "How to annotate",
        action: () => (this._hint = true),
      },
    ];
    return html`<div class="top-bar">
        <nav aria-label="Period">
          <select
            class="period-select"
            aria-label="Period"
            @change=${(e: Event) => {
              const v = (e.target as HTMLSelectElement).value;
              if (v === "today" || v === "yesterday") this._day(v);
              else if (v) this._period(Number(v));
            }}
          >
            ${periodValue
              ? nothing
              : html`<option value="" selected>${duration(span)}</option>`}
            <option value="today" ?selected=${day === "today"}>Today</option>
            <option value="yesterday" ?selected=${day === "yesterday"}>
              Yesterday
            </option>
            ${PERIODS.map(
              (p) =>
                html`<option
                  value=${String(p.ms)}
                  ?selected=${!day && Math.abs(span - p.ms) < 60_000}
                >
                  ${p.label}
                </option>`
            )}
          </select>
          ${(["today", "yesterday"] as const).map(
            (which) =>
              html`<button
                class="day-${which}"
                aria-pressed=${day === which ? "true" : "false"}
                @click=${() => this._day(which)}
              >
                ${which === "today" ? "Today" : "Yesterday"}
              </button>`
          )}
          ${PERIODS.map(
            (p) =>
              html`<button
                aria-pressed=${!day && Math.abs(span - p.ms) < 60_000
                  ? "true"
                  : "false"}
                @click=${() => this._period(p.ms)}
              >
                ${p.label}
              </button>`
          )}
          <span class="range">${label}</span>
          ${this._renderCompare()}
          ${menu({
            label: "More: all meters as bars or totals, unlabeled changes",
            className: "more",
            items: more,
          })}
          <span class="steps">
            ${preset
              ? nothing
              : html`<button
                  class="reset"
                  title="Back to the last ${duration(this._preset)}"
                  @click=${() => this._period(this._preset)}
                >
                  Reset zoom
                </button>`}
            <button
              aria-label="Back ${duration(span / 2)}"
              title="Back ${duration(span / 2)}"
              @click=${() => this.go(pan(range, -0.5))}
            >
              ‹
            </button>
            <button
              class="zoom-out"
              aria-label="Zoom out to ${duration(span * 2)}"
              title="Zoom out to ${duration(
                span * 2
              )} (Ctrl/⌘ + scroll, or pinch)"
              @click=${() => this.go(zoom(range, 2))}
            >
              −
            </button>
            <button
              class="zoom-in"
              aria-label="Zoom in to ${duration(span / 2)}"
              title="Zoom in to ${duration(
                span / 2
              )} (Ctrl/⌘ + scroll, or pinch)"
              @click=${() => this.go(zoom(range, 0.5))}
            >
              +
            </button>
            <button
              aria-label="Forward ${duration(span / 2)}"
              title="Forward ${duration(span / 2)}"
              @click=${() => this.go(pan(range, 0.5))}
            >
              ›
            </button>
          </span>
        </nav>
        ${this._renderSaved()}
      </div>
      ${this._compareWeather()}
      ${focus
        ? html`<div class="focus-bar">
            <button class="back" @click=${() => this.focusOn(null)}>
              ‹ All charts
            </button>
            <span class="muted"
              >${entityName(hass, focus)} · Ctrl/⌘ + scroll or pinch to zoom,
              drag the time axis to pan</span
            >
          </div>`
        : nothing}
      ${this._renderLane()}
      ${this.entities
        ? nothing
        : html`<div class="row general-row">
            <header>
              <span class="name">General</span>
              <span class="muted lane-note"
                >${general.length
                  ? "on no entity"
                  : "drag or tap here for something on no entity, like a holiday"}</span
              >
              <button class="add-general" @click=${() => this.addGeneral()}>
                + Add annotation
              </button>
            </header>
            <annotation-chart
              lane
              entity-id=""
              .range=${range}
              .time=${time}
              .annotations=${general}
              .flash=${this._flash}
              .highlight=${this.highlightFor("")}
              @annotate=${this._onAnnotate}
              @edit-annotation=${this._onEdit}
              @edge-change=${this._onEdge}
            ></annotation-chart>
          </div>`}
      ${this._hint && !this.entities && rows.length
        ? html`<div class="hint">
            ${alertBox(
              "info",
              html`<b>Drag across a chart</b> to annotate a range, or
                <b>tap</b> for a moment; tap an annotation to edit it. Hover, or
                press and hold on a phone, to read a value. Ctrl/⌘ + scroll or
                pinch to zoom; drag the time axis to pan.`,
              html`<button class="quiet" @click=${() => this._dismissHint()}>
                Got it
              </button>`
            )}
          </div>`
        : nothing}
      <div class="rows">
        ${this._renderEditor(rows, all)}
        ${rows.length
          ? rows.map((id, index) => {
              const name = entityName(hass, id);
              return html`<div
                class="row ${focus ? "focused" : ""}"
                style="order: ${2 * index}"
              >
                <header>
                  ${this.entities
                    ? nothing
                    : html`<annotations-star
                        .hass=${hass}
                        entity-id=${id}
                      ></annotations-star>`}
                  <span class="name">${name}</span>
                  ${isRecalled(hass, id)
                    ? html`<span
                        class="muted waiting"
                        title="Home Assistant has no state for it yet (its integration may still be starting); its history is shown"
                        >waiting for the next reading</span
                      >`
                    : nothing}
                  ${this._periodNote(id)} ${this._compareNote(id)}
                  ${this._barsToggle(id)} ${this._rowTools(id, name)}
                  ${this.entities || focus
                    ? nothing
                    : html`<button
                        class="quiet remove"
                        aria-label="Remove ${name} from the graph"
                        @click=${() => this._removeEntity(id)}
                      >
                        ✕
                      </button>`}
                </header>
                <annotation-chart
                  entity-id=${id}
                  .range=${range}
                  .plotHeight=${this.plotFor(id)}
                  .points=${this._history[id] ?? []}
                  .ghost=${this._compare ? (this._ghost[id] ?? []) : []}
                  .annotations=${visible.filter((a) =>
                    a.entity_ids.includes(id)
                  )}
                  .general=${general}
                  .highlight=${this.highlightFor(id)}
                  .changes=${this._changesOf(id).filter(inView)}
                  .names=${Object.fromEntries(
                    [
                      ...all,
                      ...visible.flatMap((a) => a.cost?.priced_by ?? []),
                    ].map((r) => [r, entityName(hass, r)])
                  )}
                  .unit=${entityUnit(hass, id)}
                  .cumulative=${isCumulative(hass, id)}
                  .rate=${this._bars(id)}
                  .color=${meterColor(
                    meterKind(hass, id),
                    colorScheme(hass) === "dark"
                  )}
                  .ghostName=${this._ghostName()}
                  .outdoor=${this._showOutdoor &&
                  !/°|^K$/.test(entityUnit(hass, id))
                    ? (this._outdoor?.points ?? [])
                    : []}
                  .outdoorUnit=${this._outdoor?.unit ?? ""}
                  .unitPrice=${this._prices[id] ?? null}
                  .flash=${this._flash}
                  .time=${time}
                  @annotate=${this._onAnnotate}
                  @edit-annotation=${this._onEdit}
                  @range-request=${this._onRangeRequest}
                  @edge-change=${this._onEdge}
                  @show-entity=${(ev: CustomEvent) =>
                    this.showEntity(
                      (ev.detail as { entityId: string }).entityId
                    )}
                ></annotation-chart>
                ${this._resizeBar(id, name)}
              </div>`;
            })
          : this._loading
            ? html`<div class="empty muted">Loading…</div>`
            : this._renderEmpty()}
        ${focus
          ? all
              .filter((id) => id !== focus)
              .map((id) => this._renderStrip(id, visible))
          : nothing}
      </div>
      ${this.entities
        ? html`<div class="add card-add">
            ${rows.length
              ? html`<button
                  class="add-annotation"
                  @click=${() => this._newAnnotation(rows[0])}
                >
                  + Add annotation
                </button>`
              : nothing}
            <span class="muted"
              >Drag across a chart to annotate; Ctrl/⌘ + scroll or pinch to
              zoom.</span
            >
          </div>`
        : html`${this._adding
              ? html`<annotations-entity-picker
                  .hass=${hass}
                  .shown=${all}
                  .annotated=${entitiesWithAnnotations(this._annotations)}
                  @add-entities=${(e: CustomEvent) =>
                    this.addEntities((e.detail as { ids: string[] }).ids)}
                  @clear-charts=${() => this.clearCharts()}
                  @close=${() => (this._adding = false)}
                ></annotations-entity-picker>`
              : nothing}
            <div class="add">
              ${this._adding
                ? nothing
                : html`<button
                    class="add-entity"
                    @click=${() => this._openPicker()}
                  >
                    + Add entity
                  </button>`}
              ${this._renderViews()}
              ${rows.length ? this._renderOpeners(false) : nothing}
              ${rows.length
                ? this._confirmClear
                  ? html`<span class="confirm" role="alert"
                      >Remove all ${rows.length} charts?
                      <button
                        class="confirm-clear"
                        @click=${() => {
                          this._confirmClear = false;
                          this.clearCharts();
                        }}
                      >
                        Remove
                      </button>
                      <button
                        class="quiet"
                        @click=${() => (this._confirmClear = false)}
                      >
                        Keep
                      </button></span
                    >`
                  : html`<button
                      class="quiet clear-charts"
                      title="Take every chart away (annotations are kept)"
                      @click=${() => (this._confirmClear = true)}
                    >
                      Clear charts
                    </button>`
                : nothing}
              ${this._addError
                ? html`<span class="error" role="alert"
                    >${this._addError}</span
                  >`
                : nothing}
              <label class="muted toggle">
                <input
                  type="checkbox"
                  .checked=${this._showChanges}
                  @change=${(e: Event) => {
                    this._showChanges = (e.target as HTMLInputElement).checked;
                    this._saveRows();
                    void this._loadChanges();
                  }}
                />
                Show unlabeled changes
              </label>
              ${this._showChanges ? this._legend() : nothing}
              ${this._renderGuessList(rows)}
              ${rows.length && !this._hint
                ? html`<button
                    class="quiet how-to"
                    @click=${() => (this._hint = true)}
                  >
                    How to annotate
                  </button>`
                : nothing}
            </div>`} `;
  }
}

/** The entity a typed name means: its id, its name, or the one numeric
 * sensor whose id or name contains it. Exported for tests. */
export function findEntity(hass: HassLike, text: string): string | null {
  if (hass.states[text]) return text;
  const wanted = text.toLowerCase();
  const ids = numericEntities(hass);
  const named = ids.filter(
    (id) => entityName(hass, id).toLowerCase() === wanted
  );
  if (named.length === 1) return named[0];
  const partial = ids.filter(
    (id) =>
      id.toLowerCase().includes(wanted) ||
      entityName(hass, id).toLowerCase().includes(wanted)
  );
  return partial.length === 1 ? partial[0] : null;
}

/** The Energy dashboard's consumption meters worth a chart on a first
 * visit: those with a number to plot, not money (a cost meter), meters
 * first, at most four. Exported for tests. */
export function firstRunEntities(
  hass: HassLike,
  energy: Iterable<string>
): string[] {
  const numeric = new Set(numericEntities(hass));
  const ids = [...energy].filter(
    (id) =>
      numeric.has(id) && hass.states[id]?.attributes.device_class !== "monetary"
  );
  const meters = ids.filter((id) => isCumulative(hass, id));
  return [...meters, ...ids.filter((id) => !meters.includes(id))].slice(0, 4);
}

const SHOWN_KEY = "annotations.timeline.shown";

/** Where the charts shown are kept: this browser (local storage), else
 * this tab. */
function shownStore(): Storage {
  try {
    if (window.localStorage) return window.localStorage;
  } catch {
    // Local storage blocked: this tab only.
  }
  return window.sessionStorage;
}

/** The charts shown so far in this browser. */
function shownCharts(): string[] {
  try {
    const ids = JSON.parse(shownStore().getItem(SHOWN_KEY) ?? "[]") as unknown;
    return Array.isArray(ids) ? ids.filter((i) => typeof i === "string") : [];
  } catch {
    return [];
  }
}

function saveShownCharts(ids: string[]) {
  try {
    shownStore().setItem(SHOWN_KEY, JSON.stringify(ids));
  } catch {
    // Kept for this timeline only.
  }
}

const PERIOD_KEY = "annotations.timeline.period";

interface SavedPeriod {
  day?: "today" | "yesterday";
  last?: number;
}

/** The period button last chosen in this browser. */
function loadPeriod(): SavedPeriod | null {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(PERIOD_KEY) ?? "null"
    ) as SavedPeriod | null;
    if (saved?.day === "today" || saved?.day === "yesterday")
      return { day: saved.day };
    if (typeof saved?.last === "number" && saved.last > 0)
      return { last: saved.last };
  } catch {
    // Storage unavailable: the default period.
  }
  return null;
}

function savePeriod(period: SavedPeriod) {
  try {
    window.localStorage.setItem(PERIOD_KEY, JSON.stringify(period));
  } catch {
    // Not remembered.
  }
}

const GROUP_COLORS = 6;
const SAVE_VIEW = "\u0000save";
const ROWS_KEY = "annotations.timeline.rows";
const HINT_KEY = "annotations.timeline.hint";

/** Add each change together to the rows of its entities, in place of the
 * single changes it is made of. Pure; exported for tests. */
export function withGroups(
  changes: Record<string, UnlabeledChange[]>,
  groups: ChangeGroup[]
): Record<string, UnlabeledChange[]> {
  const out: Record<string, UnlabeledChange[]> = {};
  for (const [id, list] of Object.entries(changes)) out[id] = [...list];
  groups.forEach((g, index) => {
    for (const part of g.parts) {
      const row = out[part.entity_id];
      if (!row) continue;
      const kept = row.filter(
        (c) => c.group || c.end_ms < part.start_ms || c.start_ms > part.end_ms
      );
      kept.push({
        start_ms: part.start_ms,
        end_ms: part.end_ms,
        kind: "together",
        amount: part.amount ?? undefined,
        suggestions: g.suggestions,
        group: {
          index: index % GROUP_COLORS,
          parts: g.parts,
          start_ms: g.start_ms,
          end_ms: g.end_ms,
        },
      });
      out[part.entity_id] = kept.sort((a, b) => a.start_ms - b.start_ms);
    }
  });
  return out;
}

/** A period's length as its button says it: "24 h", "7 d". */
export function periodName(ms: number): string {
  const hours = Math.round(ms / 3_600_000);
  if (hours >= 48 && hours % 24 === 0) return `${hours / 24} d`;
  if (hours >= 1 && Math.abs(ms - hours * 3_600_000) < 60_000)
    return `${hours} h`;
  return duration(ms);
}

/** A period that ends now (within 90 s): it rolls with the clock. */
export function isLive(range: Range, now: number): boolean {
  return Math.abs(range.to - now) < 90_000;
}

/** Where "+ New annotation" puts its moment: now when now is in the period
 * shown (or just past its end), else the period's end; to the minute, as
 * the editor shows it. */
export function newMoment(range: Range, now: number): number {
  const at = now >= range.from && now <= range.to + 5 * 60_000 ? now : range.to;
  return Math.floor(Math.min(at, now) / 60_000) * 60_000;
}

if (!customElements.get("annotations-timeline")) {
  customElements.define("annotations-timeline", AnnotationsTimeline);
}
