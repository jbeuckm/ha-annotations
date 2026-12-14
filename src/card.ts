import { LitElement, css, html } from "lit";
import "./components/annotations-timeline";
import { colorScheme } from "./lib/format";
import { RECALLED_EVENT, recall, withRecalled } from "./lib/recall";
import { parseHeight } from "./lib/heights";
import type { HassLike } from "./lib/types";

interface CardConfig {
  type: string;
  title?: string;
  entities?: string[];
  hours_to_show?: number;
  /** Each chart's height: S, M, L, XL or px. A height chosen on a chart
   * (its menu or the bar under it) wins, per entity. */
  chart_height?: string | number;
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
    if (
      config.chart_height !== undefined &&
      parseHeight(config.chart_height) === null
    ) {
      throw new Error("chart_height must be S, M, L, XL or a number of px");
    }
    this._config = config;
  }

  getCardSize(): number {
    // Each chart is about three rows (50 px each) tall with its axes.
    const plot = parseHeight(this._config?.chart_height) ?? 76;
    const rows = Math.max(3, Math.ceil((plot + 70) / 50));
    return 2 + (this._config?.entities?.length ?? 2) * rows;
  }

  protected willUpdate(): void {
    this.style.colorScheme = colorScheme(this.hass);
    if (this.hass) void recall(this.hass, this._config?.entities ?? []);
  }

  private _recalled = () => this.requestUpdate();

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener(RECALLED_EVENT, this._recalled);
  }

  disconnectedCallback(): void {
    window.removeEventListener(RECALLED_EVENT, this._recalled);
    super.disconnectedCallback();
  }

  render() {
    return html`<ha-card>
      ${this._config?.title
        ? html`<div class="header">${this._config.title}</div>`
        : ""}
      <annotations-timeline
        .hass=${withRecalled(this.hass)}
        .entities=${this._config?.entities?.length
          ? this._config.entities
          : null}
        .hours=${this._config?.hours_to_show ?? 24}
        .chartHeight=${parseHeight(this._config?.chart_height)}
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
