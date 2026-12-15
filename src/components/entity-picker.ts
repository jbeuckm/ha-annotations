import { LitElement, css, html, nothing } from "lit";
import { fetchRegistries, fetchWatched } from "../lib/api";
import {
  CONTEXT_EVENT,
  currentContext,
  loadContext,
  rankContext,
} from "../lib/entity-context";
import {
  EMPTY_REGISTRIES,
  buildItems,
  facets,
  filterItems,
  groupTitle,
  kindName,
  labelGroups,
  presets,
  type PickItem,
  type Registries,
} from "../lib/picker";
import type { HassLike } from "../lib/types";
import { buttonStyles } from "./shared-styles";
import "./star-button";

/** Pick entities to chart: search by name, id, area or device; filter by
 * area, type, device or label; presets (favourites, meters, with
 * annotations, Energy dashboard, watched) and Home Assistant's labels, each
 * one click; tick several and add them at once, or add all in an area or
 * of a type. Listed in groups: favourites, meters, with annotations,
 * recent, the rest; ☆ stars one. Keyboard: type to search, ↑ ↓ to move, Space to
 * tick, Enter to add. Emits `add-entities` {ids} and `close`. */
export class EntityPicker extends LitElement {
  static properties = {
    hass: { attribute: false },
    shown: { attribute: false },
    annotated: { attribute: false },
    _registries: { state: true },
    _watched: { state: true },
    _text: { state: true },
    _area: { state: true },
    _kind: { state: true },
    _device: { state: true },
    _label: { state: true },
    _unavailable: { state: true },
    _ticked: { state: true },
    _active: { state: true },
  };

  declare hass?: HassLike;
  /** Entities already charted: marked, not offered again. */
  declare shown: string[];
  /** Entities with annotations in what the timeline has loaded. */
  declare annotated: string[];
  declare _registries: Registries;
  declare _watched: Array<{ entity_id: string; enabled: boolean }>;
  declare _text: string;
  declare _area: string;
  declare _kind: string;
  declare _device: string;
  declare _label: string;
  declare _unavailable: boolean;
  declare _ticked: string[];
  /** The row moved to with the arrow keys, or -1 while typing. */
  declare _active: number;

