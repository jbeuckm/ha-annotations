import { LitElement, css, html, nothing } from "lit";
import { openQuickAnnotate } from "./components/quick-annotate";
import { entityName } from "./lib/format";
import type { HassLike } from "./lib/types";

export const FEATURE_TYPE = "annotations-annotate-feature";
export const ANNOTATE_CARD = "annotations-annotate-card";

interface FeatureConfig {
  type: string;
  /** A label to start with, e.g. "shower". */
  label?: string;
}

/** A tile card feature: an Annotate button under any entity's tile. It
 * opens a small dialog to annotate that entity (now, its last change or a
 * time range). Home Assistant gives it `hass` and `context` (the tile's
 * entity_id). */
export class AnnotateFeature extends LitElement {
  static properties = {
    hass: { attribute: false },
    context: { attribute: false },
    _config: { state: true },
  };

  declare hass?: HassLike;
  declare context?: { entity_id?: string };
  declare _config?: FeatureConfig;

  static getStubConfig(): FeatureConfig {
    return { type: `custom:${FEATURE_TYPE}` };
  }

  setConfig(config: FeatureConfig): void {
    if (!config) throw new Error("Invalid configuration");
    this._config = config;
  }

  static styles = css`
    :host {
      display: block;
      height: var(--feature-height, 42px);
    }
    button {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font: inherit;
      font-weight: 500;
      color: var(--primary-text-color);
      background: color-mix(
        in srgb,
        var(--feature-color, var(--primary-color, #03a9f4)) 20%,
        transparent
      );
      border: none;
      border-radius: var(--feature-border-radius, 12px);
      cursor: pointer;
      touch-action: manipulation;
    }
    button:focus-visible {
      outline: 2px solid var(--feature-color, var(--primary-color, #03a9f4));
    }
    ha-icon {
      --mdc-icon-size: 20px;
    }
  `;

  private _open(ev: Event) {
    // The tile itself would open more-info.
    ev.stopPropagation();
    if (!this.hass) return;
    openQuickAnnotate(
      this.hass,
      this.context?.entity_id ?? null,
      this._config?.label ?? ""
    );
  }

  render() {
    const id = this.context?.entity_id;
    const name = this.hass && id ? entityName(this.hass, id) : "";
    return html`<button
      aria-label=${name ? `Annotate ${name}` : "Annotate"}
      @click=${this._open}
    >
      <ha-icon icon="mdi:tag-plus-outline"></ha-icon>
      Annotate
    </button>`;
  }
}

interface CardConfig {
  type: string;
  /** The entity to annotate; none for a general annotation. */
  entity?: string;
  name?: string;
  icon?: string;
  /** A label to start with. */
  label?: string;
}

/** A compact card: one Annotate button for an entity (or a general
 * annotation), usable on any dashboard. */
export class AnnotateCard extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
  };

  declare hass?: HassLike;
  declare _config?: CardConfig;

  static getStubConfig(): CardConfig {
    return { type: `custom:${ANNOTATE_CARD}` };
  }

  setConfig(config: CardConfig): void {
    if (!config) throw new Error("Invalid configuration");
    if (config.entity && typeof config.entity !== "string")
      throw new Error("entity must be an entity id");
    this._config = config;
  }

  getCardSize(): number {
    return 1;
  }

  getGridOptions() {
    return { columns: 6, rows: 1, min_columns: 3, min_rows: 1 };
  }

  static styles = css`
    ha-card {
      height: 100%;
      box-sizing: border-box;
    }
    button {
      width: 100%;
      height: 100%;
      min-height: 56px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 16px;
      font: inherit;
      color: var(--primary-text-color);
      background: none;
      border: none;
      border-radius: var(--ha-card-border-radius, 12px);
      cursor: pointer;
      text-align: left;
    }
    button:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
    }
    ha-icon {
      color: var(--primary-color, #03a9f4);
    }
    .what {
      display: grid;
    }
    .sub {
      font-size: 0.85em;
      color: var(--secondary-text-color);
    }
  `;

  render() {
    const hass = this.hass;
    const config = this._config;
    if (!hass || !config) return nothing;
    const entity = config.entity ?? null;
    const name =
      config.name ?? (entity ? entityName(hass, entity) : "Something happened");
    return html`<ha-card>
      <button
        aria-label="Annotate ${name}"
        @click=${() => openQuickAnnotate(hass, entity, config.label ?? "")}
      >
        <ha-icon icon=${config.icon ?? "mdi:tag-plus-outline"}></ha-icon>
        <span class="what"
          ><span>${name}</span
          ><span class="sub"
            >${entity ? "Annotate" : "Add a general annotation"}</span
          ></span
        >
      </button>
    </ha-card>`;
  }
}

if (!customElements.get(FEATURE_TYPE))
  customElements.define(FEATURE_TYPE, AnnotateFeature);
if (!customElements.get(ANNOTATE_CARD))
  customElements.define(ANNOTATE_CARD, AnnotateCard);

/** Register the tile feature and the card with Home Assistant's pickers:
 * `window.customCardFeatures` entries take `isSupported(hass, context)`
 * (current frontend) and `supported(stateObj)` (older ones). */
export function register(target: Record<string, unknown> = window as never) {
  const features = (target.customCardFeatures ??= []) as Array<
    Record<string, unknown>
  >;
  if (!features.some((f) => f.type === FEATURE_TYPE)) {
    features.push({
      type: FEATURE_TYPE,
      name: "Annotate",
      configurable: false,
      isSupported: (_hass: unknown, context?: { entity_id?: string }) =>
        Boolean(context?.entity_id),
      supported: (stateObj?: unknown) => Boolean(stateObj),
    });
  }
  const cards = (target.customCards ??= []) as Array<Record<string, unknown>>;
  if (!cards.some((c) => c.type === ANNOTATE_CARD)) {
    cards.push({
      type: ANNOTATE_CARD,
      name: "Annotate button",
      description:
        "One button to annotate an entity (or add a general annotation) from any dashboard.",
    });
  }
}

register();
