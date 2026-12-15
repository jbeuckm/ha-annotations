import { LitElement, css, html, nothing } from "lit";
import {
  datapointsStatus,
  exportDatapoints,
  fetchOptions,
  fetchWatched,
  fetchWeather,
  setOptions,
  setWatched,
  setWeather,
  type Options,
  type WeatherSettings,
  syncDatapoints,
} from "../lib/api";
import { entityName } from "../lib/format";
import type { DatapointsStatus, HassLike, Watched } from "../lib/types";
import { toggle, whenDefined } from "../lib/ha";
import { buttonStyles } from "./shared-styles";

/** Per-entity prompt settings, how sync with Data Points is going, and an
 * export in Data Points' format. */
export class AnnotationsSettings extends LitElement {
  static properties = {
    hass: { attribute: false },
    _watched: { state: true },
    _sync: { state: true },
    _message: { state: true },
    _syncError: { state: true },
    _busy: { state: true },
    _options: { state: true },
    _weather: { state: true },
  };

  declare hass?: HassLike;
  declare _watched: Watched[] | null;
  declare _sync: DatapointsStatus | null;
  declare _message: string;
  /** Why Data Points' sync status or Sync now failed, if it did. */
  declare _syncError: string;
  declare _busy: boolean;
  /** Starter guesses and prompts, or null until loaded (or unavailable). */
  declare _options: Options | null;
  /** The outdoor temperature source and degree-day base. */
  declare _weather: WeatherSettings | null;
  private _started = false;