  constructor() {
    super();
    this.shown = [];
    this.annotated = [];
    this._registries = EMPTY_REGISTRIES;
    this._watched = [];
    this._text = "";
    this._area = "";
    this._kind = "";
    this._device = "";
    this._label = "";
    this._unavailable = false;
    this._ticked = [];
    this._active = -1;
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
        margin: 0 16px 8px;
        padding: 12px;
        border: 1px solid var(--divider-color, #ddd);
        border-radius: 12px;
        background: var(--card-background-color, #fff);
      }
      .search {
        width: 100%;
      }
      .presets,
      .filters,
      .bulk,
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin-top: 8px;
      }
      .filters select {
        max-width: 11em;
      }
      ul {
        list-style: none;
        margin: 8px 0 0;
        padding: 0;
        max-height: min(50vh, 420px);
        overflow: auto;
        border: 1px solid var(--divider-color, #eee);
        border-radius: 8px;
      }
      li {
        display: flex;
        gap: 8px;
        align-items: center;
        padding: 6px 8px;
        cursor: pointer;
        border-bottom: 1px solid var(--divider-color, #f0f0f0);
      }
      li input {
        /* The whole row ticks; the box only shows it. */
        pointer-events: none;
      }
      li[aria-selected="true"] {
        background: color-mix(
          in srgb,
          var(--primary-color, #03a9f4) 10%,
          transparent
        );
      }
      li.active {
        outline: 2px solid var(--primary-color, #03a9f4);
        outline-offset: -2px;
      }
      li[aria-disabled="true"] {
        opacity: 0.55;
        cursor: default;
      }
      .item {
        display: grid;
        min-width: 0;
        flex: 1;
      }
      .item .sub {
        font-size: 0.82em;
        color: var(--secondary-text-color);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .badge {
        font-size: 0.75em;
        padding: 0 6px;
        border-radius: 8px;
        background: var(--secondary-background-color, #eee);
        white-space: nowrap;
      }
      .spacer {
        flex: 1;
      }
      li.group-title {
        cursor: default;
        position: sticky;
        top: 0;
        z-index: 1;
        padding: 4px 8px;
        font-size: 0.8em;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--secondary-text-color);
        background: var(--secondary-background-color, #f3f3f3);
      }
      details.ha-labels {
        margin-top: 8px;
      }
      details.ha-labels summary {
        cursor: pointer;
        color: var(--secondary-text-color);
      }
    `,
  ];

  private _onContext = () => this.requestUpdate();

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener(CONTEXT_EVENT, this._onContext);
    void this._load();
  }

  disconnectedCallback(): void {
    window.removeEventListener(CONTEXT_EVENT, this._onContext);
    super.disconnectedCallback();
  }

  private async _load() {
    const hass = this.hass;
    if (!hass) return;
    const [registries, , watched] = await Promise.all([
      fetchRegistries(hass).catch(() => EMPTY_REGISTRIES),
      loadContext(hass, true),
      fetchWatched(hass).catch(() => []),
    ]);
    this._registries = registries;
    this._watched = watched;
  }

  /** Every chartable entity, sorted; the filtered ones are `_matches`. */
  private _items(): PickItem[] {
    if (!this.hass) return [];
    const ctx = currentContext();
    // "annotated" only where an annotation is: the server's list and those
    // loaded. A watched entity (every one ever annotated is watched, and
    // stays so after its annotations are deleted) is tagged "watched".
    const rank = rankContext(ctx, this.annotated);
    return buildItems(this.hass, this._registries, {
      annotated: new Set(rank.annotated),
      energy: ctx.energy,
      watched: new Set(
        this._watched.filter((w) => w.enabled).map((w) => w.entity_id)
      ),
      recent: rank.recent,
      favourites: rank.favourites,
      consumers: rank.consumers,
      producers: rank.producers,
    });
  }

  private _emitAdd(ids: string[]) {
    const fresh = ids.filter((id) => !this.shown.includes(id));
    if (!fresh.length) return;
    this.dispatchEvent(
      new CustomEvent("add-entities", {
        detail: { ids: fresh },
        bubbles: true,
        composed: true,
      })
    );
    this._ticked = [];
  }

  private _toggle(id: string) {
    if (this.shown.includes(id)) return;
    this._ticked = this._ticked.includes(id)
      ? this._ticked.filter((t) => t !== id)
      : [...this._ticked, id];
  }

  private _key(ev: KeyboardEvent, matches: PickItem[]) {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      const step = ev.key === "ArrowDown" ? 1 : -1;
      this._active = Math.max(
        0,
        Math.min(matches.length - 1, this._active + step)
      );
      void this.updateComplete.then(() =>
        this.renderRoot
          .querySelector("li.active")
          ?.scrollIntoView?.({ block: "nearest" })
      );
    } else if (ev.key === " " && this._active >= 0) {
      ev.preventDefault();
      const item = matches[this._active];
      if (item) this._toggle(item.id);
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      const fresh = matches.filter((i) => !this.shown.includes(i.id));
      if (this._ticked.length) this._emitAdd(this._ticked);
      else if (this._active >= 0 && matches[this._active])
        this._emitAdd([matches[this._active].id]);
      else if (fresh.length === 1) this._emitAdd([fresh[0].id]);
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      this.dispatchEvent(new CustomEvent("close"));
    } else if (ev.key.length === 1) {
      // Typing again: back to the search.
      this._active = -1;
    }
  }

  private _select(
    name: string,
    value: string,
    options: Array<{ id: string; name: string; count: number }>,
    set: (v: string) => void
  ) {
    if (!options.length) return nothing;
    return html`<select
      aria-label=${name}
      class=${value ? "set" : ""}
      @change=${(e: Event) => {
        set((e.target as HTMLSelectElement).value);
        this._active = -1;
      }}
    >
      <option value="" ?selected=${!value}>${name}: all</option>
      ${options.map(
        (o) =>
          html`<option value=${o.id} ?selected=${value === o.id}>
            ${o.name} (${o.count})
          </option>`
      )}
    </select>`;
  }

  render() {
    const all = this._items();
    const usable = filterItems(all, { unavailable: this._unavailable });
    const matches = filterItems(all, {
      text: this._text,
      area: this._area,
      kind: this._kind,
      device: this._device,
      label: this._label,
      unavailable: this._unavailable,
    });
    const f = facets(usable);
    const sets = presets(all).map((p) => ({
      ...p,
      ids: p.ids.filter((id) => !this.shown.includes(id)),
    }));
    const labels = labelGroups(all)
      .map((l) => ({
        ...l,
        ids: l.ids.filter((id) => !this.shown.includes(id)),
      }))
      .filter((l) => l.ids.length);
    const fresh = matches.filter((i) => !this.shown.includes(i.id));
    const areaName = f.areas.find((a) => a.id === this._area)?.name;
    const hidden = all.length - usable.length;
    const active = matches[this._active];
    return html`<input
        class="search"
        type="search"
        placeholder="Search by name, entity id, area or device"
        aria-label="Search entities"
        role="combobox"
        aria-expanded="true"
        aria-controls="entity-list"
        aria-activedescendant=${active ? `pick-${active.id}` : ""}
        autofocus
        .value=${this._text}
        @input=${(e: Event) => {
          this._text = (e.target as HTMLInputElement).value;
          this._active = -1;
        }}
        @keydown=${(e: KeyboardEvent) => this._key(e, matches)}
      />
      ${sets.length
        ? html`<div class="presets" role="group" aria-label="Presets">
            ${sets.map(
              (p) =>
                html`<button
                  class="chip preset"
                  ?disabled=${!p.ids.length}
                  title="Add ${p.ids.length}"
                  @click=${() => this._emitAdd(p.ids)}
                >
                  ${p.name} (${p.ids.length})
                </button>`
            )}
          </div>`
        : nothing}
      ${labels.length
        ? html`<details class="ha-labels" ?open=${labels.length <= 8}>
            <summary>Home Assistant labels (${labels.length})</summary>
            <div class="presets" role="group" aria-label="Labels">
              ${labels.map(
                (l) =>
                  html`<button
                    class="chip open-label"
                    ?disabled=${!l.ids.length}
                    title="Open all ${l.ids.length} with the label ${l.name}"
                    @click=${() => this._emitAdd(l.ids)}
                  >
                    ${l.name}: open all (${l.ids.length})
                  </button>`
              )}
            </div>
          </details>`
        : nothing}
      <div class="filters" role="group" aria-label="Filters">
        ${this._select("Area", this._area, f.areas, (v) => (this._area = v))}
        ${this._select("Type", this._kind, f.kinds, (v) => (this._kind = v))}
        ${this._select(
          "Device",
          this._device,
          f.devices,
          (v) => (this._device = v)
        )}
        ${this._select(
          "Label",
          this._label,
          f.labels,
          (v) => (this._label = v)
        )}
        <label class="muted"
          ><input
            type="checkbox"
            .checked=${this._unavailable}
            @change=${(e: Event) =>
              (this._unavailable = (e.target as HTMLInputElement).checked)}
          />
          Show unavailable${hidden ? ` (${hidden})` : ""}</label
        >
      </div>
      ${(this._area || this._kind) && fresh.length
        ? html`<div class="bulk">
            <button
              class="add-group"
              @click=${() => this._emitAdd(fresh.map((i) => i.id))}
            >
              Add all ${this._kind ? kindName(this._kind).toLowerCase() : ""}
              ${areaName ? `in ${areaName}` : ""} (${fresh.length})
            </button>
          </div>`
        : nothing}
      <ul
        id="entity-list"
        role="listbox"
        aria-multiselectable="true"
        aria-label="Entities"
      >
        ${matches.length
          ? matches.slice(0, 200).map((item, index) => {
              const on = this.shown.includes(item.id);
              const ticked = this._ticked.includes(item.id);
              const heading =
                index === 0 || matches[index - 1].group !== item.group
                  ? html`<li role="presentation" class="group-title">
                      ${groupTitle(item.group)}
                    </li>`
                  : nothing;
              return html`${heading}
                <li
                  id="pick-${item.id}"
                  role="option"
                  class=${index === this._active ? "active" : ""}
                  aria-selected=${ticked ? "true" : "false"}
                  aria-disabled=${on ? "true" : "false"}
                  @click=${() => this._toggle(item.id)}
                  @dblclick=${() => this._emitAdd([item.id])}
                >
                  <!-- The row is the control (an option, selected or not);
                    the box is named too, for any tool that finds it. -->
                  <input
                    type="checkbox"
                    tabindex="-1"
                    aria-hidden="true"
                    aria-label=${item.name}
                    .checked=${ticked || on}
                    ?disabled=${on}
                  />
                  <span class="item">
                    <span>${item.name}</span>
                    <span class="sub"
                      >${[
                        item.id,
                        item.area,
                        item.device,
                        `${kindName(item.kind)}${item.unit ? ` · ${item.unit}` : ""}`,
                        item.available ? null : "unavailable",
                      ]
                        .filter((p) => p)
                        .join(" · ")}</span
                    >
                  </span>
                  ${on
                    ? html`<span class="badge">shown</span>`
                    : item.annotated
                      ? html`<span class="badge">annotated</span>`
                      : item.energy
                        ? html`<span class="badge">energy</span>`
                        : nothing}
                  <annotations-star
                    .hass=${this.hass}
                    entity-id=${item.id}
                  ></annotations-star>
                </li>`;
            })
          : html`<li aria-disabled="true">No entities match.</li>`}
      </ul>
      <div class="actions">
        <button
          class="primary add-ticked"
          ?disabled=${!this._ticked.length}
          @click=${() => this._emitAdd(this._ticked)}
        >
          Add${this._ticked.length ? ` ${this._ticked.length}` : ""}
        </button>
        <button
          class="quiet"
          @click=${() => this.dispatchEvent(new CustomEvent("close"))}
        >
          Close
        </button>
        ${this._ticked.length
          ? html`<button
              class="quiet untick-all"
              @click=${() => (this._ticked = [])}
            >
              Untick all
            </button>`
          : nothing}
        ${this.shown.length
          ? html`<button
              class="quiet clear-charts"
              title="Take every chart away"
              @click=${() =>
                this.dispatchEvent(new CustomEvent("clear-charts"))}
            >
              Clear charts (${this.shown.length})
            </button>`
          : nothing}
        <span class="spacer"></span>
        <span class="muted"
          >${matches.length} of ${usable.length} · ↑ ↓ move, Space ticks, Enter
          adds</span
        >
      </div>`;
  }
}

if (!customElements.get("annotations-entity-picker")) {
  customElements.define("annotations-entity-picker", EntityPicker);
}
