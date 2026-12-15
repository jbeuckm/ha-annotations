import { LitElement, css, html, nothing } from "lit";
import { RECALLED_EVENT, recall, withRecalled } from "../lib/recall";
import {
  fetchChanges,
  fetchHistory,
  fetchLabels,
  listAnnotations,
  priceItems,
  saveAnnotation,
} from "../lib/api";
import {
  CHIP_LABEL_MAX,
  amountText,
  labelChips,
  labelsForEntity,
} from "../lib/labels";
import {
  costSuffix,
  entityName,
  entityUnit,
  formatAmount,
  isCumulative,
  fromLocalInput,
  parseTags,
  toLocalInput,
} from "../lib/format";
import { clockSpan, clockTime, timeOpts } from "../lib/axis";
import { deepLinkUrl } from "../lib/deeplink";
import type { HassLike } from "../lib/types";
import { meterKind } from "../lib/meters";
import { buttonStyles } from "./shared-styles";
import { CONTEXT_EVENT, loadContext, rankContext } from "../lib/entity-context";
import { chartable } from "../lib/picker";
import { rankEntities } from "../lib/rank";
import "./star-button";

type When = "now" | "last" | "range";

export interface LastChange {
  start: number;
  end: number | null;
  amount: number | null;
  text: string;
}

/** Said under the label field when Save is pressed without one. */
const NO_LABEL = "Add a label first.";

/** The entity's last change, as the tile shows it ("16 gal · 7:35–7:42
 * PM"): a detected change on a sensor, else the latest move in its
 * history (a meter's last run of increases, a level's last step), else,
 * for something that isn't a number (a door, a switch), when its state
 * last changed. */
export async function lastChange(
  hass: HassLike,
  entityId: string,
  now = Date.now()
): Promise<LastChange | null> {
  const opts = timeOpts(hass);
  const text = (
    amount: string | null,
    start: number,
    end: number | null
  ): string =>
    [amount, clockSpan(start, end, opts)].filter((p) => p).join(" · ");
  if (/^(sensor|number|input_number)\./.test(entityId)) {
    // The last few hours first; a meter idle since (an EV charged
    // overnight, looked at in the evening) is looked for further back.
    for (const back of LOOKBACK) {
      const found = await lastChangeSince(
        hass,
        entityId,
        now - back,
        now,
        text
      );
      if (found) return found;
    }
    // A number with no change to show: not its raw reading.
    return null;
  }
  const changed = hass.states[entityId]?.last_changed;
  const ms = changed ? Date.parse(changed) : NaN;
  if (!Number.isFinite(ms)) return null;
  const state = hass.states[entityId]?.state;
  return {
    start: ms,
    end: null,
    amount: null,
    text: `${state ? `${state} since ` : ""}${clockTime(ms, opts)}`,
  };
}

/** How far back the last change of a number is looked for, in turn. */
const LOOKBACK = [6 * 3_600_000, 48 * 3_600_000];

/** A number's last change between `from` and `now`: a detected change,
 * else the latest move in its history. */
async function lastChangeSince(
  hass: HassLike,
  entityId: string,
  from: number,
  now: number,
  text: (amount: string | null, start: number, end: number | null) => string
): Promise<LastChange | null> {
  const unit = entityUnit(hass, entityId);
  try {
    const changes = await fetchChanges(hass, entityId, from, now, 50);
    const latest = [...changes].sort((a, b) => b.end_ms - a.end_ms)[0];
    if (latest) {
      const amount = latest.amount ?? latest.change ?? null;
      const end = latest.end_ms > latest.start_ms ? latest.end_ms : null;
      const shown = amountText(latest, unit, hass.locale?.language);
      const cost = await priced(hass, entityId, amount, latest.start_ms, end);
      return {
        start: latest.start_ms,
        end,
        amount,
        text: text(shown && shown + cost, latest.start_ms, end),
      };
    }
  } catch {
    // Measured from history below.
  }
  try {
    const history = await fetchHistory(hass, [entityId], from, now);
    const found = changeFromHistory(
      history[entityId] ?? [],
      isCumulative(hass, entityId)
    );
    if (found) {
      const shown = isCumulative(hass, entityId)
        ? formatAmount(found.amount, unit, hass.locale?.language)
        : `${found.amount > 0 ? "+" : "−"}${formatAmount(Math.abs(found.amount), unit, hass.locale?.language)}`;
      const cost = isCumulative(hass, entityId)
        ? await priced(hass, entityId, found.amount, found.start, found.end)
        : "";
      return {
        ...found,
        text: text(shown + cost, found.start, found.end),
      };
    }
  } catch {
    // No history.
  }
  return null;
}

