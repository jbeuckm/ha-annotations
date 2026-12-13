import { LitElement, css, html } from "lit";
import {
  CONTEXT_EVENT,
  canEdit,
  currentContext,
  loadContext,
  toggleFavourite,
} from "../lib/entity-context";
import { entityName } from "../lib/format";
import type { HassLike } from "../lib/types";

/** ☆ / ★: star an entity as a favourite, kept on the server so it follows
 * the user to every browser. Favourites come first wherever entities are
 * chosen. Only an administrator can change them. */
export class StarButton extends LitElement {
  static properties = {
    hass: { attribute: false },
    entityId: { attribute: "entity-id" },
    _error: { state: true },
  };

  declare hass?: HassLike;
  declare entityId: string;
  declare _error: string;

  constructor() {
    super();
    this.entityId = "";
    this._error = "";
  }

  static styles = css`
    :host {
      display: inline-flex;
    }
    button {
      font: inherit;
      font-size: 1.1em;
      line-height: 1;
      background: none;
      border: none;
      padding: 2px 4px;
      min-width: 28px;
      min-height: 28px;
      border-radius: 6px;
      cursor: pointer;
      color: var(--secondary-text-color);
    }
    button[aria-pressed="true"] {
      color: var(--accent-color, #ff9800);
    }
    @media (max-width: 600px) {
      button {
        min-width: 44px;
        min-height: 44px;
      }
    }
    button:hover:not(:disabled) {
      background: var(--secondary-background-color, #eee);
    }
    button:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
    }
    button:disabled {
      cursor: default;
      opacity: 0.6;
    }
  `;

  private _onContext = () => this.requestUpdate();

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener(CONTEXT_EVENT, this._onContext);
    if (this.hass) void loadContext(this.hass);
  }

  disconnectedCallback(): void {
    window.removeEventListener(CONTEXT_EVENT, this._onContext);
    super.disconnectedCallback();
  }

  get on(): boolean {
    return currentContext().favourites.includes(this.entityId);
  }

  async toggle(): Promise<void> {
    if (!this.hass || !this.entityId || !canEdit(this.hass)) return;
    try {
      await toggleFavourite(this.hass, this.entityId, !this.on);
      this._error = "";
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    }
  }

  render() {
    const on = this.on;
    const name = this.hass ? entityName(this.hass, this.entityId) : "";
    const admin = canEdit(this.hass);
    const title = !admin
      ? on
        ? `${name} is a favourite (only an administrator can change favourites)`
        : "Only an administrator can change favourites"
      : this._error
        ? `Couldn't change: ${this._error}`
        : on
          ? `Remove ${name} from favourites`
          : `Add ${name} to favourites`;
    return html`<button
      type="button"
      class="star"
      aria-pressed=${on ? "true" : "false"}
      aria-label=${on ? `Favourite: ${name}` : `Add ${name} to favourites`}
      title=${title}
      ?disabled=${!admin}
      @click=${(ev: Event) => {
        ev.stopPropagation();
        void this.toggle();
      }}
    >
      ${on ? "★" : "☆"}
    </button>`;
  }
}

if (!customElements.get("annotations-star")) {
  customElements.define("annotations-star", StarButton);
}
