import { LitElement, css, html, nothing, svg } from "lit";
import {
  CHANGED_EVENT,
  fetchChanges,
  fetchChangesTogether,
  fetchHistory,
  fetchLabels,
  listAnnotations,
} from "../lib/api";
import {
  amountOver,
  entityName,
  entityUnit,
  formatSpan,
  isCumulative,
  numericEntities,
} from "../lib/format";
import {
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
  pan,
  plottedEntities,
  shownPoints,
  xOf,
  zoom,
  type Range,
} from "../lib/timeline";
import type {
  Annotation,
  AnnotationDraft,
  HassLike,
  HistoryPoint,
  UnlabeledChange,
  ChangeGroup,
} from "../lib/types";
import type { EditorState } from "./annotation-editor";
import "./annotation-chart";
import "./annotation-editor";
import { buttonStyles } from "./shared-styles";

/** The timeline graph: every annotation in a period as bands, and a chart
 * row for each entity that has annotations in view (plus any you add).
 * `entities` fixes the rows instead (the card). */
export class AnnotationsTimeline extends LitElement {
  static properties = {
    hass: { attribute: false },
    entities: { attribute: false },
    hours: { type: Number },
    range: { attribute: false },
    _annotations: { state: true },
    _history: { state: true },
    _added: { state: true },
    _removed: { state: true },
    _draft: { state: true },
    _labels: { state: true },
    _adding: { state: true },
    _loading: { state: true },
    _changes: { state: true },
    _showChanges: { state: true },
    _editorAt: { state: true },
    _addError: { state: true },
    _rate: { state: true },
    _hint: { state: true },
    _live: { state: true },
  };

  declare hass?: HassLike;
  declare entities: string[] | null;
  declare hours: number;
  declare range: Range;
  declare _annotations: Annotation[];
  declare _history: Record<string, HistoryPoint[]>;
  declare _added: string[];
  declare _removed: string[];
  declare _draft: AnnotationDraft | null;
  declare _labels: string[];
  declare _adding: boolean;
  declare _loading: boolean;
  declare _changes: Record<string, UnlabeledChange[]>;
  declare _showChanges: boolean;
  /** The row the editor opens under: the chart it was opened from. */
  declare _editorAt: string | null;
  declare _addError: string;
  /** Meters shown as usage per hour instead of their running total. */
  declare _rate: string[];
  /** The one-line "drag to annotate, hold to read" tip, until dismissed. */
  declare _hint: boolean;
  /** What the open editor holds now (after Snap, a tick): its span, meters
   * and each meter's own part, for the highlight on each chart. */
  declare _live: EditorState | null;

