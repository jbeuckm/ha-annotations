import { LitElement, css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import {
  deleteAnnotation,
  findParts,
  priceWithReasons,
  proposeSpans,
  rejectGuess,
  saveAnnotation,
  setOptions,
  suggestLabels,
  suggestTogether,
} from "../lib/api";
import {
  entityName,
  formatAmount,
  formatDraw,
  formatEnergy,
  energyReadout,
  isPowerUnit,
  entityUnit,
  fromLocalInput,
  parseTags,
  toLocalInput,
  guessReasons,
  costSuffix,
  formatCost,
  noCostText,
  isCumulative,
} from "../lib/format";
import {
  clockSpan,
  clockTime,
  dateText,
  duration,
  timeOpts,
} from "../lib/axis";
import { annotationUrl } from "../lib/deeplink";
import { toast } from "../lib/toast";
import type {
  AnnotationDraft,
  Cost,
  CostTotal,
  DraftPart,
  FoundPart,
  HassLike,
  LabelUse,
  NoCost,
  SpanProposal,
  Suggestion,
} from "../lib/types";
import { noCost, noCostStyles } from "./no-cost";
import { buttonStyles } from "./shared-styles";
import { labelChips } from "../lib/labels";
import { meterKind } from "../lib/meters";
import {
  CONTEXT_EVENT,
  canEdit,
  currentContext,
  loadContext,
  rankContext,
} from "../lib/entity-context";
import { rankEntities, type EntityGroup } from "../lib/rank";
import "./star-button";
import { fetchCompare, type Against, type CompareResult } from "../lib/api";
import { weatherLines } from "../lib/weather";
import {
  AGAINST,
  againstName,
  againstShort,
  diffText,
  noReadings,
  noReadingsText,
  sidesText,
  totalDiffText,
} from "../lib/compare";

/** Said under the label field when Save is pressed without one. */
const LABEL_MISSING = "Add a label first.";

const GROUP_SHORT: Record<EntityGroup, string> = {
  favourite: "★ Favourite",
  meter: "Meter",
  annotated: "Annotated",
  recent: "Recent",
  other: "",
};

/** What the editor holds now, sent as `editor-change` whenever it moves:
 * the span, the ticked meters and each one's own part. */
export interface EditorState {
  /** The draft it was opened on. */
  draft: AnnotationDraft;
  start: number;
  end: number | null;
  entity_ids: string[];
  parts?: Record<string, DraftPart>;
}

/** Create or edit one annotation. Emits `saved`, `deleted`, `cancel` and
 * `editor-change` (an {@link EditorState}). */
export class AnnotationEditor extends LitElement {
  static properties = {
    hass: { attribute: false },
    draft: { attribute: false },
    labels: { attribute: false },
    uses: { attribute: false },
    candidates: { attribute: false },
    _guessesOff: { state: true },
    _label: { state: true },
    _tags: { state: true },
    _note: { state: true },
    _start: { state: true },
    _end: { state: true },
    _entities: { state: true },
    _against: { state: true },
    _compareStart: { state: true },
    _compared: { state: true },
    _busy: { state: true },
    _error: { state: true },
    _snapped: { state: true },
    _guesses: { state: true },
    _hints: { state: true },
    _biggest: { state: true },
    _oneOff: { state: true },
    _copied: { state: true },
    _costs: { state: true },
    _total: { state: true },
    _missing: { state: true },
    _beyond: { state: true },
  };

  declare hass?: HassLike;
  declare draft: AnnotationDraft | null;
  declare labels: string[];
  /** Each label's use and meters, for the few label chips. */
  declare uses: LabelUse[];
  /** Guesses were just turned off from here. */
  declare _guessesOff: boolean;
  /** Other entities shown, offered as "changed with it" checkboxes. */
  declare candidates: string[];
  declare _label: string;
  declare _tags: string;
  declare _note: string;
  declare _start: number;
  declare _end: number | null;
  declare _entities: string[];
  /** "Compare with…" for this span: what with, and what it found. */
  declare _against: Against | "";
  /** "Custom start…": where the past span begins. */
  declare _compareStart: number | null;
  declare _compared: CompareResult | null;
  declare _busy: boolean;
  declare _error: string;
  declare _snapped: string;
  declare _guesses: Suggestion[];
  /** Asking "Delete …?" in the editor, not in a browser dialog. */
  /** Other meters on screen that changed with a dragged span. */
  declare _hints: Array<{ id: string; part: FoundPart }>;
  /** The anchor meter's own part, found with the hints. */
  private _hintAnchor: FoundPart | null = null;
  private _guessFor = "";
  private _amount: number | null = null;
  /** After a long selection was kept: the biggest change inside it. */
  declare _biggest: SpanProposal | null;
  /** "One-off (don't learn from it)". */
  declare _oneOff: boolean;
  /** After "Link to this annotation": what happened ("Link copied"). */
  declare _copied: string;
  /** Each meter's amount at the Energy dashboard's prices then. */
  declare _costs: Record<string, Cost>;
  /** Their one price, from the server (each carrier once). */
  declare _total: CostTotal | null;
  /** Why a meter that used something has no cost. */
  declare _missing: Record<string, NoCost>;
  /** Ticked meters whose own change runs past the span. */
  declare _beyond: Record<string, NonNullable<FoundPart["beyond"]>>;
  private _costKey = "";
  private _peak: number | null = null;
  private _parts: AnnotationDraft["parts"] = undefined;
  private _loadedFor: AnnotationDraft | null = null;

  constructor() {
    super();
    this.labels = [];
    this.candidates = [];
    this._label = "";
    this._tags = "";
    this._note = "";
    this._start = 0;
    this._end = null;
    this._entities = [];
    this._against = "";
    this._compareStart = null;
    this._compared = null;
    this._busy = false;
    this._error = "";
    this._snapped = "";
    this._guesses = [];
    this.uses = [];
    this._guessesOff = false;
    this._hints = [];
    this._biggest = null;
    this._oneOff = false;
    this._copied = "";
    this._costs = {};
    this._total = null;
    this._missing = {};
    this._beyond = {};
  }

  static styles = [
    buttonStyles,
    noCostStyles,
    css`
      :host {
        display: block;
        /* Laid out by its own width, not the window's: in a narrow card on
           a wide screen it stays in one column. */
        container-type: inline-size;
        box-sizing: border-box;
        max-width: 100%;
        overflow-wrap: anywhere;
        padding: 12px 16px;
        margin: 4px 16px 12px;
        /* A card on the card: the page's own background, so secondary
           text and field borders keep their contrast (on the grey
           secondary background they fell below 4.5:1). */
        background: var(--card-background-color, #fff);
        border: 1px solid var(--divider-color, #e0e0e0);
        border-left: 4px solid var(--primary-color, #03a9f4);
        border-radius: var(--ha-card-border-radius, 12px);
        box-shadow: var(--ha-card-box-shadow, 0 1px 3px rgba(0, 0, 0, 0.12));
      }
      .heading {
        margin-bottom: 8px;
      }
      .heading .kind {
        color: var(--primary-text-color);
        font-weight: 500;
      }
      .when-tools {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      input,
      textarea,
      select {
        border-color: var(--outline-color, var(--divider-color, #ccc));
      }
      .grid {
        display: grid;
        gap: 8px;
        grid-template-columns: 1fr;
      }
      input,
      textarea,
      select {
        box-sizing: border-box;
        min-width: 0;
        max-width: 100%;
      }
      .grid > label > input:not([type="checkbox"]),
      .grid > label > textarea {
        width: 100%;
      }
      @container (min-width: 640px) {
        .grid {
          grid-template-columns: 1fr 1fr;
        }
        .wide {
          grid-column: 1 / -1;
        }
      }
      label {
        display: grid;
        gap: 4px;
        font-size: 0.9em;
      }
      .chips,
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .actions {
        margin-top: 10px;
      }
      .spacer {
        flex: 1;
      }
      textarea {
        min-height: 3em;
      }
      fieldset.entities {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        border: none;
        padding: 0;
        margin: 0;
      }
      fieldset.entities legend {
        padding: 0 8px 0 0;
        float: left;
      }
      input.attach {
        width: 12em;
      }
      .compare {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
      }
      .compare-row {
        font-variant-numeric: tabular-nums;
      }
      .entity-choice {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }
      label.check {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      /* A long entity name wraps; its checkbox keeps its size. */
      label.check input {
        flex: none;
      }
      .guess {
        border-style: solid;
        border-color: var(--primary-color, #03a9f4);
      }
      .together-hint {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 8px;
        align-items: baseline;
      }
      .together-hint button {
        padding: 0 6px;
      }
      .end-row,
      .moment-kind {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .end-row input {
        flex: 1;
      }
      .label-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .label-field .question {
        font-size: 1.1em;
        font-weight: 500;
        color: var(--primary-text-color);
      }
      .label-field input {
        font-size: 1.05em;
        padding: 8px 12px;
      }
      .label-field input[aria-invalid="true"] {
        border-color: var(--error-color, #db4437);
      }
      .field-error {
        font-size: 0.9em;
      }
      .guesses {
        display: flex;
        flex-direction: column;
        gap: 4px;
        position: relative;
        padding: 8px 40px 8px 12px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, #ccc);
        border-left: 3px solid var(--primary-color, #03a9f4);
      }
      .guess-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 8px;
      }
      .guess-text {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 8px;
      }
      .guess-actions {
        display: flex;
        gap: 4px;
      }
      .guess .pct,
      .guess-text .pct {
        color: var(--secondary-text-color);
        font-size: 0.9em;
      }
      .why {
        font-size: 0.9em;
      }
      .guess-menu {
        position: absolute;
        top: 4px;
        right: 4px;
      }
      .guess-menu summary {
        list-style: none;
        cursor: pointer;
        min-width: 32px;
        min-height: 32px;
        display: grid;
        place-items: center;
        border-radius: 50%;
        font-size: 1.2em;
      }
      .guess-menu summary::-webkit-details-marker {
        display: none;
      }
      .guess-menu .menu {
        position: absolute;
        right: 0;
        z-index: 3;
        padding: 4px;
        border-radius: 8px;
        background: var(--card-background-color, #fff);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
        white-space: nowrap;
      }
      .chip[aria-pressed="true"],
      .guess[aria-pressed="true"] {
        border-style: solid;
        border-color: var(--primary-color, #03a9f4);
        background: color-mix(
          in srgb,
          var(--primary-color, #03a9f4) 15%,
          transparent
        );
      }
      .secondary {
        font-size: 0.92em;
      }
      @media (max-width: 600px) {
        .guess-menu summary {
          min-width: 44px;
          min-height: 44px;
        }
      }
    `,
  ];

  protected willUpdate(): void {
    if (!this.draft) this._loadedFor = null;
    if (this.draft && this.draft !== this._loadedFor) {
      this._loadedFor = this.draft;
      this._label = this.draft.label;
      this._tags = this.draft.tags.join(", ");
      this._note = this.draft.note;
      this._start = this.draft.start;
      this._end = this.draft.end;
      this._entities = [...this.draft.entity_ids];
      this._choiceOrder = [];
      this._amount = this.draft.amount ?? null;
      this._peak = null;
      this._parts = this.draft.parts;
      this._error = "";
      this._snapped = "";
      this._biggest = null;
      this._oneOff = this.draft.one_off ?? false;
      this._guesses = [];
      this._guessFor = "";
      this._sentState = "";
      this._hints = [];
      this._hintAnchor = null;
      this._copied = "";
      this._beyond = {};
      void this._loadHints(this.draft);
      // A new span with no amount yet (a link, a button, a typed time), or
      // on several meters (a change together): measure each meter over
      // it, so its amounts and costs show before saving, as a drag does.
      if (
        !this.draft.id &&
        this.draft.end !== null &&
        this.draft.entity_ids.length &&
        ((this.draft.amount == null && !this.draft.parts) ||
          this.draft.entity_ids.length > 1)
      )
        void this._remeasure();
    }
  }

  private _sentState = "";

  protected updated(): void {
    void this._loadGuesses();
    void this._loadCosts();
    this._sendState();
    // The span or its entities changed: compare again.
    const key = `${this._start}|${this._end}|${this._entities.join()}`;
    if (this._against && key !== this._comparedFor) {
      this._comparedFor = key;
      void this.compare(this._against, this._compareStart ?? undefined);
    }
  }

  private _comparedFor = "";

  /** Tell the timeline what the span and meters are now, so each chart's
   * highlight follows Snap, ticks and each meter's own part. */
  private _sendState(): void {
    if (!this.draft) {
      this._sentState = "";
      return;
    }
    const parts = this._parts
      ? Object.fromEntries(
          Object.entries(this._parts).filter(([id]) =>
            this._entities.includes(id)
          )
        )
      : undefined;
    const key = JSON.stringify([this._start, this._end, this._entities, parts]);
    if (key === this._sentState) return;
    this._sentState = key;
    this._emit("editor-change", {
      draft: this.draft,
      start: this._start,
      end: this._end,
      entity_ids: this._entities,
      parts,
    } satisfies EditorState);
  }

  /** On a span dragged on one meter: did other meters on screen change
   * with it? Each one's own change near the span, as a change together
   * would find it, offered as "Gas meter changed too (18 ft³, …) · Add".
   * Real changes only, whatever the starter guesses setting. */
  private async _loadHints(draft: AnnotationDraft): Promise<void> {
    if (
      !this.hass ||
      draft.id ||
      draft.end === null ||
      draft.entity_ids.length !== 1 ||
      draft.parts
    )
      return;
    const [primary] = draft.entity_ids;
    const others = this.candidates.filter((id) => id !== primary);
    if (!others.length) return;
    try {
      const found = await findParts(
        this.hass,
        [primary, ...others],
        draft.start,
        draft.end
      );
      if (this.draft !== draft) return;
      this._hintAnchor = found[primary] ?? null;
      this._hints = others
        .map((id) => ({ id, part: found[id] }))
        .filter(
          ({ part }) =>
            part?.together &&
            !!part.amount &&
            part.start_ms !== null &&
            part.end_ms !== null
        );
    } catch {
      this._hints = [];
    }
  }

  /** Tick a hinted meter, and widen the span to cover its own change
   * (and the anchor's), so its whole amount counts. */
  addHinted(id: string): void {
    const hint = this._hints.find((h) => h.id === id);
    if (!hint || this._entities.includes(id)) return;
    this._entities = [...this._entities, id];
    const spans = [hint.part, this._hintAnchor].filter(
      (p): p is FoundPart => p?.start_ms != null && p.end_ms != null
    );
    if (this._end !== null && spans.length) {
      this._start = Math.min(this._start, ...spans.map((p) => p.start_ms!));
      this._end = Math.max(this._end, ...spans.map((p) => p.end_ms!));
    }
    void this._remeasure();
  }

  /** What this span most looks like, for new annotations only. */
  private async _loadGuesses(): Promise<void> {
    if (!this.hass || !this.draft || this.draft.id || !this._entities.length)
      return;
    const key = `${this._entities.join(",")}|${this._start}|${this._end}|${this._amount}`;
    if (key === this._guessFor) return;
    this._guessFor = key;
    const draft = this.draft;
    if (
      draft.suggestions?.length &&
      this._start === draft.start &&
      this._end === draft.end &&
      [...this._entities].sort().join() === [...draft.entity_ids].sort().join()
    ) {
      // A change together found on the timeline: its guesses already come
      // from each meter's own part, not from everything over the span.
      this._guesses = draft.suggestions;
      return;
    }
    try {
      // Several entities over a span: what they look like together.
      const together = this._entities.length > 1 && this._end !== null;
      let guesses = together
        ? await suggestTogether(
            this.hass,
            this._entities,
            this._start,
            this._end as number
          )
        : [];
      if (!guesses.length)
        guesses = await suggestLabels(
          this.hass,
          this._entities[0],
          this._start,
          this._end,
          this._amount
        );
      if (key === this._guessFor) this._guesses = guesses;
    } catch {
      this._guesses = [];
    }
  }

  private _emit(name: string, detail: unknown = {}) {
    this.dispatchEvent(
      new CustomEvent(name, { detail, bubbles: true, composed: true })
    );
  }

  async save(): Promise<void> {
    if (!this.hass) return;
    if (!this._label.trim()) {
      this._error = LABEL_MISSING;
      this.renderRoot
        .querySelector<HTMLInputElement>("input[name=label]")
        ?.focus();
      return;
    }
    this._busy = true;
    try {
      const saved = await saveAnnotation(this.hass, {
        id: this.draft?.id,
        start: this._start,
        end: this._end,
        label: this._label,
        note: this._note,
        tags: parseTags(this._tags),
        entity_ids: this._entities,
        amount: this._amount,
        one_off: this._oneOff,
        // Each meter's own part, found by Snap, a tick or the change
        // together; the server finds any that are missing.
        parts: this._parts,
      });
      const undo = this._undoSave(saved);
      // A timeline says so itself, with Show as well as Undo; elsewhere it
      // is Home Assistant's toast.
      const ev = new CustomEvent("saved", {
        detail: { annotation: saved, undo },
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      if (this.dispatchEvent(ev) && undo)
        toast(this, `Saved “${saved.label}”`, { text: "Undo", action: undo });
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    } finally {
      this._busy = false;
    }
  }

  /** Undo for a save: a new annotation is deleted again, an edited one
   * goes back to what it was when the editor opened. */
  private _undoSave(saved: { id: string }): (() => void) | null {
    const hass = this.hass;
    const before = this.draft;
    if (!hass || !before) return null;
    return () =>
      void (
        before.id
          ? saveAnnotation(hass, before)
          : deleteAnnotation(hass, saved.id)
      )
        .catch(() => undefined)
        // "Entities with annotations" and Recent follow the undo.
        .then(() => loadContext(hass, true))
        .catch(() => undefined)
        .then(() => this._emit("undone", { id: saved.id }));
  }

  /** Copy a link to this annotation (`/annotations?annotation=<id>`). */
  async copyLink(): Promise<void> {
    const id = this.draft?.id;
    if (!id) return;
    const url = annotationUrl(id, window.location.origin);
    try {
      await navigator.clipboard.writeText(url);
      this._copied = "Link copied";
    } catch {
      // No clipboard (not a secure page): show it to copy by hand.
      this._copied = url;
    }
  }

  /** Delete at once, with Undo in Home Assistant's toast: Undo saves it
   * again as it was (with a new id). */
  async remove(): Promise<void> {
    const id = this.draft?.id;
    const hass = this.hass;
    const before = this.draft;
    if (!hass || !id || !before) return;
    this._busy = true;
    try {
      await deleteAnnotation(hass, id);
      this._emit("deleted", { id });
      toast(this, `Deleted “${before.label}”`, {
        text: "Undo",
        action: () =>
          void saveAnnotation(hass, { ...before, id: undefined })
            .catch(() => undefined)
            .then(() => loadContext(hass, true))
            .catch(() => undefined),
      });
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    } finally {
      this._busy = false;
    }
  }

  /** Narrow a rough selection to the change that best covers it. On
   * several meters, each one's own change near it: the span then covers
   * all of them. A long selection that no single change covers stays as it
   * is, with "Snap to the biggest change inside" offered instead. */
  async snap(): Promise<void> {
    if (!this.hass || !this._entities.length) return;
    const entityId = this._entities[0];
    const end = this._end ?? this._start + 30 * 60_000;
    const start = this._end === null ? this._start - 30 * 60_000 : this._start;
    this._biggest = null;
    try {
      const spans = await proposeSpans(this.hass, entityId, start, end);
      const [best] = spans;
      if (
        best &&
        this._end !== null &&
        keepSelection(best, this._end - this._start)
      ) {
        this._biggest =
          spans.find((s) => s.biggest_inside && s.end_ms > s.start_ms) ?? null;
        this._snapped =
          "No single change covers this selection, so it is kept as it is.";
      } else await this._snapTo(best, start, end);
    } catch (err) {
      this._snapped = (err as { message?: string })?.message ?? String(err);
    }
    // Back to the label: typing goes there, not to Home Assistant's
    // keyboard shortcuts.
    await this.updateComplete;
    this.focusLabel();
  }

  /** Snap to the biggest change inside a long selection, when asked. */
  async snapToBiggest(): Promise<void> {
    const biggest = this._biggest;
    if (!biggest) return;
    this._biggest = null;
    await this._snapTo(biggest, this._start, this._end ?? this._start);
    await this.updateComplete;
    this.focusLabel();
  }

  private async _snapTo(
    best: SpanProposal | undefined,
    start: number,
    end: number
  ): Promise<void> {
    if (!this.hass) return;
    const entityId = this._entities[0];
    if (this._entities.length > 1) {
      const found = best && best.end_ms > best.start_ms;
      await this._snapParts(
        found ? best.start_ms : start,
        found ? best.end_ms : end
      );
      return;
    }
    if (!best) {
      this._snapped = "No clear change in that span.";
      return;
    }
    const unit = entityUnit(this.hass, entityId);
    this._start = best.start_ms;
    this._end = best.end_ms > best.start_ms ? best.end_ms : null;
    const size = best.amount ?? best.change;
    if (best.amount !== undefined) this._amount = best.amount;
    this._peak = null;
    this._snapped =
      best.kind === "on_off" && best.step !== undefined
        ? `Snapped to one appliance's on and off: ${formatDraw(
            best.step,
            unit,
            this.hass.locale?.language
          )} for ${duration(best.end_ms - best.start_ms)}.`
        : size === undefined
          ? `Snapped to the ${best.kind}.`
          : `Snapped to the ${best.kind}: ${formatAmount(size, unit, this.hass.locale?.language)}.`;
    // On a power sensor the amount is the energy over the snapped span.
    if (isPowerUnit(unit) && this._end !== null) await this._remeasure();
  }

  /** Snap on several meters: each one's own change near the span (the way
   * a change together is found) sets the span, which then covers all of
   * them; each meter is measured over it. */
  private async _snapParts(start: number, end: number): Promise<void> {
    if (!this.hass) return;
    const found = await findParts(this.hass, this._entities, start, end);
    const changed = Object.values(found).filter(
      (p) => p.amount && p.start_ms !== null && p.end_ms !== null
    );
    if (!changed.length) {
      this._snapped = "No clear change in that span.";
      return;
    }
    this._start = Math.min(...changed.map((p) => p.start_ms as number));
    this._end = Math.max(...changed.map((p) => p.end_ms as number));
    this._parts = undefined;
    await this._remeasure();
    this._snapped = `Snapped to cover each meter's change: ${this._entities
      .map((id) => `${entityName(this.hass!, id)} ${this._partAmount(id)}`)
      .join(" · ")}.`;
  }

  /** Tick or untick a meter. A meter ticked on a span is measured over it
   * (and told if its own change runs past it). */
  private async _tick(id: string, on: boolean): Promise<void> {
    this._entities = on
      ? [...this._entities, id]
      : this._entities.filter((x) => x !== id);
    if (!this.hass || this._end === null || !this._entities.length) return;
    if (!on) {
      const { [id]: _gone, ...rest } = this._beyond;
      this._beyond = rest;
      return;
    }
    await this._remeasure();
  }

  /** Widen the span to cover a meter's own change ("Extend"). */
  extendTo(id: string): void {
    const beyond = this._beyond[id];
    if (!beyond || this._end === null) return;
    this._start = Math.min(this._start, beyond.start_ms);
    this._end = Math.max(this._end, beyond.end_ms);
    this._snapped = "";
    void this._remeasure();
  }

  /** The span from a chart's handles: live while dragging, and measured
   * again (each meter over it) once dropped. */
  setSpan(start: number, end: number | null, done: boolean): void {
    if (start === this._start && end === this._end && !done) return;
    this._start = Math.round(start);
    this._end = end === null ? null : Math.round(end);
    if (!done) return;
    this._amount = null;
    this._peak = null;
    this._parts = undefined;
    this._beyond = {};
    this._snapped = "";
    void this._remeasure();
  }

  /** Measure each ticked meter over the span (a meter's difference, a
   * power sensor's energy), without moving it, and note any meter whose
   * own change runs past it. */
  private async _remeasure(): Promise<void> {
    const hass = this.hass;
    if (!hass || this._end === null || !this._entities.length) return;
    const span = [this._start, this._end];
    const entities = [...this._entities];
    try {
      const found = await findParts(hass, entities, this._start, this._end);
      if (span[0] !== this._start || span[1] !== this._end) return;
      const parts = spanParts(found, this._start, this._end);
      if (!Object.keys(parts).length) return;
      if (entities.length > 1) this._parts = { ...this._parts, ...parts };
      const first = parts[entities[0]];
      if (first) {
        this._amount = first.amount;
        this._peak = first.peak ?? null;
      }
      this._beyond = Object.fromEntries(
        entities
          .filter((id) => entities.length > 1 && found[id]?.beyond)
          .map((id) => [id, found[id].beyond!])
      );
      this.requestUpdate();
    } catch {
      // Measured when saved.
    }
  }

  /** A moment becomes a range (10 minutes from it), or a range a moment. */
  private _setMoment(moment: boolean) {
    this._amount = null;
    this._peak = null;
    this._parts = undefined;
    this._beyond = {};
    if (moment) {
      this._end = null;
      return;
    }
    this._end = this._start + 10 * 60_000;
    void this._remeasure();
  }

  /** Each meter with an amount over the span, to price. */
  private _priceable() {
    if (this._end === null) return [];
    const out: {
      entity_id: string;
      amount: number;
      start_ms: number;
      end_ms: number | null;
    }[] = [];
    for (const id of this._entities) {
      const part = this._parts?.[id];
      const amount =
        part?.amount ??
        (this._entities.length === 1 ? this._amount : null) ??
        null;
      if (amount == null || amount <= 0) continue;
      // Every meter over the annotation's span.
      out.push({
        entity_id: id,
        amount,
        start_ms: this._start,
        end_ms: this._end,
      });
    }
    return out;
  }

  /** What each meter's amount cost at the Energy prices then, fetched
   * again when the amounts or span change. */
  private async _loadCosts(): Promise<void> {
    if (!this.hass || !this.draft) return;
    const items = this._priceable();
    // The label counts only where it was set to be priced from one meter.
    const label = items.length > 1 ? this._label.trim().toLowerCase() : "";
    const key = JSON.stringify([items, label]);
    if (key === this._costKey) return;
    this._costKey = key;
    if (!items.length) {
      this._costs = {};
      this._missing = {};
      this._total = null;
      return;
    }
    try {
      const found = await priceWithReasons(this.hass, items, label);
      if (key !== this._costKey) return;
      this._total = found.total;
      const out: Record<string, Cost> = {};
      const missing: Record<string, NoCost> = {};
      items.forEach((item, i) => {
        const cost = found.costs[i];
        const why = found.reasons[i];
        if (cost) out[item.entity_id] = cost;
        else if (why) missing[item.entity_id] = why;
      });
      this._costs = out;
      this._missing = missing;
    } catch {
      this._costs = {};
      this._missing = {};
      this._total = null;
    }
  }

  /** " · total $0.47" when more than one meter counts, and "priced from:
   * EV charger" when a meter that is ticked doesn't (one event, one price:
   * the label's meter, else the most specific, as the server totals it). */
  private _costTotal() {
    const hass = this.hass;
    const costs = this._entities
      .map((id) => this._costs[id])
      .filter((c): c is Cost => !!c);
    if (costs.length < 2 || !hass) return "";
    const counted = costs.filter((c) => c.counted !== false);
    const total = this._total?.total ?? carrierTotal(costs);
    if (total === null) return "";
    const money = formatCost(total, costs[0].currency, hass.locale?.language);
    const from = this._entities.filter(
      (id) => this._costs[id] && this._costs[id].counted !== false
    );
    const skipped = costs.length > counted.length;
    return html`${counted.length > 1 ? ` · total ${money}` : ""}${skipped
      ? html` ·
          <span class="priced-from"
            >${counted.length > 1 ? "" : `${money} `}priced from:
            ${from.map((id) => entityName(hass, id)).join(", ")}</span
          >`
      : ""}`;
  }

  /** "≈18 ft³" for one meter over the span, once measured. */
  private _measured(): string {
    if (!this.hass || this._end === null || this._entities.length !== 1)
      return "";
    if (this._amount === null || this._amount === undefined) return "";
    const id = this._entities[0];
    const part = {
      amount: this._amount,
      start_ms: this._start,
      end_ms: this._end,
      peak: this._peak,
    };
    const text = this._partAmount(id, part);
    return text
      ? ` · ≈${text}${costSuffix(this._costs[id], this.hass.locale?.language)}`
      : "";
  }

  private _compareAsk = 0;
  /** This span on each ticked entity beside a past one as long. */
  async compare(against: Against | "", customStart?: number): Promise<void> {
    this._against = against;
    if (against === "custom")
      this._compareStart =
        customStart ?? this._compareStart ?? this._start - 7 * 24 * 3_600_000;
    this._comparedFor = `${this._start}|${this._end}|${this._entities.join()}`;
    const ask = ++this._compareAsk;
    if (
      !against ||
      !this.hass ||
      this._end === null ||
      !this._entities.length
    ) {
      this._compared = null;
      return;
    }
    try {
      const found = await fetchCompare(this.hass, {
        entity_ids: this._entities,
        start_ms: this._start,
        end_ms: this._end,
        against,
        compare_start_ms:
          against === "custom" ? (this._compareStart ?? undefined) : undefined,
        label: this._label.trim() || undefined,
      });
      if (ask === this._compareAsk) this._compared = found;
    } catch {
      if (ask === this._compareAsk) this._compared = null;
    }
  }

  private _renderCompare() {
    const hass = this.hass;
    if (!hass || this._end === null || !this._entities.length) return nothing;
    const found = this._compared;
    const against = this._against;
    return html`<div class="wide compare">
      <select
        class="compare-with"
        aria-label="Compare this span with"
        @change=${(e: Event) =>
          void this.compare(
            (e.target as HTMLSelectElement).value as Against | ""
          )}
      >
        <option value="" ?selected=${!against}>Compare with…</option>
        ${AGAINST.map(
          (a) =>
            html`<option value=${a} ?selected=${against === a}>
              ${againstName(a, "span")}${a === "custom" ? "…" : ""}
            </option>`
        )}
      </select>
      ${against === "custom"
        ? html`<input
            type="datetime-local"
            class="compare-start"
            aria-label="Compare with the span starting"
            .value=${toLocalInput(this._compareStart ?? this._start)}
            @change=${(e: Event) => {
              const ms = fromLocalInput((e.target as HTMLInputElement).value);
              if (ms !== null) void this.compare("custom", ms);
            }}
          />`
        : nothing}
      ${against && found?.total && found.rows.some((r) => r.counted === false)
        ? html`<span class="muted compare-row compare-total"
            >Cost ${againstShort(against)}:
            ${totalDiffText(
              found.total,
              (id) => entityName(hass, id),
              hass.locale?.language
            ) || "no change to compare"}</span
          >`
        : nothing}
      ${against && found?.weather
        ? (() => {
            const lines = weatherLines(
              found.weather,
              (id) => entityName(hass, id),
              againstShort(against).replace(/^vs /, ""),
              hass.locale?.language
            );
            const text = lines?.missing
              ? [lines.missing]
              : lines?.sentences.length
                ? lines.sentences
                : (lines?.seasons ?? []);
            return text.map(
              (t) =>
                html`<span class="muted compare-row compare-weather"
                  >${t}</span
                >`
            );
          })()
        : nothing}
      ${against && found
        ? found.rows.map((row) => {
            const text = diffText(row, hass.locale?.language);
            if (!text && noReadings(row.then, row))
              return html`<span class="muted compare-row none"
                >${entityName(hass, row.entity_id)}:
                ${noReadingsText(against)}</span
              >`;
            return html`<span
              class="muted compare-row"
              title=${sidesText(row, hass.locale?.language)}
              >${entityName(hass, row.entity_id)} ${againstShort(against)}:
              ${text || "no change to compare"}</span
            >`;
          })
        : nothing}
    </div>`;
  }

  private _onContext = () => this.requestUpdate();

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener(CONTEXT_EVENT, this._onContext);
    if (this.hass) void loadContext(this.hass).catch(() => undefined);
  }

  disconnectedCallback(): void {
    window.removeEventListener(CONTEXT_EVENT, this._onContext);
    super.disconnectedCallback();
  }

  /** The order "On" was first shown in, kept while the editor is open. */
  private _choiceOrder: string[] = [];

  /** The entities listed under "On": those ticked, then favourites (offered
   * first), then the charted ones, as the editor opened. Ticking or
   * unticking one doesn't move it: the list never reorders under the
   * pointer. A new one (attached, or a chart added) joins at the end. */
  entityChoices(): string[] {
    const hass = this.hass;
    const favourites = currentContext().favourites.filter(
      (id) => hass?.states[id]
    );
    const now = new Set([...this._entities, ...favourites, ...this.candidates]);
    // One unticked stays where it was, to tick again.
    const kept = this._choiceOrder;
    this._choiceOrder = [
      ...kept,
      ...[...now].filter((id) => !kept.includes(id)),
    ];
    return this._choiceOrder;
  }

  focusLabel(): void {
    this.renderRoot
      .querySelector<HTMLInputElement>("input[name=label]")
      ?.focus({ preventScroll: true });
  }

  /** Attach an entity (any, not only those on screen). */
  attach(value: string): void {
    const id = value.trim();
    if (!id || !this.hass?.states[id] || this._entities.includes(id)) return;
    this._entities = [...this._entities, id];
  }

  /** "12 ft³" (or a power sensor's draw) for a meter's own part, "no
   * change" for one that didn't change, or "" if not measured yet. */
  private _partAmount(id: string, part = this._parts?.[id]): string {
    if (!this.hass || !part || part.amount === null) return "";
    if (part.amount === 0) return "no change";
    const unit = entityUnit(this.hass, id);
    // On a power sensor the amount is energy (W·h): kWh, with the average
    // and peak power when known.
    if (isPowerUnit(unit)) {
      const start = part.start_ms ?? this._start;
      const end = part.end_ms ?? this._end;
      const language = this.hass.locale?.language;
      if (end === null || end <= start)
        return formatEnergy(part.amount, unit, language);
      return energyReadout(part.amount, start, end, unit, part.peak, language);
    }
    return formatAmount(part.amount, unit, this.hass.locale?.language);
  }

  /** " · 12 ft³ · $0.14" for a meter with its part, or " · 12 ft³ · —"
   * with why it has no cost. */
  private _partText(id: string) {
    const text = this._partAmount(id);
    if (!text) return "";
    if (!this._entities.includes(id)) return ` · ${text}`;
    // A meter another one prices for (grid import beside the EV charger)
    // shows its amount only: the annotation has one price.
    const own = this._costs[id];
    const cost =
      own?.counted === false
        ? ""
        : costSuffix(own, this.hass?.locale?.language);
    const why = this._missing[id];
    if (cost || !why) return ` · ${text}${cost}`;
    return html` · ${text} · ${noCost(noCostText(why, timeOpts(this.hass)))}`;
  }

  /** "Gas meter continued until 8:47 (+2 ft³) · Extend" for a ticked meter
   * whose own change runs past the span. */
  private _beyondHints() {
    const hass = this.hass;
    if (!hass || this._end === null) return nothing;
    return Object.entries(this._beyond)
      .filter(([id]) => this._entities.includes(id))
      .map(([id, b]) => {
        const opts = timeOpts(hass);
        const unit = entityUnit(hass, id);
        const extra = isPowerUnit(unit)
          ? formatEnergy(b.extra, unit, hass.locale?.language)
          : formatAmount(b.extra, unit, hass.locale?.language);
        const later = b.end_ms > (this._end as number);
        const earlier = b.start_ms < this._start;
        const what =
          later && earlier
            ? `ran ${clockSpan(b.start_ms, b.end_ms, opts)}`
            : later
              ? `continued until ${clockTime(b.end_ms, opts)}`
              : `started at ${clockTime(b.start_ms, opts)}`;
        return html`<div class="wide muted together-hint beyond" role="note">
          <span>${entityName(hass, id)} ${what} (+${extra})</span>
          ·
          <button
            type="button"
            class="quiet extend"
            @click=${() => this.extendTo(id)}
          >
            Extend
          </button>
        </div>`;
      });
  }

  /** "Looks like: Shower?" from your own labels, each with how sure and
   * why, Yes (fills in the label; you still save) and No (not offered for
   * this change again), and a menu to turn guesses off. */
  /** Guesses are on but no label has the examples for one yet: said once
   * in this browser, quietly, so their absence isn't a mystery. */
  private _renderNoGuessesYet() {
    const meters = this._entities.filter(
      (id) => this.hass && isCumulative(this.hass, id)
    );
    if (!meters.length) return nothing;
    const ready = (this.uses ?? []).some(
      (u) =>
        u.count >= GUESS_EXAMPLES &&
        u.entity_ids.some((id) => meters.includes(id))
    );
    if (ready) return nothing;
    if (this._noGuessSaid === null) {
      if (seenNoGuesses()) return nothing;
      this._noGuessSaid = true;
      markNoGuesses();
    }
    return html`<div class="wide muted small no-guesses-yet" role="note">
      Guesses start after you've labeled the same thing ${GUESS_EXAMPLES} times
      on a meter.
    </div>`;
  }

  private _noGuessSaid: true | null = null;

  private _renderGuesses() {
    if (this._guessesOff)
      return html`<div class="wide muted guesses-off" role="status">
        Guesses are off. Turn them on again in Settings.
      </div>`;
    const guesses = this._guesses;
    if (!guesses.length) return this._renderNoGuessesYet();
    const together = guessReasons(guesses).filter((w) =>
      guesses.some((g) => g.missing?.length && w.startsWith(`${g.label}:`))
    );
    return html`<div class="wide guesses" role="group" aria-label="Guesses">
      <span class="muted looks">Looks like:</span>
      ${guesses.map((g) => {
        const pct = Math.round(g.confidence * 100);
        const sure = g.likelihood ?? (g.confidence >= 0.6 ? "likely" : "maybe");
        const chosen =
          this._label.trim().toLowerCase() === g.label.toLowerCase();
        return html`<div class="guess-row">
          <span class="guess-text"
            ><b>${g.label}?</b>
            <span class="pct">${sure} · ${pct}%</span>
            ${(g.reason ?? g.why)
              ? html`<span class="muted why">${g.reason ?? g.why}</span>`
              : nothing}</span
          >
          <span class="guess-actions">
            <button
              type="button"
              class="guess yes"
              aria-pressed=${chosen ? "true" : "false"}
              aria-label="Yes, ${g.label}"
              @click=${() => this._acceptGuess(g)}
            >
              Yes
            </button>
            <button
              type="button"
              class="quiet no"
              aria-label="No, not ${g.label}"
              @click=${() => void this._rejectGuess(g)}
            >
              No
            </button>
          </span>
        </div>`;
      })}
      ${together.map((why) => html`<span class="muted why">${why}</span>`)}
      ${canEdit(this.hass)
        ? html`<details class="guess-menu">
            <summary aria-label="Guess options" title="Guess options">
              ⋮
            </summary>
            <div class="menu" role="menu">
              <button
                type="button"
                role="menuitem"
                class="quiet"
                @click=${() => void this._turnOffGuesses()}
              >
                Turn off guesses
              </button>
            </div>
          </details>`
        : nothing}
    </div>`;
  }

  private _acceptGuess(g: Suggestion) {
    this._label = g.label;
    if (this._error === LABEL_MISSING) this._error = "";
    const input =
      this.renderRoot.querySelector<HTMLInputElement>("input[name=label]");
    input?.focus();
  }

  private async _rejectGuess(g: Suggestion) {
    this._guesses = this._guesses.filter((x) => x !== g);
    if (this._label === g.label) this._label = "";
    if (!this.hass || !this._entities.length) return;
    await rejectGuess(this.hass, this._entities, this._start, g.label).catch(
      () => undefined
    );
    this._emit("guess-rejected", {
      entity_ids: this._entities,
      start: this._start,
      label: g.label,
    });
  }

  private async _turnOffGuesses() {
    if (!this.hass) return;
    try {
      await setOptions(this.hass, { guesses: false });
      this._guesses = [];
      this._guessesOff = true;
      this._emit("guesses-off");
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    }
  }

  /** At most 6 short labels you use on these meters (or on meters of the
   * same type), the most used first. */
  private _chips(): string[] {
    const hass = this.hass;
    if (hass && this.uses?.length)
      return labelChips(this.uses, this._entities, (id) => meterKind(hass, id));
    return this.labels.filter((l) => l.length <= 30).slice(0, 6);
  }

  private _renderChips() {
    const chips = this._chips().filter(
      (l) =>
        !this._guesses.some((g) => g.label.toLowerCase() === l.toLowerCase())
    );
    if (!chips.length) return nothing;
    return html`<div
      class="chips wide label-chips"
      role="group"
      aria-label="Your labels"
    >
      ${chips.map(
        (label) =>
          html`<button
            type="button"
            class="chip"
            aria-pressed=${this._label.trim().toLowerCase() ===
            label.toLowerCase()
              ? "true"
              : "false"}
            @click=${() => {
              this._label = label;
              if (this._error === LABEL_MISSING) this._error = "";
            }}
          >
            ${label}
          </button>`
      )}
    </div>`;
  }

  render() {
    const hass = this.hass;
    if (!hass || !this.draft) return nothing;

    const editing = Boolean(this.draft.id);

    return html`<form
      @submit=${(ev: Event) => {
        ev.preventDefault();
        void this.save();
      }}
      @keydown=${(ev: KeyboardEvent) => {
        if (ev.key === "Escape") {
          ev.stopPropagation();
          this._emit("cancel");
        }
      }}
    >
      <div class="muted heading" role="heading" aria-level="3">
        <span class="kind"
          >${editing ? "Edit" : "New"}
          ${this._entities.length ? "annotation" : "general annotation"}</span
        >
        ·
        ${this._end === null ? "Moment · " : ""}${dateText(
          this._start,
          timeOpts(hass)
        )},
        ${clockSpan(
          this._start,
          this._end,
          timeOpts(hass)
        )}${this._measured()}${this._costTotal()}
      </div>
      <div class="grid">
        <div class="wide label-field">
          <label for="label" class="question">What happened?</label>
          <input
            id="label"
            name="label"
            aria-label="What happened?"
            autofocus
            maxlength="64"
            placeholder="e.g. Shower"
            aria-invalid=${this._error === LABEL_MISSING ? "true" : "false"}
            aria-describedby=${this._error === LABEL_MISSING
              ? "label-error"
              : nothing}
            .value=${this._label}
            @input=${(e: Event) => {
              this._label = (e.target as HTMLInputElement).value;
              if (this._error === LABEL_MISSING) this._error = "";
            }}
          />
          ${this._error === LABEL_MISSING
            ? html`<div id="label-error" class="error field-error" role="alert">
                ${LABEL_MISSING}
              </div>`
            : nothing}
        </div>
        ${this._renderGuesses()} ${this._renderChips()}
        <fieldset class="wide entities">
          <legend class="muted">On</legend>
          ${repeat(
            this.entityChoices(),
            (id) => id,
            (id) =>
              html`<span class="entity-choice"
                ><annotations-star
                  .hass=${hass}
                  entity-id=${id}
                ></annotations-star
                ><label class="check">
                  <input
                    type="checkbox"
                    .checked=${live(this._entities.includes(id))}
                    @change=${(e: Event) =>
                      void this._tick(
                        id,
                        (e.target as HTMLInputElement).checked
                      )}
                  />
                  ${entityName(hass, id)}${this._partText(id)} </label
                >${this.candidates.includes(id)
                  ? nothing
                  : html`<button
                      type="button"
                      class="quiet show-entity"
                      title="Add a chart for ${entityName(hass, id)}"
                      @click=${() =>
                        this._emit("show-entity", { entityId: id })}
                    >
                      Chart
                    </button>`}</span
              >`
          )}
          <input
            class="attach"
            list="annotation-editor-entities"
            placeholder="+ another entity"
            aria-label="Attach an entity"
            @keydown=${(e: KeyboardEvent) => {
              // Enter attaches the entity; it must not save the annotation.
              if (e.key !== "Enter") return;
              e.preventDefault();
              const input = e.target as HTMLInputElement;
              this.attach(input.value);
              input.value = "";
            }}
            @change=${(e: Event) => {
              const input = e.target as HTMLInputElement;
              this.attach(input.value);
              input.value = "";
            }}
          />
          <datalist id="annotation-editor-entities">
            ${rankEntities(
              hass,
              Object.keys(hass.states).filter(
                (id) => !this._entities.includes(id)
              ),
              rankContext()
            ).flatMap((g) =>
              g.ids.map(
                (id) =>
                  html`<option value=${id}>
                    ${GROUP_SHORT[g.group]
                      ? `${GROUP_SHORT[g.group]} · `
                      : ""}${entityName(hass, id)}
                  </option>`
              )
            )}
          </datalist>
          ${this._entities.length
            ? nothing
            : html`<span class="muted general-hint"
                >General: on no entity, shown across every chart.</span
              >`}
        </fieldset>
        ${this._hints
          .filter((h) => !this._entities.includes(h.id))
          .map(
            (h) =>
              html`<div class="wide muted together-hint" role="note">
                <span
                  >${entityName(hass, h.id)} changed too
                  (${this._partAmount(h.id, h.part)},
                  ${clockSpan(
                    h.part.start_ms as number,
                    h.part.end_ms,
                    timeOpts(hass)
                  )})</span
                >
                ·
                <button
                  type="button"
                  class="quiet add-hinted"
                  @click=${() => this.addHinted(h.id)}
                >
                  Add
                </button>
              </div>`
          )}
        ${this._beyondHints()}
        <label
          >${this._end === null ? "At" : "Start"}
          <input
            name="start"
            type="datetime-local"
            aria-label=${this._end === null ? "At" : "Start"}
            .value=${toLocalInput(this._start)}
            @change=${(e: Event) => {
              const ms = fromLocalInput((e.target as HTMLInputElement).value);
              // A new span: measured again when saved.
              if (ms !== null && ms !== this._start) {
                this._start = ms;
                this._amount = null;
                this._peak = null;
                this._parts = undefined;
              }
            }}
          />
        </label>
        ${this._end === null
          ? html`<div class="moment-kind">
              <span class="muted">A moment: one time, no length.</span>
              <button
                type="button"
                class="make-range"
                @click=${() => this._setMoment(false)}
              >
                Make it a range
              </button>
            </div>`
          : html`<label
              >End
              <span class="end-row">
                <input
                  name="end"
                  type="datetime-local"
                  aria-label="End"
                  .value=${toLocalInput(this._end)}
                  @change=${(e: Event) => {
                    const end = fromLocalInput(
                      (e.target as HTMLInputElement).value
                    );
                    if (end === null) return;
                    if (end !== this._end) {
                      this._amount = null;
                      this._peak = null;
                      this._parts = undefined;
                    }
                    this._end = end;
                  }}
                />
                <button
                  type="button"
                  class="quiet make-moment"
                  title="Keep only the start: a moment"
                  @click=${() => this._setMoment(true)}
                >
                  Make it a moment
                </button>
              </span>
            </label>`}
        <div class="wide when-tools">
          ${this._entities.length
            ? html`<button
                type="button"
                class="snap"
                title="Fit the start and end to the change the meters made"
                @click=${() => this.snap()}
                ?disabled=${this._busy}
              >
                Snap to change
              </button>`
            : nothing}
          <button
            type="button"
            class="quiet zoom-to"
            title="Show this on the charts with a little either side"
            @click=${() =>
              this._emit("zoom-to", { start: this._start, end: this._end })}
          >
            Zoom to it
          </button>
          ${this._snapped
            ? html`<span class="muted snapped">
                ${this._snapped}
                ${this._biggest
                  ? html`<button
                      type="button"
                      class="quiet snap-biggest"
                      @click=${() => this.snapToBiggest()}
                    >
                      Snap to the biggest change inside
                    </button>`
                  : nothing}
              </span>`
            : nothing}
        </div>
        ${this._renderCompare()}
        <label class="wide"
          >Note
          <textarea
            name="note"
            aria-label="Note"
            .value=${this._note}
            @input=${(e: Event) =>
              (this._note = (e.target as HTMLTextAreaElement).value)}
          ></textarea>
        </label>
        <label class="secondary"
          >Tags
          <input
            name="tags"
            aria-label="Tags"
            placeholder="comma, separated"
            .value=${this._tags}
            @input=${(e: Event) =>
              (this._tags = (e.target as HTMLInputElement).value)}
          />
        </label>
        ${this._entities.length
          ? html`<label
              class="check wide one-off secondary"
              title="Saved and shown, but kept out of the Library and its guesses, and never offered for merging: the plumber's visit, say"
            >
              <input
                type="checkbox"
                .checked=${this._oneOff}
                @change=${(e: Event) =>
                  (this._oneOff = (e.target as HTMLInputElement).checked)}
              />
              One-off (don't learn from it)
            </label>`
          : nothing}
      </div>
      ${this._error && this._error !== LABEL_MISSING
        ? html`<div class="error" role="alert">${this._error}</div>`
        : nothing}
      <div class="actions">
        <button class="primary" type="submit" ?disabled=${this._busy}>
          Save
        </button>
        <button
          type="button"
          class="quiet"
          @click=${() => this._emit("cancel")}
        >
          Cancel
        </button>
        ${editing
          ? html`<button
              type="button"
              class="quiet copy-link"
              title="Copy a link that opens the panel on this annotation"
              @click=${() => this.copyLink()}
            >
              Link to this annotation
            </button>`
          : nothing}
        ${this._copied
          ? html`<span class="muted copied" role="status"
              >${this._copied}</span
            >`
          : nothing}
        <span class="spacer"></span>
        ${editing
          ? html`<button
              type="button"
              class="quiet error delete"
              title="Delete this annotation (Undo is offered)"
              @click=${() => this.remove()}
              ?disabled=${this._busy}
            >
              Delete
            </button>`
          : nothing}
      </div>
    </form>`;
  }
}

/** A selection this long is longer than one change. */
const LONG_SELECTION_MS = 90 * 60_000;

/** Keep a long selection when the best change covers under half of it:
 * it is longer than any single change. Exported for tests. */
export function keepSelection(best: SpanProposal, length: number): boolean {
  return length > LONG_SELECTION_MS && (best.cover ?? 1) < 0.5;
}

/** Each meter measured over the span, from annotations/parts: its amount
 * on an annotation of that span (0 for one that didn't move). */
function spanParts(
  found: Record<string, FoundPart>,
  start: number,
  end: number
): Record<string, DraftPart> {
  return Object.fromEntries(
    Object.entries(found).map(([id, p]) => [
      id,
      {
        amount: p.span ? (p.span.amount ?? null) : p.amount,
        start_ms: start,
        end_ms: end,
        ...((p.span?.peak ?? p.peak) != null
          ? { peak: p.span?.peak ?? p.peak }
          : {}),
      },
    ])
  );
}

/** What carrier a cost is for: "electricity" from
 * "electricity:sensor.grid", else the cost's own source. */
function carrierOf(cost: Cost, index: number): string {
  if (!cost.source) return `#${index}`;
  return cost.source.startsWith("cost:")
    ? cost.source
    : cost.source.split(":")[0];
}

/** A total over meters' costs counting each energy carrier once: the most
 * specific meter's (a device before the whole house), else a cost meter's,
 * else the Energy source meter's, else one at its own source's price, else
 * the largest; where the server marked which ones count, those. null
 * across currencies. Exported for tests. */
export function carrierTotal(costs: Cost[]): number | null {
  if (!costs.length) return null;
  const currency = costs[0].currency;
  if (costs.some((c) => c.currency !== currency)) return null;
  if (costs.some((c) => c.counted !== undefined))
    return costs
      .filter((c) => c.counted !== false)
      .reduce((a, c) => a + c.cost, 0);
  const metered = new Set(
    costs.filter((c) => c.via !== "cost_meter").map(carrierOf)
  );
  // As the server ranks them (specific.rank): the most specific meter,
  // then in the whole house a cost meter's, the source meter's, one at its
  // own price, the largest.
  const rank = (c: Cost) => [
    c.specific?.depth ?? 0,
    c.specific?.level === "device" ? 1 : 0,
    c.via === "cost_meter" ? 1 : 0,
    c.source_meter ? 1 : 0,
    c.grid_price ? 0 : 1,
    c.cost,
  ];
  const better = (a: Cost, b: Cost) => {
    const [x, y] = [rank(a), rank(b)];
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i];
    return false;
  };
  const byCarrier = new Map<string, Cost>();
  costs.forEach((c, i) => {
    let key = carrierOf(c, i);
    // An unpaired cost meter beside one metered carrier is its cost.
    if (key.startsWith("cost:") && metered.size === 1) [key] = [...metered];
    const best = byCarrier.get(key);
    if (!best || better(c, best)) byCarrier.set(key, c);
  });
  return [...byCarrier.values()].reduce((a, c) => a + c.cost, 0);
}

/** A label needs this many examples on a meter to be guessed (the
 * backend's OWN_MIN_EXAMPLES). */
const GUESS_EXAMPLES = 3;
const NO_GUESSES_KEY = "annotations.editor.no-guesses-said";

function seenNoGuesses(): boolean {
  try {
    return window.localStorage.getItem(NO_GUESSES_KEY) === "1";
  } catch {
    return false;
  }
}

function markNoGuesses() {
  try {
    window.localStorage.setItem(NO_GUESSES_KEY, "1");
  } catch {
    // Said again next time.
  }
}

if (!customElements.get("annotation-editor")) {
  customElements.define("annotation-editor", AnnotationEditor);
}
