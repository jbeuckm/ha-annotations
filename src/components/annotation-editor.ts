import { LitElement, css, html, nothing } from "lit";
import {
  deleteAnnotation,
  findParts,
  priceItems,
  proposeSpans,
  saveAnnotation,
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
} from "../lib/format";
import { clockSpan, dateText, duration, timeOpts } from "../lib/axis";
import { annotationUrl } from "../lib/deeplink";
import type {
  AnnotationDraft,
  Cost,
  DraftPart,
  FoundPart,
  HassLike,
  SpanProposal,
  Suggestion,
} from "../lib/types";
import { buttonStyles } from "./shared-styles";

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
    candidates: { attribute: false },
    _label: { state: true },
    _tags: { state: true },
    _note: { state: true },
    _start: { state: true },
    _end: { state: true },
    _entities: { state: true },
    _busy: { state: true },
    _error: { state: true },
    _snapped: { state: true },
    _guesses: { state: true },
    _confirming: { state: true },
    _hints: { state: true },
    _biggest: { state: true },
    _oneOff: { state: true },
    _copied: { state: true },
    _costs: { state: true },
  };

  declare hass?: HassLike;
  declare draft: AnnotationDraft | null;
  declare labels: string[];
  /** Other entities shown, offered as "changed with it" checkboxes. */
  declare candidates: string[];
  declare _label: string;
  declare _tags: string;
  declare _note: string;
  declare _start: number;
  declare _end: number | null;
  declare _entities: string[];
  declare _busy: boolean;
  declare _error: string;
  declare _snapped: string;
  declare _guesses: Suggestion[];
  /** Asking "Delete …?" in the editor, not in a browser dialog. */
  declare _confirming: boolean;
  /** Other meters on screen that changed with a dragged span. */
  declare _hints: Array<{ id: string; part: FoundPart }>;
  /** The anchor meter's own part, found with the hints. */
  private _hintAnchor: FoundPart | null = null;
  private _guessFor = "";
  private _amount: number | null = null;
  /** After a long selection was kept: the biggest change inside it. */
  declare _biggest: SpanProposal | null;
  /** "Don't learn from this": a one-off. */
  declare _oneOff: boolean;
  /** After "Link to this annotation": what happened ("Link copied"). */
  declare _copied: string;
  /** Each meter's amount at the Energy dashboard's prices then. */
  declare _costs: Record<string, Cost>;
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
    this._busy = false;
    this._error = "";
    this._snapped = "";
    this._guesses = [];
    this._confirming = false;
    this._hints = [];
    this._biggest = null;
    this._oneOff = false;
    this._copied = "";
    this._costs = {};
  }

  static styles = [
    buttonStyles,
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
        border-top: 1px solid var(--divider-color, #e0e0e0);
        background: var(--secondary-background-color, #f7f7f7);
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
      label.check {
        display: inline-flex;
        gap: 4px;
        align-items: center;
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
      .guess .pct {
        opacity: 0.7;
        font-size: 0.85em;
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
      this._amount = this.draft.amount ?? null;
      this._peak = null;
      this._parts = this.draft.parts;
      this._error = "";
      this._snapped = "";
      this._biggest = null;
      this._oneOff = this.draft.one_off ?? false;
      this._guesses = [];
      this._guessFor = "";
      this._confirming = false;
      this._sentState = "";
      this._hints = [];
      this._hintAnchor = null;
      this._copied = "";
      void this._loadHints(this.draft);
      // A new span with no amount yet (a link, a button, a typed time):
      // measure it, so it shows "≈18 ft³" as a drag does.
      if (
        !this.draft.id &&
        this.draft.end !== null &&
        this.draft.amount == null &&
        !this.draft.parts &&
        this.draft.entity_ids.length
      )
        void this._remeasure();
    }
  }

  private _sentState = "";

  protected updated(): void {
    void this._loadGuesses();
    void this._loadCosts();
    this._sendState();
  }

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

  /** Tick a hinted meter and fill in its own part (and the anchor's). */
  addHinted(id: string): void {
    const hint = this._hints.find((h) => h.id === id);
    if (!hint || this._entities.includes(id)) return;
    const parts = { ...(this._parts ?? {}) };
    const [primary] = this._entities;
    if (primary && !parts[primary] && this._hintAnchor?.start_ms != null)
      parts[primary] = partsOf({ [primary]: this._hintAnchor })[primary];
    parts[id] = partsOf({ [id]: hint.part })[id];
    this._parts = parts;
    this._entities = [...this._entities, id];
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
      this._error = "Add a label first.";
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
      this._emit("saved", { annotation: saved });
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    } finally {
      this._busy = false;
    }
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

  /** Delete, after "Delete …?" is confirmed in the editor itself. */
  async remove(): Promise<void> {
    const id = this.draft?.id;
    if (!this.hass || !id) return;
    if (!this._confirming) {
      this._confirming = true;
      await this.updateComplete;
      this.renderRoot
        .querySelector<HTMLButtonElement>("button.confirm-delete")
        ?.focus();
      return;
    }
    this._confirming = false;
    this._busy = true;
    try {
      await deleteAnnotation(this.hass, id);
      this._emit("deleted", { id });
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
            unit
          )} for ${duration(best.end_ms - best.start_ms)}.`
        : size === undefined
          ? `Snapped to the ${best.kind}.`
          : `Snapped to the ${best.kind}: ${formatAmount(size, unit)}.`;
    // On a power sensor the amount is the energy over the snapped span.
    if (isPowerUnit(unit) && this._end !== null) await this._remeasure();
  }

  /** Snap on several meters: each one's own change near the span (the way
   * a change together is found), and the span over all of them. */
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
    this._parts = partsOf(found);
    this._start = Math.min(...changed.map((p) => p.start_ms as number));
    this._end = Math.max(...changed.map((p) => p.end_ms as number));
    this._amount = found[this._entities[0]]?.amount ?? null;
    this._snapped = `Snapped to each meter's own change: ${this._entities
      .map((id) => `${entityName(this.hass!, id)} ${this._partAmount(id)}`)
      .join(" · ")}.`;
  }

  /** Tick or untick a meter. A meter ticked on a span gets its own change
   * near it measured, as Snap would. */
  private async _tick(id: string, on: boolean): Promise<void> {
    this._entities = on
      ? [...this._entities, id]
      : this._entities.filter((x) => x !== id);
    if (!on || !this.hass || this._end === null || this._entities.length < 2)
      return;
    const missing = this._entities.filter((e) => !this._parts?.[e]);
    if (!missing.length) return;
    const span = [this._start, this._end];
    try {
      const found = await findParts(
        this.hass,
        this._entities,
        this._start,
        this._end
      );
      // Only if nothing moved meanwhile.
      if (span[0] !== this._start || span[1] !== this._end) return;
      const fresh = partsOf(found);
      const parts = { ...(this._parts ?? {}) };
      for (const e of missing) if (fresh[e]) parts[e] = fresh[e];
      this._parts = parts;
      this.requestUpdate();
    } catch {
      // Measured when saved.
    }
  }

  /** The span from a chart's handles: live while dragging, and measured
   * again (each meter over its own change near it) once dropped. */
  setSpan(start: number, end: number | null, done: boolean): void {
    if (start === this._start && end === this._end && !done) return;
    this._start = Math.round(start);
    this._end = end === null ? null : Math.round(end);
    if (!done) return;
    this._amount = null;
    this._peak = null;
    this._parts = undefined;
    this._snapped = "";
    void this._remeasure();
  }

  /** Measure each ticked meter over its own change near the span, as Snap
   * and a tick do, without moving the span. */
  private async _remeasure(): Promise<void> {
    const hass = this.hass;
    if (!hass || this._end === null || !this._entities.length) return;
    const span = [this._start, this._end];
    try {
      const found = await findParts(
        hass,
        this._entities,
        this._start,
        this._end
      );
      if (span[0] !== this._start || span[1] !== this._end) return;
      if (this._entities.length > 1) this._parts = partsOf(found);
      this._amount = found[this._entities[0]]?.amount ?? null;
      this._peak = found[this._entities[0]]?.peak ?? null;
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
      out.push({
        entity_id: id,
        amount,
        start_ms: part?.start_ms ?? this._start,
        end_ms: part?.end_ms ?? this._end,
      });
    }
    return out;
  }

  /** What each meter's amount cost at the Energy prices then, fetched
   * again when the amounts or span change. */
  private async _loadCosts(): Promise<void> {
    if (!this.hass || !this.draft) return;
    const items = this._priceable();
    const key = JSON.stringify(items);
    if (key === this._costKey) return;
    this._costKey = key;
    if (!items.length) {
      this._costs = {};
      return;
    }
    try {
      const found = await priceItems(this.hass, items);
      if (key !== this._costKey) return;
      const out: Record<string, Cost> = {};
      items.forEach((item, i) => {
        const cost = found[i];
        if (cost) out[item.entity_id] = cost;
      });
      this._costs = out;
    } catch {
      this._costs = {};
    }
  }

  /** " · total $0.47" when more than one meter is priced: one cost per
   * Energy source, a cost meter's when there is one, as the server
   * totals it. */
  private _costTotal(): string {
    const costs = this._entities
      .map((id) => this._costs[id])
      .filter((c): c is Cost => !!c);
    if (costs.length < 2) return "";
    const currency = costs[0].currency;
    if (costs.some((c) => c.currency !== currency)) return "";
    const bySource = new Map<string, Cost>();
    costs.forEach((c, i) => {
      const key = c.source ?? `#${i}`;
      const best = bySource.get(key);
      const rank = (x: Cost) => [x.via === "cost_meter" ? 1 : 0, x.cost];
      if (
        !best ||
        rank(c)[0] > rank(best)[0] ||
        (rank(c)[0] === rank(best)[0] && c.cost > best.cost)
      )
        bySource.set(key, c);
    });
    const total = [...bySource.values()].reduce((a, c) => a + c.cost, 0);
    return ` · total ${formatCost(total, currency, this.hass?.locale?.language)}`;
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
    if (part.amount === 0 && part.start_ms === null) return "no change";
    const unit = entityUnit(this.hass, id);
    // On a power sensor the amount is energy (W·h): kWh, with the average
    // and peak power when known.
    if (isPowerUnit(unit)) {
      const start = part.start_ms ?? this._start;
      const end = part.end_ms ?? this._end;
      if (end === null || end <= start) return formatEnergy(part.amount, unit);
      return energyReadout(part.amount, start, end, unit, part.peak);
    }
    return formatAmount(part.amount, unit);
  }

  /** " · 12 ft³ · $0.14" for a meter with its own part. */
  private _partText(id: string): string {
    const text = this._partAmount(id);
    if (!text) return "";
    const cost = this._entities.includes(id)
      ? costSuffix(this._costs[id], this.hass?.locale?.language)
      : "";
    return ` · ${text}${cost}`;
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
      <div class="muted heading">
        ${editing ? "Edit" : "New"}
        ${this._entities.length ? "annotation" : "general annotation"} ·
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
        <label class="wide"
          >What happened?
          <input
            name="label"
            autofocus
            maxlength="64"
            .value=${this._label}
            @input=${(e: Event) =>
              (this._label = (e.target as HTMLInputElement).value)}
          />
        </label>
        ${this._guesses.length
          ? html`<div class="chips wide guesses">
              <span class="muted">Looks like:</span>
              ${this._guesses.map(
                (g) =>
                  html`<button
                    type="button"
                    class="chip guess"
                    title=${g.why ?? ""}
                    @click=${() => (this._label = g.label)}
                  >
                    ${g.source === "typical" ? "maybe " : ""}${g.label}
                    <span class="pct">${Math.round(g.confidence * 100)}%</span>
                  </button>`
              )}
              ${guessReasons(this._guesses).map(
                (why) => html`<span class="muted why">${why}</span>`
              )}
            </div>`
          : nothing}
        ${this.labels.length
          ? html`<div class="chips wide">
              <span class="muted">Label as:</span>
              ${this.labels
                .slice(0, 10)
                .map(
                  (label) =>
                    html`<button
                      type="button"
                      class="chip"
                      @click=${() => (this._label = label)}
                    >
                      ${label}
                    </button>`
                )}
            </div>`
          : nothing}
        <label
          >${this._end === null ? "At" : "Start"}
          <input
            name="start"
            type="datetime-local"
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
        <label
          >Tags
          <input
            name="tags"
            placeholder="comma, separated"
            .value=${this._tags}
            @input=${(e: Event) =>
              (this._tags = (e.target as HTMLInputElement).value)}
          />
        </label>
        <fieldset class="wide entities">
          <legend class="muted">On</legend>
          ${[
            ...this._entities,
            ...this.candidates.filter((id) => !this._entities.includes(id)),
          ].map(
            (id) =>
              html`<label class="check">
                  <input
                    type="checkbox"
                    .checked=${this._entities.includes(id)}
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
                    </button>`}`
          )}
          <input
            class="attach"
            list="annotation-editor-entities"
            placeholder="+ entity"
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
            ${Object.keys(hass.states)
              .filter((id) => !this._entities.includes(id))
              .sort()
              .map(
                (id) =>
                  html`<option value=${id}>${entityName(hass, id)}</option>`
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
        ${this._entities.length
          ? html`<label
              class="check wide one-off"
              title="Kept out of the Library and its guesses, and never offered for merging"
            >
              <input
                type="checkbox"
                .checked=${this._oneOff}
                @change=${(e: Event) =>
                  (this._oneOff = (e.target as HTMLInputElement).checked)}
              />
              Don't learn from this (a one-off, like the plumber's visit)
            </label>`
          : nothing}
        <label class="wide"
          >Note
          <textarea
            name="note"
            .value=${this._note}
            @input=${(e: Event) =>
              (this._note = (e.target as HTMLTextAreaElement).value)}
          ></textarea>
        </label>
      </div>
      ${this._error
        ? html`<div class="error" role="alert">${this._error}</div>`
        : nothing}
      ${this._snapped
        ? html`<div class="muted snapped">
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
          </div>`
        : nothing}
      <div class="actions">
        <button class="primary" type="submit" ?disabled=${this._busy}>
          Save
        </button>
        ${this._entities.length
          ? html`<button
              type="button"
              @click=${() => this.snap()}
              ?disabled=${this._busy}
            >
              Snap to change
            </button>`
          : nothing}
        <button
          type="button"
          class="zoom-to"
          title="Show this span with a little either side"
          @click=${() =>
            this._emit("zoom-to", { start: this._start, end: this._end })}
        >
          Zoom to selection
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
        ${editing && this._confirming
          ? html`<span class="confirm" role="alert"
              >Delete “${this.draft.label}”? This can't be undone.
              <button
                type="button"
                class="error confirm-delete"
                @click=${() => this.remove()}
                ?disabled=${this._busy}
              >
                Delete
              </button>
              <button
                type="button"
                class="quiet keep"
                @click=${() => (this._confirming = false)}
              >
                Keep
              </button></span
            >`
          : editing
            ? html`<button
                type="button"
                class="quiet error delete"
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

/** The parts to keep from annotations/parts: amount and span. */
function partsOf(found: Record<string, FoundPart>): Record<string, DraftPart> {
  return Object.fromEntries(
    Object.entries(found).map(([id, p]) => [
      id,
      {
        amount: p.amount,
        start_ms: p.start_ms,
        end_ms: p.end_ms,
        ...(p.peak != null ? { peak: p.peak } : {}),
      },
    ])
  );
}

if (!customElements.get("annotation-editor")) {
  customElements.define("annotation-editor", AnnotationEditor);
}