  private _loadedKey = "";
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
    this._annotations = [];
    this._history = {};
    this._added = [];
    this._removed = [];
    this._draft = null;
    this._live = null;
    this._labels = [];
    this._adding = false;
    this._loading = false;
    this._changes = {};
    // Off until asked for: the chart shows your own annotations first.
    this._showChanges = false;
    this._editorAt = null;
    this._addError = "";
    this._rate = [];
    this._hint = false;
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
        nav .range {
          order: -1;
          flex-basis: 100%;
          text-align: left;
        }
        .steps {
          margin-left: auto;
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
      .lane rect {
        cursor: pointer;
      }
      .lane g:focus-visible {
        outline: none;
      }
      .lane g:focus-visible rect {
        stroke: var(--primary-color, #03a9f4);
        stroke-width: 2;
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
      .row header button.rate {
        white-space: nowrap;
      }
      @media (max-width: 480px) {
        .row header {
          flex-wrap: wrap;
        }
        .row header .period {
          order: 3;
          flex-basis: 100%;
        }
      }
      .general-row header .name {
        flex: none;
        font-weight: 500;
      }
      .general-row header .hint {
        flex: 1;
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
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        margin: 0 16px 8px;
        padding: 6px 10px;
        border-radius: 6px;
        font-size: 0.9em;
        background: var(--secondary-background-color, #f3f3f3);
      }
      button.rate[aria-pressed="true"] {
        color: var(--primary-color);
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
    if (!this.entities) this._loadRows();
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
      } | null;
      this._hint = window.localStorage.getItem(HINT_KEY) === null;
      if (!saved) return;
      this._rate = saved.rate ?? [];
      this._added = saved.added ?? [];
      this._removed = saved.removed ?? [];
      this._order = saved.order ?? [];
      this._showChanges = saved.changes === true;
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
          rate: this._rate,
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
  }

  protected willUpdate(changed: Map<string, unknown>): void {
    // `hours` (the card's hours_to_show) sets the period, unless the range
    // itself was changed in the same update. The constructor's default range
    // shows up as changed on the first update too, with no old value.
    const rangeMoved =
      changed.has("range") && changed.get("range") !== undefined;
    if (changed.has("hours") && !rangeMoved && this.hours) {
      this.range = lastPeriod(this.hours * HOUR, Date.now());
    }
  }

  private _openedEditor = false;

  protected updated(): void {
    if (this._openedEditor && this._draft) {
      this._openedEditor = false;
      void this._focusEditor();
    }
    if (!this.hass) return;
    if (!this._subscribed) {
      this._subscribed = true;
      void this._subscribe();
    }
    const key = `${this.range.from}|${this.range.to}|${this.rows().join(",")}`;
    if (key !== this._loadedKey) {
      this._loadedKey = key;
      void this.reload();
    }
  }

  private async _subscribe() {
    const subscribe = this.hass?.connection.subscribeEvents;
    if (!subscribe) return;
    try {
      this._unsubscribe = await subscribe.call(
        this.hass!.connection,
        () => {
          this._loadedKey = "";
          void this.reload();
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
    const rows = plottedEntities(
      entitiesWithAnnotations(this._annotations),
      this._added,
      this._removed
    );
    const fresh = rows.filter((id) => !this._order.includes(id));
    if (fresh.length) {
      this._order = [...this._order, ...fresh];
      this._saveRows();
    }
    return rows.sort((a, b) => this._order.indexOf(a) - this._order.indexOf(b));
  }

  async reload(): Promise<void> {
    if (!this.hass) return;
    const hass = this.hass;
    const { from, to } = this.range;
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
        fetchLabels(hass).catch(() => ({ labels: [], tags: [] })),
      ]);
      if (reload !== this._reloads) return;
      this._annotations = annotations;
      this._labels = labels.labels;
      const rows = this.rows();
      const history = await fetchHistory(hass, rows, from, to).catch(
        () => ({})
      );
      if (reload !== this._reloads) return;
      this._history = history;
    } finally {
      if (reload === this._reloads) this._loading = false;
    }
    void this._loadChanges();
  }

  /** Unlabeled changes on each row, for periods up to a week. */
  private async _loadChanges(): Promise<void> {
    const hass = this.hass;
    const { from, to } = this.range;
    if (!hass || !this._showChanges || to - from > 8 * 24 * HOUR) {
      this._changes = {};
      return;
    }
    const rows = this.rows();
    const until = Math.min(to, Date.now());
    const [found, groups] = await Promise.all([
      Promise.all(
        // More than are drawn: frequent small ones are summarised.
        rows.map((id) =>
          fetchChanges(hass, id, from, until, 100).catch(() => [])
        )
      ),
      fetchChangesTogether(hass, rows, from, until).catch(() => []),
    ]);
    this._changes = withGroups(
      Object.fromEntries(rows.map((id, i) => [id, found[i]])),
      groups
    );
  }

  /** Labels already used on this entity, or all labels if it has none. */
  private _labelsFor(entityId?: string): string[] {
    if (!entityId) return this._labels;
    const own = new Set(
      this._annotations
        .filter((a) => a.entity_ids.includes(entityId))
        .map((a) => a.label.toLowerCase())
    );
    const mine = this._labels.filter((l) => own.has(l.toLowerCase()));
    return mine.length ? mine : this._labels;
  }

  setRange(range: Range): void {
    this.range = range;
  }

  private _period(ms: number) {
    this.range = lastPeriod(ms, Date.now());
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

  /** A new annotation without dragging (keyboard, screen readers): a
   * moment now, or at the end of the period shown; "Snap to change" then
   * finds the change around it. */
  private _newAnnotation(entityId: string) {
    this._editorAt = entityId;
    this._openedEditor = true;
    this._draft = {
      start: Math.round(Math.min(Date.now(), this.range.to)),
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
      start: Math.round(Date.now() / 60_000) * 60_000,
      end: null,
      label: "",
      note: "",
      tags: [],
      entity_ids: [],
    };
  }

  private _onEdit(ev: CustomEvent) {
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
      parts: a.parts
        ? Object.fromEntries(
            Object.entries(a.parts).map(([id, p]) => [
              id,
              { amount: p.amount, start_ms: p.start, end_ms: p.end },
            ])
          )
        : undefined,
    };
  }

  /** The span highlighted on a row while the editor is open: that meter's
   * own part if it has one, else the annotation's span; nothing on a meter
   * that isn't ticked. `id` "" is the General lane. */
  highlightFor(id: string): { start: number; end: number | null } | null {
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
    const part = live.parts?.[id];
    if (
      part &&
      part.start_ms !== null &&
      part.end_ms !== null &&
      part.end_ms > part.start_ms
    )
      return { start: part.start_ms, end: part.end_ms };
    return { start: live.start, end: live.end };
  }

  private _closeEditor() {
    this._draft = null;
    this._editorAt = null;
    this._loadedKey = "";
    void this.reload();
  }

  private _addEntity(value: string) {
    const text = value.trim();
    if (!text || !this.hass) return;
    const id = findEntity(this.hass, text);
    if (!id) {
      this._addError = `No sensor called “${text}”. Pick one from the list.`;
      return;
    }
    this._addError = "";
    this._removed = this._removed.filter((e) => e !== id);
    if (!this._added.includes(id)) this._added = [...this._added, id];
    this._adding = false;
    this._saveRows();
  }

  private _removeEntity(id: string) {
    this._added = this._added.filter((e) => e !== id);
    if (!this._removed.includes(id)) this._removed = [...this._removed, id];
    this._saveRows();
  }

  private _renderLane() {
    // Drawn at its real size (not stretched), so text keeps its shape.
    const width = Math.max(100, this._laneWidth);
    const range = this.range;
    const sorted = [...this._annotations].sort((a, b) => a.start - b.start);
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
        const x0 = Math.max(0, xOf(a.start, range, width));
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
          <rect x=${x0} y=${y} width=${w} height="9" rx="2" fill=${colorFor(a)} fill-opacity="0.8"><title>${a.label}</title></rect>
          ${w > a.label.length * 6.2 + 6 ? svg`<text x=${x0 + 3} y=${y + 8}>${a.label}</text>` : nothing}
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

  /** For a meter: show its usage per hour (bars) or its running total. On
   * a week of a gas meter the total climbs steadily with the furnace and a
   * shower is a small step in it; per hour it is a bar of its own. */
  private _rateToggle(id: string) {
    const hass = this.hass;
    if (!hass || !isCumulative(hass, id)) return nothing;
    const on = this._rate.includes(id);
    const per =
      this.range.to - this.range.from > 8 * 24 * HOUR ? "day" : "hour";
    return html`<button
      class="quiet rate"
      aria-pressed=${on ? "true" : "false"}
      title=${on ? "Show the running total" : `Show the usage per ${per}`}
      @click=${() => {
        this._rate = on
          ? this._rate.filter((e) => e !== id)
          : [...this._rate, id];
        this._saveRows();
      }}
    >
      Per ${per}
    </button>`;
  }

  /** What the marks mean, while unlabeled changes are shown. */
  private _legend() {
    return html`<div class="legend muted" role="note">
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
  private _renderEditor(rows: string[]) {
    const at = this._editorAt ? rows.indexOf(this._editorAt) : -1;
    return html`<annotation-editor
      ?hidden=${!this._draft}
      style="order: ${at < 0 ? -1 : 2 * at + 1}"
      .hass=${this.hass}
      .draft=${this._draft}
      .labels=${this._labelsFor(this._draft?.entity_ids[0])}
      .candidates=${rows}
      @editor-change=${(ev: CustomEvent) =>
        (this._live = ev.detail as EditorState)}
      @saved=${this._closeEditor}
      @deleted=${this._closeEditor}
      @cancel=${() => {
        this._draft = null;
        this._editorAt = null;
      }}
    ></annotation-editor>`;
  }

  render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const range = this.range;
    const rows = this.rows();
    const general = this._annotations.filter(isGeneral);
    const span = range.to - range.from;
    const time = timeOpts(hass);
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
    // The period's start and end, in HA's time zone and 12/24 h.
    const label = `${when(range.from, true)} – ${when(range.to, !sameDay)}`;
    return html`<nav aria-label="Period">
        ${PERIODS.map(
          (p) =>
            html`<button
              aria-pressed=${Math.abs(span - p.ms) < 60_000 ? "true" : "false"}
              @click=${() => this._period(p.ms)}
            >
              ${p.label}
            </button>`
        )}
        <span class="range">${label}</span>
        <span class="steps">
          <button
            aria-label="Back ${duration(span / 2)}"
            title="Back ${duration(span / 2)}"
            @click=${() => (this.range = pan(range, -0.5))}
          >
            ‹
          </button>
          <button
            aria-label="Zoom out to ${duration(span * 2)}"
            title="Zoom out to ${duration(span * 2)}"
            @click=${() => (this.range = zoom(range, 2))}
          >
            −
          </button>
          <button
            aria-label="Zoom in to ${duration(span / 2)}"
            title="Zoom in to ${duration(span / 2)}"
            @click=${() => (this.range = zoom(range, 0.5))}
          >
            +
          </button>
          <button
            aria-label="Forward ${duration(span / 2)}"
            title="Forward ${duration(span / 2)}"
            @click=${() => (this.range = pan(range, 0.5))}
          >
            ›
          </button>
        </span>
      </nav>
      ${this._renderLane()}
      ${this.entities
        ? nothing
        : html`<div class="row general-row">
            <header>
              <span class="name">General</span>
              <span class="muted hint">not on an entity</span>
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
              .highlight=${this.highlightFor("")}
              @annotate=${this._onAnnotate}
              @edit-annotation=${this._onEdit}
            ></annotation-chart>
          </div>`}
      ${this._hint && !this.entities
        ? html`<div class="hint" role="note">
            <span
              >Drag across a chart to annotate. Hover, or press and hold on a
              phone, to read the values.</span
            >
            <button class="quiet" @click=${() => this._dismissHint()}>
              Got it
            </button>
          </div>`
        : nothing}
      <div class="rows">
        ${this._renderEditor(rows)}
        ${rows.length
          ? rows.map(
              (id, index) =>
                html`<div class="row" style="order: ${2 * index}">
                  <header>
                    <span class="name">${entityName(hass, id)}</span>
                    ${this._periodNote(id)} ${this._rateToggle(id)}
                    ${this.entities
                      ? nothing
                      : html`<button
                          class="quiet remove"
                          aria-label="Remove ${entityName(
                            hass,
                            id
                          )} from the graph"
                          @click=${() => this._removeEntity(id)}
                        >
                          ✕
                        </button>`}
                  </header>
                  <annotation-chart
                    entity-id=${id}
                    .range=${range}
                    .points=${this._history[id] ?? []}
                    .annotations=${this._annotations.filter((a) =>
                      a.entity_ids.includes(id)
                    )}
                    .general=${general}
                    .highlight=${this.highlightFor(id)}
                    .changes=${this._showChanges
                      ? (this._changes[id] ?? [])
                      : []}
                    .names=${Object.fromEntries(
                      rows.map((r) => [r, entityName(hass, r)])
                    )}
                    .unit=${entityUnit(hass, id)}
                    .cumulative=${isCumulative(hass, id)}
                    .rate=${this._rate.includes(id)}
                    .time=${time}
                    @annotate=${this._onAnnotate}
                    @edit-annotation=${this._onEdit}
                  ></annotation-chart>
                </div>`
            )
          : html`<div class="empty muted">
              ${this._loading
                ? "Loading…"
                : "No annotations in this period. Add an entity below, then drag across its chart to annotate."}
            </div>`}
      </div>
      ${this.entities
        ? nothing
        : html`<div class="add">
            ${this._adding
              ? html`<input
                    list="annotations-entities"
                    placeholder="sensor.…"
                    aria-label="Entity to add"
                    @keydown=${(e: KeyboardEvent) => {
                      if (e.key === "Enter")
                        this._addEntity((e.target as HTMLInputElement).value);
                    }}
                    @change=${(e: Event) =>
                      this._addEntity((e.target as HTMLInputElement).value)}
                  />
                  ${this._addError
                    ? html`<span class="error" role="alert"
                        >${this._addError}</span
                      >`
                    : nothing}
                  <datalist id="annotations-entities">
                    ${numericEntities(hass).map(
                      (id) =>
                        html`<option value=${id}>
                          ${entityName(hass, id)}
                        </option>`
                    )}
                  </datalist>`
              : html`<button @click=${() => (this._adding = true)}>
                  + Add entity
                </button>`}
            ${rows.length
              ? html`<button @click=${() => this._newAnnotation(rows[0])}>
                  + New annotation
                </button>`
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
            <span class="muted"
              >Drag across a chart to annotate a span; tap for a moment; tap a
              dashed change to say what it was. Use the General lane for things
              on no entity, like a holiday.</span
            >
          </div>`}`;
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

const GROUP_COLORS = 6;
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

if (!customElements.get("annotations-timeline")) {
  customElements.define("annotations-timeline", AnnotationsTimeline);
}
