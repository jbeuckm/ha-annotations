import { LitElement, css, html, nothing } from "lit";
import {
  EVENTS_CHANGED,
  fetchEvents,
  fetchLabels,
  fetchNotes,
  ignoreEvent,
  labelEvent,
} from "../lib/api";
import { eventAmounts, formatSpan } from "../lib/format";
import { mergeLabels } from "../lib/labels";
import type { ActivityEvent, HassLike } from "../lib/types";
import "./event-chart";

const LABEL_HISTORY_DAYS = 90;

/** Unlabelled events, each with a mini chart, label chips and Ignore. */
export class ActivityInbox extends LitElement {
  static properties = {
    hass: { attribute: false },
    limit: { type: Number },
    _events: { state: true },
    _labels: { state: true },
    _busy: { state: true },
    _error: { state: true },
    _drafts: { state: true },
  };

  declare hass?: HassLike;
  declare limit: number;
  declare _events: ActivityEvent[] | null;
  declare _labels: string[];
  declare _busy: Set<string>;
  declare _error: string;
  declare _drafts: Record<string, string>;

  private _unsubscribe?: () => void;
  private _started = false;

  constructor() {
    super();
    this.limit = 20;
    this._events = null;
    this._labels = [];
    this._busy = new Set();
    this._error = "";
    this._drafts = {};
  }

  static styles = css`
    :host {
      display: block;
    }
    .empty,
    .error {
      padding: 16px;
      color: var(--secondary-text-color);
    }
    .error {
      color: var(--error-color, #db4437);
    }
    .event {
      padding: 12px 16px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
    }
    .event:last-child {
      border-bottom: 0;
    }
    .when {
      font-weight: 500;
    }
    .amounts {
      color: var(--secondary-text-color);
      font-size: 0.9em;
      margin: 2px 0 6px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
      align-items: center;
    }
    button {
      font: inherit;
      cursor: pointer;
      border-radius: 16px;
      border: 1px solid var(--divider-color, #ccc);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      padding: 4px 12px;
    }
    button.chip:hover,
    button.chip:focus-visible {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    button.ignore {
      border-color: transparent;
      color: var(--secondary-text-color);
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
    input {
      font: inherit;
      padding: 4px 10px;
      border-radius: 16px;
      border: 1px solid var(--divider-color, #ccc);
      background: transparent;
      color: var(--primary-text-color);
      min-width: 0;
      width: 9em;
    }
  `;

  connectedCallback(): void {
    super.connectedCallback();
    this._started = false;
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubscribe?.();
    this._unsubscribe = undefined;
  }

  protected updated(): void {
    if (this.hass && !this._started) {
      this._started = true;
      void this.refresh();
      void this._subscribe();
    }
  }

  private async _subscribe(): Promise<void> {
    const subscribe = this.hass?.connection.subscribeEvents;
    if (!subscribe) return;
    try {
      this._unsubscribe = await subscribe.call(
        this.hass!.connection,
        () => void this.refresh(),
        EVENTS_CHANGED
      );
    } catch {
      // Non-admin users cannot subscribe to custom events; refresh on action.
    }
  }

  async refresh(): Promise<void> {
    if (!this.hass) return;
    try {
      const now = Date.now();
      const [events, own, notes] = await Promise.all([
        fetchEvents(this.hass, "new", this.limit),
        fetchLabels(this.hass),
        fetchNotes(
          this.hass,
          new Date(now - LABEL_HISTORY_DAYS * 86_400_000),
          new Date(now)
        ),
      ]);
      this._events = events;
      this._labels = mergeLabels(own, notes);
      this._error = "";
    } catch (err) {
      this._error = err instanceof Error ? err.message : String(err);
      this._events = this._events ?? [];
    }
  }

  private async _act(eventId: string, action: () => Promise<unknown>) {
    this._busy = new Set(this._busy).add(eventId);
    try {
      await action();
      this._events = (this._events ?? []).filter((e) => e.id !== eventId);
      const { [eventId]: _dropped, ...rest } = this._drafts;
      this._drafts = rest;
      this._error = "";
    } catch (err) {
      const message =
        (err as { message?: string })?.message ?? String(err ?? "Failed");
      this._error = message;
    } finally {
      const busy = new Set(this._busy);
      busy.delete(eventId);
      this._busy = busy;
    }
  }

  label(eventId: string, label: string): Promise<void> {
    const clean = label.trim();
    if (!clean || !this.hass) return Promise.resolve();
    return this._act(eventId, () => labelEvent(this.hass!, eventId, clean));
  }

  ignore(eventId: string): Promise<void> {
    if (!this.hass) return Promise.resolve();
    return this._act(eventId, () => ignoreEvent(this.hass!, eventId));
  }

  private _onKey(ev: KeyboardEvent, eventId: string) {
    if (ev.key !== "Enter") return;
    void this.label(eventId, (ev.target as HTMLInputElement).value);
  }

  private _renderEvent(event: ActivityEvent) {
    const hass = this.hass!;
    const busy = this._busy.has(event.id);
    const meters = Object.keys(event.meters).sort();
    return html`<div class="event" data-event-id=${event.id}>
      <div class="when">
        ${formatSpan(
          event.start,
          event.end,
          hass.locale?.language,
          hass.config?.time_zone
        )}
      </div>
      <div class="amounts">${eventAmounts(hass, event).join(" · ")}</div>
      ${meters.map(
        (entityId) =>
          html`<household-activity-event-chart
            .hass=${hass}
            .event=${event}
            entity-id=${entityId}
          ></household-activity-event-chart>`
      )}
      <div class="chips">
        ${this._labels.map(
          (label) =>
            html`<button
              class="chip"
              ?disabled=${busy}
              @click=${() => this.label(event.id, label)}
            >
              ${label}
            </button>`
        )}
        <input
          aria-label="New label"
          placeholder="New label…"
          .value=${this._drafts[event.id] ?? ""}
          ?disabled=${busy}
          @input=${(ev: Event) => {
            this._drafts = {
              ...this._drafts,
              [event.id]: (ev.target as HTMLInputElement).value,
            };
          }}
          @keydown=${(ev: KeyboardEvent) => this._onKey(ev, event.id)}
        />
        <button
          class="ignore"
          ?disabled=${busy}
          @click=${() => this.ignore(event.id)}
        >
          Ignore
        </button>
      </div>
    </div>`;
  }

  render() {
    if (this._events === null) {
      return html`<div class="empty">Loading…</div>`;
    }
    return html`${this._error
      ? html`<div class="error" role="alert">${this._error}</div>`
      : nothing}
    ${this._events.length
      ? this._events.map((event) => this._renderEvent(event))
      : html`<div class="empty">
          Nothing to label. New usage shows up here.
        </div>`}`;
  }
}

if (!customElements.get("household-activity-inbox")) {
  customElements.define("household-activity-inbox", ActivityInbox);
}