/** " · $0.21": what an amount cost at the Energy prices then, or "". */
async function priced(
  hass: HassLike,
  entityId: string,
  amount: number | null,
  start: number,
  end: number | null
): Promise<string> {
  if (amount == null || amount <= 0 || end === null) return "";
  try {
    const [cost] = await priceItems(hass, [
      { entity_id: entityId, amount, start_ms: start, end_ms: end },
    ]);
    return costSuffix(cost, hass.locale?.language);
  } catch {
    return "";
  }
}

/** A meter's runs of increases are split at this pause, and a run is
 * looked at for at most this long back from its end. */
const RUN_GAP = 10 * 60_000;
const RUN_MAX = 60 * 60_000;

/** The latest change in a sensor's history: on a meter, its last run of
 * increases (at most the last hour of it) and how much it went up; on
 * anything else, its last step (a moment) and by how much. Exported for
 * tests. */
export function changeFromHistory(
  points: Array<[number, number]>,
  cumulative: boolean
): { start: number; end: number | null; amount: number } | null {
  let i = points.length - 1;
  if (cumulative) {
    // Indexes of the readings that went up, latest last.
    const ups: number[] = [];
    for (let k = 1; k < points.length; k++)
      if (points[k][1] > points[k - 1][1]) ups.push(k);
    if (!ups.length) return null;
    let j = ups.length - 1;
    const endIdx = ups[j];
    const end = points[endIdx][0];
    while (
      j > 0 &&
      points[ups[j]][0] - points[ups[j - 1]][0] <= RUN_GAP &&
      end - points[ups[j - 1]][0] <= RUN_MAX
    )
      j--;
    const first = ups[j];
    const before = points[first - 1];
    // The run starts at the reading before its first increase when that
    // reading is recent, else at the increase itself.
    const start =
      points[first][0] - before[0] <= RUN_GAP ? before[0] : points[first][0];
    const amount = Math.round((points[endIdx][1] - before[1]) * 1000) / 1000;
    return amount > 0 ? { start, end, amount } : null;
  }
  while (i > 0 && points[i][1] === points[i - 1][1]) i--;
  if (i <= 0) return null;
  return {
    start: points[i][0],
    end: null,
    amount: Math.round((points[i][1] - points[i - 1][1]) * 1000) / 1000,
  };
}

/** A small dialog to annotate one entity (or none: a general annotation)
 * from anywhere: a tile card's Annotate button, the Annotate card, the
 * more-info dialog. Label, note, and when: now, its last change, or a
 * time range. */
export class QuickAnnotate extends LitElement {
  static properties = {
    entityId: { attribute: false },
    label: { attribute: false },
    _when: { state: true },
    _last: { state: true },
    _start: { state: true },
    _end: { state: true },
    _labels: { state: true },
    _busy: { state: true },
    _error: { state: true },
    _note: { state: true },
    _tags: { state: true },
  };

  private _hass?: HassLike;

  /** Home Assistant, with a meter that has no state yet (after a restart)
   * as last known: the dialog still offers it. */
  get hass(): HassLike | undefined {
    return withRecalled(this._hass);
  }

  set hass(value: HassLike | undefined) {
    const old = this._hass;
    this._hass = value;
    this.requestUpdate("hass", old);
  }

  declare entityId: string | null;
  declare label: string;
  declare _when: When;
  declare _last: LastChange | null | undefined;
  declare _start: number;
  declare _end: number;
  declare _labels: string[];
  declare _busy: boolean;
  declare _error: string;
  declare _note: string;
  declare _tags: string;

  constructor() {
    super();
    this.entityId = null;
    this.label = "";
    this._when = "now";
    this._last = undefined;
    const now = Math.floor(Date.now() / 60_000) * 60_000;
    this._start = now - 30 * 60_000;
    this._end = now;
    this._labels = [];
    this._busy = false;
    this._error = "";
    this._note = "";
    this._tags = "";
  }

