import { LitElement, css, html, nothing } from "lit";
import {
  fetchDatapointNotes,
  fetchWatched,
  importItems,
  setWatched,
} from "../lib/api";
import { entityName } from "../lib/format";
import { datapointsToItems } from "../lib/timeline";
import type { HassLike, Watched } from "../lib/types";
import { buttonStyles } from "./shared-styles";

/** Per-entity prompt settings, and the one-time Data Points import. */
export class AnnotationsSettings extends LitElement {
  static properties = {
    hass: { attribute: false },
    _watched: { state: true },
    _import: { state: true },
    _busy: { state: true },
  };

  declare hass?: HassLike;
  declare _watched: Watched[] | null;
  declare _import: string;
  declare _busy: boolean;
  private _started = false;

  constructor() {
    super();
    this._watched = null;
    this._import = "";
    this._busy = false;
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
        width: 7em;
      }
      section {
        margin-top: 20px;
      }
    `,
  ];

  protected updated(): void {
    if (this.hass && !this._started) {
      this._started = true;
      void this.refresh();
    }
  }

  async refresh(): Promise<void> {
    if (!this.hass) return;
    this._watched = await fetchWatched(this.hass);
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

  async importDatapoints(): Promise<void> {
    if (!this.hass) return;
    this._busy = true;
    this._import = "Reading Data Points notes…";
    try {
      const notes = await fetchDatapointNotes(
        this.hass,
        new Date(0),
        new Date(Date.now() + 86_400_000)
      );
      if (notes === null) {
        this._import =
          "Data Points is not installed, so there is nothing to import.";
        return;
      }
      const { items, without_entities } = datapointsToItems(notes);
      const result = items.length
        ? await importItems(this.hass, items)
        : { imported: 0, skipped: 0, invalid: 0 };
      const parts = [`Imported ${result.imported}`];
      if (result.skipped) parts.push(`${result.skipped} already imported`);
      if (result.invalid) parts.push(`${result.invalid} invalid`);
      if (without_entities)
        parts.push(`${without_entities} without entities left out`);
      this._import = `${parts.join(", ")}. Data Points was not changed.`;
    } catch (err) {
      const message = (err as { message?: string })?.message ?? String(err);
      this._import = `Could not import from Data Points: ${message}`;
    } finally {
      this._busy = false;
    }
  }

  render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const admin = hass.user?.is_admin !== false;
    return html`<section>
        <h3>"What was that?" prompts per entity</h3>
        <p class="muted">
          Entities are watched once you have annotated them. Prompts, phones,
          quiet hours and the default size are in Settings → Devices & services
          → Annotations → Configure.
        </p>
        ${this._watched === null
          ? html`<p class="muted">Loading…</p>`
          : this._watched.length
            ? html`<table>
                <tr>
                  <th>Entity</th>
                  <th>Ask</th>
                  <th>Smallest change</th>
                </tr>
                ${this._watched.map(
                  (w) =>
                    html`<tr>
                      <td>${entityName(hass, w.entity_id)}</td>
                      <td>
                        <input
                          type="checkbox"
                          aria-label="Ask about ${entityName(
                            hass,
                            w.entity_id
                          )}"
                          .checked=${w.enabled}
                          ?disabled=${!admin}
                          @change=${(e: Event) =>
                            this._set(w.entity_id, {
                              enabled: (e.target as HTMLInputElement).checked,
                            })}
                        />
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
                                ?disabled=${!admin}
                                @change=${(e: Event) => {
                                  const raw = (e.target as HTMLInputElement)
                                    .value;
                                  void this._set(w.entity_id, {
                                    min_power: raw === "" ? null : Number(raw),
                                  });
                                }}
                              />
                              W`
                          : html`<input
                                type="number"
                                min="1"
                                max="100"
                                placeholder="default"
                                aria-label="Smallest change for ${entityName(
                                  hass,
                                  w.entity_id
                                )}"
                                .value=${w.min_steps === null
                                  ? ""
                                  : String(w.min_steps)}
                                ?disabled=${!admin}
                                @change=${(e: Event) => {
                                  const raw = (e.target as HTMLInputElement)
                                    .value;
                                  void this._set(w.entity_id, {
                                    min_steps: raw === "" ? null : Number(raw),
                                  });
                                }}
                              />
                              steps`}
                      </td>
                    </tr>`
                )}
              </table>`
            : html`<p class="muted">No entities annotated yet.</p>`}
      </section>
      <section>
        <h3>Import from Data Points</h3>
        <p class="muted">
          Copies your Data Points notes, including time ranges and tags, into
          Annotations. Running it again skips notes already copied.
        </p>
        <button
          class="import"
          ?disabled=${this._busy || !admin}
          @click=${() => this.importDatapoints()}
        >
          Import Data Points notes
        </button>
        ${this._import ? html`<p role="status">${this._import}</p>` : nothing}
      </section>`;
  }
}

/** A power sensor, where the smallest change is an appliance's draw. */
function isPower(hass: HassLike, entityId: string): boolean {
  const attrs = hass.states[entityId]?.attributes ?? {};
  const unit = String(attrs.unit_of_measurement ?? "").toLowerCase();
  return attrs.device_class === "power" || unit === "w" || unit === "kw";
}

if (!customElements.get("annotations-settings")) {
  customElements.define("annotations-settings", AnnotationsSettings);
}
