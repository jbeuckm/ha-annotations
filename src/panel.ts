import { LitElement, css, html } from "lit";
import "./components/activity-inbox";
import "./components/activity-timeline";
import type { HassLike } from "./lib/types";

type Tab = "inbox" | "timeline";

/** The sidebar panel: Inbox and Timeline tabs. */
export class HouseholdActivityPanel extends LitElement {
  static properties = {
    hass: { attribute: false },
    narrow: { type: Boolean },
    _tab: { state: true },
  };

  declare hass?: HassLike;
  declare narrow: boolean;
  declare _tab: Tab;

  constructor() {
    super();
    this.narrow = false;
    this._tab = "inbox";
  }

  static styles = css`
    :host {
      display: block;
      background: var(--primary-background-color);
      min-height: 100vh;
      color: var(--primary-text-color);
    }
    header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 0 16px;
      height: 56px;
      background: var(--app-header-background-color, var(--primary-color));
      color: var(--app-header-text-color, #fff);
    }
    h1 {
      font-size: 20px;
      font-weight: 400;
      margin: 0;
    }
    [role="tablist"] {
      display: flex;
      gap: 4px;
      margin-left: auto;
    }
    [role="tab"] {
      font: inherit;
      background: none;
      border: 0;
      color: inherit;
      opacity: 0.75;
      padding: 8px 12px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
    }
    [role="tab"][aria-selected="true"] {
      opacity: 1;
      border-bottom-color: currentColor;
    }
    main {
      max-width: 960px;
      margin: 16px auto;
      background: var(--card-background-color, #fff);
      border-radius: var(--ha-card-border-radius, 12px);
      overflow: hidden;
    }
  `;

  private _tabButton(tab: Tab, label: string) {
    return html`<button
      role="tab"
      aria-selected=${this._tab === tab ? "true" : "false"}
      @click=${() => (this._tab = tab)}
    >
      ${label}
    </button>`;
  }

  render() {
    return html`<header>
        <h1>Activity</h1>
        <div role="tablist">
          ${this._tabButton("inbox", "Inbox")}
          ${this._tabButton("timeline", "Timeline")}
        </div>
      </header>
      <main>
        ${this._tab === "inbox"
          ? html`<household-activity-inbox
              .hass=${this.hass}
              .limit=${50}
            ></household-activity-inbox>`
          : html`<household-activity-timeline
              .hass=${this.hass}
            ></household-activity-timeline>`}
      </main>`;
  }
}

if (!customElements.get("household-activity-panel")) {
  customElements.define("household-activity-panel", HouseholdActivityPanel);
}