  static styles = [
    buttonStyles,
    css`
      dialog {
        width: min(420px, calc(100vw - 24px));
        box-sizing: border-box;
        border: none;
        border-radius: var(--ha-dialog-border-radius, 24px);
        padding: 20px;
        background: var(
          --ha-dialog-surface-background,
          var(--card-background-color, #fff)
        );
        color: var(--primary-text-color, #222);
        font-family: var(--ha-font-family-body, Roboto, sans-serif);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35);
        /* Within what a phone shows (not under its browser's bars), and
         * scrolled inside. */
        max-height: calc(100dvh - 24px);
        overflow: auto;
      }
      dialog::backdrop {
        background: rgba(0, 0, 0, 0.4);
      }
      h2 {
        margin: 0 0 12px;
        font-size: 1.25em;
        font-weight: 400;
      }
      form {
        display: grid;
        /* No field (a date and time) widens the dialog past the screen. */
        grid-template-columns: minmax(0, 1fr);
        gap: 10px;
      }
      label.field {
        display: grid;
        gap: 4px;
        font-size: 0.9em;
      }
      fieldset {
        border: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 6px;
      }
      legend {
        font-size: 0.9em;
        padding: 0 0 4px;
      }
      .choice {
        display: flex;
        gap: 6px;
        align-items: baseline;
      }
      /* From and To side by side, or one under the other on a phone. */
      .range {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 13em), 1fr));
        gap: 6px;
      }
      .range input {
        min-width: 0;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      /* Save and Cancel kept in view at the dialog's foot while the form
       * scrolls under them on a short screen. */
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin: 4px -20px -20px;
        padding: 8px 20px 20px;
        position: sticky;
        bottom: 0;
        z-index: 1;
        background: var(
          --ha-dialog-surface-background,
          var(--card-background-color, #fff)
        );
      }
      .spacer {
        flex: 1;
      }
      a {
        color: var(--primary-color, #03a9f4);
        font-size: 0.9em;
      }
      input,
      textarea {
        width: 100%;
      }
      input[type="radio"] {
        width: auto;
      }
      .on-row {
        display: flex;
        align-items: flex-end;
        gap: 4px;
      }
      .on-row .field {
        flex: 1;
      }
      select {
        width: 100%;
        font: inherit;
      }
    `,
  ];

  /** Open the dialog (it was added to the page first). */
  async show(): Promise<void> {
    await this.updateComplete;
    this.renderRoot.querySelector("dialog")?.showModal?.();
    this.renderRoot
      .querySelector<HTMLInputElement>("input[name=label]")
      ?.focus();
    const hass = this.hass;
    if (!hass) return;
    window.addEventListener(CONTEXT_EVENT, this._onContext);
    window.addEventListener(RECALLED_EVENT, this._onContext);
    void recall(hass, this.entityId ? [this.entityId] : []);
    void loadContext(hass).catch(() => undefined);
    await this._loadFor();
  }

  private _onContext = () => this.requestUpdate();

  disconnectedCallback(): void {
    window.removeEventListener(CONTEXT_EVENT, this._onContext);
    window.removeEventListener(RECALLED_EVENT, this._onContext);
    super.disconnectedCallback();
  }

  /** Another entity chosen under "On" (or none: general). */
  async choose(entityId: string | null): Promise<void> {
    if (entityId === this.entityId) return;
    this.entityId = entityId;
    this._last = undefined;
    if (this._when === "last") this._when = "now";
    await this._loadFor();
  }

  /** The entity's own labels and its last change. */
  private async _loadFor(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    // This entity's own labels first (most used), then the latest others.
    Promise.all([
      fetchLabels(hass),
      this.entityId
        ? listAnnotations(hass, { entity_ids: [this.entityId], limit: 200 })
        : Promise.resolve([]),
    ])
      .then(
        ([l, own]) =>
          (this._labels = l.uses.length
            ? labelChips(l.uses, this.entityId ? [this.entityId] : [], (id) =>
                meterKind(hass, id)
              )
            : labelsForEntity(l.labels, own)
                .filter((x) => x.length <= CHIP_LABEL_MAX)
                .slice(0, 6))
      )
      .catch(() => undefined);
    if (this.entityId) {
      this._last = await lastChange(hass, this.entityId).catch(() => null);
      // A change with its amount that just ended is most likely what this
      // is about; otherwise it stays "now".
      if (
        this._when === "now" &&
        this._last?.amount != null &&
        Date.now() - (this._last.end ?? this._last.start) <= 15 * 60_000
      )
        this._when = "last";
    } else {
      this._last = null;
    }
  }

