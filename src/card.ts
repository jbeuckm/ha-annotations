import { LitElement, css, html } from "lit";
import "./components/activity-inbox";
import type { HassLike } from "./lib/types";

interface CardConfig {
  type: string;
  title?: string;
  limit?: number;
}

/** Lovelace card: the inbox, for a dashboard. */
export class HouseholdActivityInboxCard extends LitElement {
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
    return { type: "custom:household-activity-inbox-card" };
  }

  setConfig(config: CardConfig): void {
    if (!config) throw new Error("Invalid configuration");
    this._config = config;
  }

  getCardSize(): number {
    return 4;
  }

  render() {
    return html`<ha-card>
      <div class="header">${this._config?.title ?? "What was that?"}</div>
      <household-activity-inbox
        .hass=${this.hass}
        .limit=${this._config?.limit ?? 5}
      ></household-activity-inbox>
    </ha-card>`;
  }
}

if (!customElements.get("household-activity-inbox-card")) {
  customElements.define(
    "household-activity-inbox-card",
    HouseholdActivityInboxCard
  );
}

const registry = window as unknown as {
  customCards?: Array<Record<string, unknown>>;
};
registry.customCards = registry.customCards ?? [];
if (
  !registry.customCards.some((c) => c.type === "household-activity-inbox-card")
) {
  registry.customCards.push({
    type: "household-activity-inbox-card",
    name: "Household Activity inbox",
    description: "Label recent usage events with one tap.",
  });
}
