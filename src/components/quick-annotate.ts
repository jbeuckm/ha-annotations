import { LitElement, css, html, nothing } from "lit";
import { fetchChanges, fetchLabels, saveAnnotation } from "../lib/api";
import {
  entityName,
  entityUnit,
  formatAmount,
  fromLocalInput,
  parseTags,
  toLocalInput,
} from "../lib/format";
import { clockSpan, clockTime, timeOpts } from "../lib/axis";
import { deepLinkUrl } from "../lib/deeplink";
import type { HassLike } from "../lib/types";
import { buttonStyles } from "./shared-styles";

type When = "now" | "last" | "range";

/** The entity's last change: a detected change on a sensor (its span and
 * amount), else the time its state last changed. */
export interface LastChange {
  start: number;
  end: number | null;
  amount: number | null;
  text: string;
}

/** The latest change on an entity in the last 6 hours, or when its state
 * last changed (a switch, a door, a sensor with no detectable change). */
export async function lastChange(
  hass: HassLike,
  entityId: string,
  now = Date.now()
): Promise<LastChange | null> {
  const opts = timeOpts(hass);
  if (/^(sensor|number|input_number)\./.test(entityId)) {
    try {
      const changes = await fetchChanges(
        hass,
        entityId,
        now - 6 * 3_600_000,
        now,
        50
      );
      const latest = [...changes].sort((a, b) => b.end_ms - a.end_ms)[0];
      if (latest) {
        const amount = latest.amount ?? latest.change ?? null;
        const unit = entityUnit(hass, entityId);
        const end = latest.end_ms > latest.start_ms ? latest.end_ms : null;
        return {
          start: latest.start_ms,
          end,
          amount,
          text: [
            amount !== null ? formatAmount(Math.abs(amount), unit) : null,
            clockSpan(latest.start_ms, end, opts),
          ]
            .filter((p) => p)
            .join(" · "),
        };
      }
    } catch {
      // Fall back to the state's own time.
    }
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

/** A small dialog to annotate one entity (or none: a general annotation)
 * from anywhere: a tile card's Annotate button, the Annotate card, the
 * more-info dialog. Label, note, and when: now, its last change, or a
 * time range. */
export class QuickAnnotate extends LitElement {
  static properties = {
    hass: { attribute: false },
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

  declare hass?: HassLike;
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
    const now = Math.round(Date.now() / 60_000) * 60_000;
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
      .range {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin-top: 4px;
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
    fetchLabels(hass)
      .then((l) => (this._labels = l.labels.slice(0, 8)))
      .catch(() => undefined);
    if (this.entityId) {
      this._last = await lastChange(hass, this.entityId).catch(() => null);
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
    return { start: Math.round(now), end: null, amount: null };
  }

  async save(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const label = this.label.trim();
    if (!label) {
      this._error = "Add a label first.";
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
            maxlength="64"
            autocomplete="off"
            .value=${this.label}
            @input=${(e: Event) =>
              (this.label = (e.target as HTMLInputElement).value)}
          />
        </label>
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
            placeholder="comma, separated"
            .value=${this._tags}
            @input=${(e: Event) =>
              (this._tags = (e.target as HTMLInputElement).value)}
          />
        </label>
        ${this._error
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