  close(): void {
    this.renderRoot.querySelector("dialog")?.close?.();
    this.remove();
  }

  /** The span the choices make: now, the last change, or the range. */
  span(now = Date.now()): {
    start: number;
    end: number | null;
    amount: number | null;
  } {
    if (this._when === "last" && this._last)
      return {
        start: this._last.start,
        end: this._last.end,
        amount: this._last.amount,
      };
    if (this._when === "range")
      return {
        start: Math.min(this._start, this._end),
        end: Math.max(this._start, this._end),
        amount: null,
      };
    // To the minute, as the dialog shows it: 12:00 is saved as 12:00:00.
    return {
      start: Math.floor(now / 60_000) * 60_000,
      end: null,
      amount: null,
    };
  }

  async save(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const label = this.label.trim();
    if (!label) {
      this._error = NO_LABEL;
      return;
    }
    this._busy = true;
    this._error = "";
    try {
      const { start, end, amount } = this.span();
      await saveAnnotation(hass, {
        start,
        end,
        label,
        note: this._note,
        tags: parseTags(this._tags),
        entity_ids: this.entityId ? [this.entityId] : [],
        amount,
      });
      toast(`Annotated “${label}”`);
      this.close();
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? "Couldn't save.";
    } finally {
      this._busy = false;
    }
  }

  /** The panel, focused on this entity with the editor filled in. */
  private _panelLink(): string {
    const { start, end } = this.span();
    return deepLinkUrl({
      entity: this.entityId,
      start,
      end,
      create: true,
      label: this.label.trim(),
      note: this._note,
    });
  }

  private _openPanel(ev: Event) {
    ev.preventDefault();
    const url = this._panelLink();
    this.close();
    navigate(url);
  }

  protected updated(): void {
    // Set after its options are there (a value set before them is lost).
    const select = this.renderRoot.querySelector<HTMLSelectElement>(
      "select[name=entity]"
    );
    if (select) select.value = this.entityId ?? "";
  }

  /** "On": the entity, chosen from favourites, meters, those with
   * annotations and recent first, or none for a general annotation. */
  private _renderOn(hass: HassLike) {
    const ids = Object.values(hass.states)
      .filter((st) => chartable(st))
      .map((st) => st.entity_id);
    if (this.entityId && !ids.includes(this.entityId)) ids.push(this.entityId);
    const groups = rankEntities(hass, ids, rankContext());
    return html`<div class="on-row">
      <label class="field on"
        >On
        <select
          name="entity"
          aria-label="On"
          @change=${(e: Event) =>
            void this.choose((e.target as HTMLSelectElement).value || null)}
        >
          <option value="" ?selected=${!this.entityId}>
            No entity (a general annotation)
          </option>
          ${groups.map(
            (g) =>
              html`<optgroup label=${g.title}>
                ${g.ids.map(
                  (id) =>
                    html`<option value=${id} ?selected=${id === this.entityId}>
                      ${g.group === "favourite" ? "★ " : ""}${entityName(
                        hass,
                        id
                      )}
                    </option>`
                )}
              </optgroup>`
          )}
        </select>
      </label>
      ${this.entityId
        ? html`<annotations-star
            .hass=${hass}
            entity-id=${this.entityId}
          ></annotations-star>`
        : nothing}
    </div>`;
  }

