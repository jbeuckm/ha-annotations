import { LitElement, css, html } from "lit";
import "./components/annotations-timeline";
import { colorScheme } from "./lib/format";
import type { HassLike } from "./lib/types";

interface CardConfig {
  type: string;
  title?: string;
  entities?: string[];
  hours_to_show?: number;
}

/** Lovelace card: the timeline for chosen entities, with drag-to-annotate.
 * Without `entities` it plots whatever has annotations in view. */
export class AnnotationsCard extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
  };

  declare hass?: HassLike;
  declare _config: CardConfig;

  static styles = css`
    .header {
      padding: 16px 16px 0;
      font-size: 1.2em;
    }
  `;

  static getStubConfig(): CardConfig {
    return { type: "custom:annotations-card", hours_to_show: 24 };
  }

  setConfig(config: CardConfig): void {
    if (!config) throw new Error("Invalid configuration");
    if (config.entities && !Array.isArray(config.entities)) {
      throw new Error("entities must be a list of entity ids");
    }
    this._config = config;
  }

  getCardSize(): number {
    // Each chart is about three rows tall with its axes.
    return 2 + (this._config?.entities?.length ?? 2) * 3;
  }

  protected willUpdate(): void {
    this.style.colorScheme = colorScheme(this.hass);
  }

  render() {
    return html`<ha-card>
      ${this._config?.title
        ? html`<div class="header">${this._config.title}</div>`
        : ""}
      <annotations-timeline
        .hass=${this.hass}
        .entities=${this._config?.entities?.length
          ? this._config.entities
          : null}
        .hours=${this._config?.hours_to_show ?? 24}
      ></annotations-timeline>
    </ha-card>`;
  }
}

if (!customElements.get("annotations-card")) {
  customElements.define("annotations-card", AnnotationsCard);
}

const registry = window as unknown as {
  customCards?: Array<Record<string, unknown>>;
};
registry.customCards = registry.customCards ?? [];
if (!registry.customCards.some((c) => c.type === "annotations-card")) {
  registry.customCards.push({
    type: "annotations-card",
    name: "Annotations",
    description: "History with annotations as bands; drag to annotate.",
  });
}