  constructor() {
    super();
    this._watched = null;
    this._sync = null;
    this._message = "";
    this._syncError = "";
    this._busy = false;
    this._options = null;
    this._weather = null;
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
        padding: 8px 16px 16px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      td,
      th {
        text-align: left;
        padding: 6px 4px;
        border-top: 1px solid var(--divider-color, #eee);
      }
      input[type="number"] {
        width: 5.5em;
        max-width: 100%;
      }
      section {
        margin-top: 20px;
      }
      .table {
        overflow-x: auto;
      }
      label {
        display: inline-flex;
        gap: 6px;
        align-items: baseline;
      }
      p,
      td {
        overflow-wrap: anywhere;
      }
      tr.off td {
        opacity: 0.55;
      }
      /* A phone: each entity's settings under its name. */
      @media (max-width: 480px) {
        :host {
          padding: 4px 12px 12px;
        }
        td,
        th {
          padding: 6px 2px;
        }
      }
    `,
  ];

  connectedCallback(): void {
    super.connectedCallback();
    whenDefined(this, ["ha-switch"]);
  }

  protected updated(): void {
    if (this.hass && !this._started) {
      this._started = true;
      void this.refresh();
    }
  }

  async refresh(): Promise<void> {
    if (!this.hass) return;
    const hass = this.hass;
    const [watched, sync, options, weather] = await Promise.all([
      fetchWatched(hass),
      datapointsStatus(hass).catch((err: unknown) => {
        this._syncError = `Could not check sync with Data Points: ${errorText(err)}`;
        return null;
      }),
      fetchOptions(hass).catch(() => null),
      fetchWeather(hass).catch(() => null),
    ]);
    this._options = options;
    this._weather = weather;
    if (options) this._announce(options);
    this._watched = watched;
    this._sync = sync;
    if (sync) this._syncError = "";
  }

  private async _set(
    entityId: string,
    changes: {
      enabled?: boolean;
      min_steps?: number | null;
      min_power?: number | null;
    }
  ) {
    if (!this.hass) return;
    this._watched = await setWatched(this.hass, entityId, changes);
  }

  private async _setOption(changes: Partial<Options>) {
    if (!this.hass) return;
    this._options = await setOptions(this.hass, changes);
    this._announce(this._options);
  }

  /** Tells the panel, which shows the What was that? tab only while on. */
  private _announce(options: Options) {
    this.dispatchEvent(
      new CustomEvent("options-changed", {
        detail: options,
        bubbles: true,
        composed: true,
      })
    );
  }

  private _suggestions(admin: boolean) {
    const options = this._options;
    if (!options) return nothing;
    return html`<section class="suggestions">
      <h3>Guesses</h3>
      ${toggle({
        name: "guesses",
        label: 'Offer guesses from your own labels ("Looks like: Shower?")',
        checked: options.guesses !== false,
        disabled: !admin,
        onChange: (guesses) => void this._setOption({ guesses }),
      })}
      <p class="muted">
        Shown only on a change you tap, drag across or list, from a label you
        have used at least 3 times on that meter. Yes fills it in and you still
        save; nothing is labeled or sent for you. Off: no guesses anywhere.
      </p>
      ${toggle({
        name: "suggest_starters",
        label: "Also suggest common appliances (starter guesses)",
        checked: options.suggest_starters,
        disabled: !admin,
        onChange: (suggest_starters) =>
          void this._setOption({ suggest_starters }),
      })}
      <p class="muted">
        Off: only your own labels are suggested, once you have labeled a few
        changes like it. On: also guesses like "maybe furnace cycle?" in the
        editor and in prompts.
      </p>
      <h3 id="prompts">"What was that?" prompts</h3>
      ${toggle({
        name: "detect",
        label: 'Ask "What was that?" about new changes',
        checked: options.detect,
        disabled: !admin,
        onChange: (detect) => void this._setOption({ detect }),
      })}
      <p class="muted">
        ${options.detect
          ? "On: changes on the entities ticked under Ask below are collected in the What was that? tab (and sent to the phones chosen in Configure)."
          : "Off: nothing is collected or asked, and the What was that? tab is hidden. Turn this on to bring it back. The entities below keep their choices for when you turn it on."}
      </p>
    </section>`;
  }

  /** Weather context: which temperature is outdoors, and the base for
   * degree-days. */
  private _weatherSection(admin: boolean) {
    const hass = this.hass!;
    const w = this._weather;
    if (!w) return nothing;
    const found = w.detected ? entityName(hass, w.detected) : "";
    const set = async (changes: { source?: string; base?: number | null }) => {
      try {
        this._weather = await setWeather(hass, changes);
        this._message = "";
      } catch (err) {
        this._message = errorText(err);
      }
    };
    return html`<section class="weather">
      <h3>Outdoor temperature</h3>
      <p class="muted">
        For heating and cooling degree-days in Totals and Compare, and the faint
        outdoor line on the charts (⋮ → Show outdoor temperature).
      </p>
      <label
        >Outdoor temperature
        <select
          class="weather-source"
          aria-label="Outdoor temperature"
          ?disabled=${!admin}
          @change=${(e: Event) =>
            void set({ source: (e.target as HTMLSelectElement).value })}
        >
          <option value="auto" ?selected=${w.source === "auto"}>
            ${found ? `Automatic (${found})` : "Automatic (none found)"}
          </option>
          ${(w.candidates ?? []).map(
            (id) =>
              html`<option value=${id} ?selected=${w.source === id}>
                ${entityName(hass, id)}${id.startsWith("weather.")
                  ? " (weather)"
                  : ""}
              </option>`
          )}
          <option value="none" ?selected=${w.source === "none"}>None</option>
        </select></label
      >
      <p class="muted weather-used">
        ${w.entity_id
          ? w.entity_id.startsWith("weather.")
            ? `Using ${entityName(hass, w.entity_id)}'s temperature, from its recorded history (kept as long as the recorder keeps history).`
            : `Using ${entityName(hass, w.entity_id)}, from its hourly statistics where it has them.`
          : w.source === "none"
            ? "Off: no degree-days or outdoor line."
            : "No outdoor temperature found: pick one above. Automatic takes the one temperature sensor named or placed outdoor or outside, or a single weather entity."}
      </p>
      <label
        >Degree-day base
        <input
          type="number"
          class="weather-base"
          step="0.5"
          aria-label="Degree-day base temperature"
          ?disabled=${!admin}
          .value=${String(w.base)}
          @change=${(e: Event) => {
            const raw = (e.target as HTMLInputElement).value.trim();
            void set({ base: raw === "" ? null : Number(raw) });
          }}
        />
        ${w.unit}</label
      >
      ${w.base_set && admin
        ? html`<button
            class="quiet weather-default"
            @click=${() => void set({ base: null })}
          >
            Use ${w.default_base} ${w.unit}
          </button>`
        : html`<span class="muted"
            >(the usual ${w.default_base} ${w.unit})</span
          >`}
    </section>`;
  }

  async syncNow(): Promise<void> {
    if (!this.hass) return;
    this._busy = true;
    try {
      this._sync = await syncDatapoints(this.hass);
      this._syncError = "";
    } catch (err) {
      this._syncError = `Could not sync with Data Points: ${errorText(err)}`;
    } finally {
      this._busy = false;
    }
  }

  /** Download every annotation as Data Points events (JSON). */
  async exportJson(): Promise<string> {
    if (!this.hass) return "";
    const events = await exportDatapoints(this.hass);
    const json = JSON.stringify({ events }, null, 2);
    const url = URL.createObjectURL(
      new Blob([json], { type: "application/json" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "annotations-datapoints.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this._message = `Exported ${events.length} annotations.`;
    return json;
  }

  private _syncLine() {
    const sync = this._sync;
    // An error is shown, not taken to mean Data Points isn't installed.
    if (!sync?.installed && !this._syncError) return nothing;
    const when = sync?.last_checked
      ? ` · last checked ${ago(sync.last_checked)}`
      : "";
    const text = this._syncError
      ? this._syncError
      : sync?.state === "paused"
        ? "Sync with Data Points paused: Data Points isn't loaded"
        : sync?.state === "limited"
          ? `New notes sync with Data Points; edits and deletes can't (see the log) · ${sync.notes} notes${when}`
          : `In sync with Data Points · ${sync?.notes ?? 0} notes${when}`;
    return html`<section class="datapoints">
      <h3>Data Points</h3>
      <p class="sync-status" role="status">
        ${text}
        ${sync?.state === "paused" && !this._syncError
          ? nothing
          : html`<button
              class="quiet sync-now"
              ?disabled=${this._busy}
              @click=${() => this.syncNow()}
            >
              Sync now
            </button>`}
      </p>
      ${sync?.last_error
        ? html`<p class="muted">Last problem: ${sync.last_error}</p>`
        : nothing}
    </section>`;
  }

  render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const admin = hass.user?.is_admin !== false;
    // The per-entity choices only matter while prompts are on.
    const asking = this._options?.detect !== false;
    return html`${this._suggestions(admin)} ${this._weatherSection(admin)}
      <section>
        <h3>"What was that?" prompts per entity</h3>
        <p class="muted">
          Entities are watched once you have annotated them. Phones, quiet
          hours, the default size, the sidebar and the more-info button are in
          the integration's options.
          ${admin
            ? html`<button class="more-options" @click=${() => openOptions()}>
                More options…
              </button>`
            : nothing}
        </p>
        ${asking
          ? nothing
          : html`<p class="prompts-off" role="note">
              “What was that?” is off, so these don't apply. Turn it on above to
              choose which entities to ask about.
            </p>`}
        ${this._watched === null
          ? html`<p class="muted">Loading…</p>`
          : this._watched.length
            ? html`<div class="table">
                <table>
                  <tr>
                    <th>Entity</th>
                    <th>Ask</th>
                    <th>Smallest change</th>
                  </tr>
                  ${this._watched.map(
                    (w) =>
                      html`<tr class=${asking ? "" : "off"}>
                        <td>${entityName(hass, w.entity_id)}</td>
                        <td>
                          <label class="cell-check"
                            ><input
                              type="checkbox"
                              aria-label="Ask about ${entityName(
                                hass,
                                w.entity_id
                              )}"
                              .checked=${w.enabled}
                              ?disabled=${!admin || !asking}
                              @change=${(e: Event) =>
                                this._set(w.entity_id, {
                                  enabled: (e.target as HTMLInputElement)
                                    .checked,
                                })}
                          /></label>
                        </td>
                        <td>
                          ${isPower(hass, w.entity_id)
                            ? html`<input
                                  type="number"
                                  min="0"
                                  step="10"
                                  placeholder="300"
                                  aria-label="Smallest appliance to ask about on ${entityName(
                                    hass,
                                    w.entity_id
                                  )}"
                                  .value=${w.min_power == null
                                    ? ""
                                    : String(w.min_power)}
                                  ?disabled=${!admin || !asking}
                                  @change=${(e: Event) => {
                                    const raw = (e.target as HTMLInputElement)
                                      .value;
                                    void this._set(w.entity_id, {
                                      min_power:
                                        raw === "" ? null : Number(raw),
                                    });
                                  }}
                                />
                                W`
                            : html`<input
                                  type="number"
                                  min="1"
                                  max="100"
                                  placeholder="auto"
                                  aria-label="Smallest change for ${entityName(
                                    hass,
                                    w.entity_id
                                  )}"
                                  .value=${w.min_steps === null
                                    ? ""
                                    : String(w.min_steps)}
                                  ?disabled=${!admin || !asking}
                                  @change=${(e: Event) => {
                                    const raw = (e.target as HTMLInputElement)
                                      .value;
                                    void this._set(w.entity_id, {
                                      min_steps:
                                        raw === "" ? null : Number(raw),
                                    });
                                  }}
                                />
                                steps`}
                        </td>
                      </tr>`
                  )}
                </table>
              </div>`
            : html`<p class="muted">No entities annotated yet.</p>`}
      </section>
      ${this._syncLine()}
      <section>
        <h3>Export in Data Points' format</h3>
        <p class="muted">
          Every annotation as a Data Points note, as JSON, for moving back to
          Data Points. Annotations already synced keep their Data Points id, so
          nothing is duplicated.
        </p>
        <button
          class="export"
          ?disabled=${!admin}
          @click=${() => this.exportJson()}
        >
          Download JSON
        </button>
        ${this._message ? html`<p role="status">${this._message}</p>` : nothing}
      </section>`;
  }
}

function errorText(err: unknown): string {
  return (err as { message?: string })?.message ?? String(err);
}

/** "1 min ago", "just now". */
function ago(ms: number): string {
  const minutes = Math.round((Date.now() - ms) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.round(hours / 24)} d ago`;
}

/** A power sensor, where the smallest change is an appliance's draw. */
function isPower(hass: HassLike, entityId: string): boolean {
  const attrs = hass.states[entityId]?.attributes ?? {};
  const unit = String(attrs.unit_of_measurement ?? "").toLowerCase();
  return attrs.device_class === "power" || unit === "w" || unit === "kw";
}

/** Home Assistant's page for the integration, where Configure opens the
 * options (navigated inside the app, as its own links do). */
export function openOptions(): void {
  window.history.pushState(
    null,
    "",
    "/config/integrations/integration/annotations"
  );
  window.dispatchEvent(
    new CustomEvent("location-changed", { detail: { replace: false } })
  );
}

if (!customElements.get("annotations-settings")) {
  customElements.define("annotations-settings", AnnotationsSettings);
}