  render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const name = this.entityId ? entityName(hass, this.entityId) : null;
    const last = this._last;
    return html`<dialog
      aria-labelledby="title"
      @cancel=${(ev: Event) => {
        ev.preventDefault();
        this.close();
      }}
      @click=${(ev: MouseEvent) => {
        // A click on the backdrop closes it.
        if (ev.target === ev.currentTarget) this.close();
      }}
    >
      <h2 id="title">
        ${name ? `Annotate ${name}` : "Add a general annotation"}
      </h2>
      <form
        @submit=${(ev: Event) => {
          ev.preventDefault();
          void this.save();
        }}
      >
        <label class="field"
          >What happened?
          <input
            name="label"
            aria-label="What happened?"
            placeholder="e.g. Shower"
            maxlength="64"
            autocomplete="off"
            aria-invalid=${this._error === NO_LABEL ? "true" : "false"}
            .value=${this.label}
            @input=${(e: Event) => {
              this.label = (e.target as HTMLInputElement).value;
              if (this._error === NO_LABEL) this._error = "";
            }}
          />
        </label>
        ${this._error === NO_LABEL
          ? html`<div class="error field-error" role="alert">${NO_LABEL}</div>`
          : nothing}
        ${this._labels.length
          ? html`<div class="chips">
              ${this._labels.map(
                (l) =>
                  html`<button
                    type="button"
                    class="chip"
                    @click=${() => (this.label = l)}
                  >
                    ${l}
                  </button>`
              )}
            </div>`
          : nothing}
        ${this._renderOn(hass)}
        <fieldset>
          <legend class="muted">When</legend>
          <label class="choice"
            ><input
              type="radio"
              name="when"
              value="now"
              .checked=${this._when === "now"}
              @change=${() => (this._when = "now")}
            />Now</label
          >
          ${this.entityId
            ? html`<label class="choice"
                ><input
                  type="radio"
                  name="when"
                  value="last"
                  ?disabled=${!last}
                  .checked=${this._when === "last"}
                  @change=${() => (this._when = "last")}
                />Its last change
                <span class="muted last"
                  >${last === undefined
                    ? "looking…"
                    : last
                      ? last.text
                      : "none found"}</span
                ></label
              >`
            : nothing}
          <label class="choice"
            ><input
              type="radio"
              name="when"
              value="range"
              .checked=${this._when === "range"}
              @change=${() => (this._when = "range")}
            />A time range</label
          >
          ${this._when === "range"
            ? html`<div class="range">
                <label class="field"
                  >From
                  <input
                    type="datetime-local"
                    name="start"
                    aria-label="From"
                    .value=${toLocalInput(this._start)}
                    @change=${(e: Event) => {
                      const ms = fromLocalInput(
                        (e.target as HTMLInputElement).value
                      );
                      if (ms !== null) this._start = ms;
                    }}
                /></label>
                <label class="field"
                  >To
                  <input
                    type="datetime-local"
                    name="end"
                    aria-label="To"
                    .value=${toLocalInput(this._end)}
                    @change=${(e: Event) => {
                      const ms = fromLocalInput(
                        (e.target as HTMLInputElement).value
                      );
                      if (ms !== null) this._end = ms;
                    }}
                /></label>
              </div>`
            : nothing}
        </fieldset>
        <label class="field"
          >Note
          <textarea
            name="note"
            aria-label="Note"
            rows="2"
            .value=${this._note}
            @input=${(e: Event) =>
              (this._note = (e.target as HTMLTextAreaElement).value)}
          ></textarea>
        </label>
        <label class="field"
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
        ${this._error && this._error !== NO_LABEL
          ? html`<div class="error" role="alert">${this._error}</div>`
          : nothing}
        <div class="actions">
          <button class="primary" type="submit" ?disabled=${this._busy}>
            Save
          </button>
          <button type="button" class="quiet" @click=${() => this.close()}>
            Cancel
          </button>
          <span class="spacer"></span>
          <a
            href=${this._panelLink()}
            @click=${(ev: Event) => this._openPanel(ev)}
            title="Open the Annotations panel on this, to see its chart"
            >Open in Annotations</a
          >
        </div>
      </form>
    </dialog>`;
  }
}

/** Home Assistant's own navigation: push the path and tell its router. */
export function navigate(path: string): void {
  window.history.pushState(null, "", path);
  window.dispatchEvent(
    new CustomEvent("location-changed", { detail: { replace: false } })
  );
}

/** A Home Assistant toast ("Annotated “shower”"). */
function toast(message: string) {
  const root = document.querySelector("home-assistant");
  root?.dispatchEvent(
    new CustomEvent("hass-notification", {
      detail: { message },
      bubbles: true,
      composed: true,
    })
  );
}

if (!customElements.get("annotations-quick-annotate")) {
  customElements.define("annotations-quick-annotate", QuickAnnotate);
}

/** Open the dialog for `entityId` (null: a general annotation). */
export function openQuickAnnotate(
  hass: HassLike,
  entityId: string | null,
  label = ""
): QuickAnnotate {
  const dialog = document.createElement(
    "annotations-quick-annotate"
  ) as QuickAnnotate;
  dialog.hass = hass;
  dialog.entityId = entityId;
  dialog.label = label;
  document.body.appendChild(dialog);
  void dialog.show();
  return dialog;
}
