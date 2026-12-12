import { LitElement, css, html, nothing } from "lit";
import {
  deleteAnnotation,
  proposeSpans,
  saveAnnotation,
  suggestLabels,
  suggestTogether,
} from "../lib/api";
import {
  entityName,
  formatAmount,
  formatDraw,
  entityUnit,
  fromLocalInput,
  parseTags,
  toLocalInput,
  guessReasons,
} from "../lib/format";
import { clockSpan, dateText, timeOpts } from "../lib/axis";
import type { AnnotationDraft, HassLike, Suggestion } from "../lib/types";
import { buttonStyles } from "./shared-styles";

/** Create or edit one annotation. Emits `saved`, `deleted` and `cancel`. */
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
  private _guessFor = "";
  private _amount: number | null = null;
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
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
        padding: 12px 16px;
        border-top: 1px solid var(--divider-color, #e0e0e0);
        background: var(--secondary-background-color, #f7f7f7);
      }
      .grid {
        display: grid;
        gap: 8px;
        grid-template-columns: 1fr;
      }
      @media (min-width: 640px) {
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
      this._parts = this.draft.parts;
      this._error = "";
      this._snapped = "";
      this._guesses = [];
      this._guessFor = "";
      this._confirming = false;
    }
  }

  protected updated(): void {
    void this._loadGuesses();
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
        parts:
          this._start === this.draft?.start && this._end === this.draft?.end
            ? this._parts
            : undefined,
      });
      this._emit("saved", { annotation: saved });
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    } finally {
      this._busy = false;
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

  /** Narrow a rough selection to the change inside it. */
  async snap(): Promise<void> {
    if (!this.hass || !this._entities.length) return;
    const entityId = this._entities[0];
    const end = this._end ?? this._start + 30 * 60_000;
    const start = this._end === null ? this._start - 30 * 60_000 : this._start;
    try {
      const [best] = await proposeSpans(this.hass, entityId, start, end);
      if (!best) {
        this._snapped = "No clear change in that span.";
        return;
      }
      this._start = best.start_ms;
      this._end = best.end_ms > best.start_ms ? best.end_ms : null;
      const size = best.amount ?? best.change;
      if (best.amount !== undefined) this._amount = best.amount;
      this._snapped =
        best.kind === "on_off" && best.step !== undefined
          ? `Snapped to one appliance's on and off: ${formatDraw(
              best.step,
              entityUnit(this.hass, entityId)
            )} for ${Math.round((best.end_ms - best.start_ms) / 60_000)} min.`
          : size === undefined
            ? `Snapped to the ${best.kind}.`
            : `Snapped to the ${best.kind}: ${formatAmount(
                size,
                entityUnit(this.hass, entityId)
              )}.`;
    } catch (err) {
      this._snapped = (err as { message?: string })?.message ?? String(err);
    }
    // Back to the label: typing goes there, not to Home Assistant's
    // keyboard shortcuts.
    await this.updateComplete;
    this.focusLabel();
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

  /** " · 12 ft³" for an entity measured as part of a change together. */
  private _partText(id: string): string {
    const part = this._parts?.[id];
    if (!this.hass || !part || part.amount === null) return "";
    const unit = entityUnit(this.hass, id);
    // On a power sensor the amount is energy (W·h): show the draw instead.
    if (/^k?W$/.test(unit) && part.end_ms > part.start_ms) {
      const hours = (part.end_ms - part.start_ms) / 3_600_000;
      return ` · ${formatDraw(part.amount / hours, unit)}`;
    }
    return ` · ${formatAmount(part.amount, unit)}`;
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
      <div class="muted">
        ${editing ? "Edit" : "New"}
        ${this._entities.length ? "annotation" : "general annotation"} ·
        ${dateText(this._start, timeOpts(hass))},
        ${clockSpan(this._start, this._end, timeOpts(hass))}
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
          >Start
          <input
            type="datetime-local"
            .value=${toLocalInput(this._start)}
            @change=${(e: Event) => {
              const ms = fromLocalInput((e.target as HTMLInputElement).value);
              // A new span: measured again when saved.
              if (ms !== null && ms !== this._start) {
                this._start = ms;
                this._amount = null;
              }
            }}
          />
        </label>
        <label
          >End (empty for a moment)
          <input
            type="datetime-local"
            .value=${this._end === null ? "" : toLocalInput(this._end)}
            @change=${(e: Event) => {
              const end = fromLocalInput((e.target as HTMLInputElement).value);
              if (end !== this._end) this._amount = null;
              this._end = end;
            }}
          />
        </label>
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
                  @change=${(e: Event) => {
                    const on = (e.target as HTMLInputElement).checked;
                    this._entities = on
                      ? [...this._entities, id]
                      : this._entities.filter((x) => x !== id);
                  }}
                />
                ${entityName(hass, id)}${this._partText(id)}
              </label>`
          )}
          <input
            class="attach"
            list="annotation-editor-entities"
            placeholder="+ entity"
            aria-label="Attach an entity"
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
        ? html`<div class="muted">${this._snapped}</div>`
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
          class="quiet"
          @click=${() => this._emit("cancel")}
        >
          Cancel
        </button>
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

if (!customElements.get("annotation-editor")) {
  customElements.define("annotation-editor", AnnotationEditor);
}
