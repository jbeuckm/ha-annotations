import { LitElement, css, html, nothing } from "lit";
import {
  CHANGED_EVENT,
  answerPending,
  dismissPending,
  fetchOptions,
  fetchPending,
  setOptions,
} from "../lib/api";
import { dateText, clockSpan, timeOpts } from "../lib/axis";
import { guessReasons } from "../lib/format";
import type { HassLike, PendingChange } from "../lib/types";
import { buttonStyles } from "./shared-styles";

/** "What was that?": detected changes waiting for an answer. Answering
 * creates the annotation; dismissing drops the prompt. */
export class AnnotationsPrompts extends LitElement {
  static properties = {
    hass: { attribute: false },
    _items: { state: true },
    _busy: { state: true },
    _error: { state: true },
    _on: { state: true },
  };

  declare hass?: HassLike;
  declare _items: PendingChange[] | null;
  declare _busy: Set<string>;
  declare _error: string;
  /** Whether "What was that?" is turned on; null until known. */
  declare _on: boolean | null;
  private _started = false;
  private _unsubscribe?: () => void;

  constructor() {
    super();
    this._items = null;
    this._busy = new Set();
    this._error = "";
    this._on = null;
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
      }
      .item {
        padding: 12px 16px;
        border-bottom: 1px solid var(--divider-color, #eee);
      }
      .what {
        font-weight: 500;
      }
      .guess {
        margin: 4px 0;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin-top: 6px;
      }
      .empty {
        padding: 16px;
      }
      input {
        width: 10em;
      }
    `,
  ];

  connectedCallback(): void {
    super.connectedCallback();
    this._started = false;
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubscribe?.();
  }

  protected updated(): void {
    if (this.hass && !this._started) {
      this._started = true;
      void this.refresh();
      const subscribe = this.hass.connection.subscribeEvents;
      if (subscribe) {
        subscribe
          .call(this.hass.connection, () => void this.refresh(), CHANGED_EVENT)
          .then((unsub) => (this._unsubscribe = unsub))
          .catch(() => undefined);
      }
    }
  }

  async refresh(): Promise<void> {
    if (!this.hass) return;
    const options = await fetchOptions(this.hass).catch(() => null);
    this._on = options ? options.detect : null;
    try {
      this._items = await fetchPending(this.hass);
      this._error = "";
    } catch (err) {
      this._items = this._items ?? [];
      this._error = (err as { message?: string })?.message ?? String(err);
    }
    this.dispatchEvent(
      new CustomEvent("pending-count", {
        detail: { count: this._items.length },
        bubbles: true,
        composed: true,
      })
    );
  }

  private async _act(id: string, action: () => Promise<unknown>) {
    this._busy = new Set(this._busy).add(id);
    try {
      await action();
      this._items = (this._items ?? []).filter((i) => i.id !== id);
      this._error = "";
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    } finally {
      const busy = new Set(this._busy);
      busy.delete(id);
      this._busy = busy;
    }
  }

  answer(id: string, label: string): Promise<void> {
    if (!this.hass || !label.trim()) return Promise.resolve();
    return this._act(id, () => answerPending(this.hass!, id, label));
  }

  dismiss(id: string): Promise<void> {
    if (!this.hass) return Promise.resolve();
    return this._act(id, () => dismissPending(this.hass!, id));
  }

  private _renderItem(item: PendingChange) {
    const busy = this._busy.has(item.id);
    const best = item.suggestions[0];
    return html`<div class="item" data-id=${item.id}>
      <div class="what">${this._what(item)}</div>
      ${best && best.confidence >= 0.1
        ? html`<div class="guess muted">
            Looks like:
            ${item.suggestions
              .map(
                (s) =>
                  `${s.source === "typical" ? "maybe " : ""}${s.label} (${Math.round(
                    s.confidence * 100
                  )}%)`
              )
              .join(", ")}
            ${guessReasons(item.suggestions).map(
              (why) => html`<div class="why">${why}</div>`
            )}
          </div>`
        : nothing}
      <div class="chips">
        ${item.labels.length
          ? html`<span class="muted">Label as:</span>`
          : nothing}
        ${item.labels.map(
          (label) =>
            html`<button
              class="chip"
              ?disabled=${busy}
              @click=${() => this.answer(item.id, label)}
            >
              ${label}
            </button>`
        )}
        <input
          aria-label="What was it?"
          placeholder="What was it?"
          ?disabled=${busy}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === "Enter")
              void this.answer(item.id, (e.target as HTMLInputElement).value);
          }}
        />
        <button
          class="quiet dismiss"
          ?disabled=${busy}
          @click=${() => this.dismiss(item.id)}
        >
          Dismiss
        </button>
      </div>
    </div>`;
  }

  /** "12 ft³ on Gas meter · Tue, Dec 8, 7:56–8:05 PM", in the user's own
   * 12/24 h, like the charts. */
  private _what(item: PendingChange): string {
    if (!this.hass || !item.what) return item.description;
    const opts = timeOpts(this.hass);
    return `${item.what} · ${dateText(item.start, opts)}, ${clockSpan(
      item.start,
      item.end,
      opts
    )}`;
  }

  async turnOn(): Promise<void> {
    if (!this.hass) return;
    const options = await setOptions(this.hass, { detect: true });
    this._on = options.detect;
    void this.refresh();
  }

  render() {
    if (this._items === null)
      return html`<div class="empty muted">Loading…</div>`;
    if (this._on === false) {
      const admin = this.hass?.user?.is_admin !== false;
      return html`<div class="empty off">
        <p>
          <strong>“What was that?” is off.</strong> Nothing is queued here while
          it is off, and you are never asked. Turn it on to have changes on the
          entities you have annotated collected here (and, if you choose phones
          in the options, sent as notifications).
        </p>
        ${admin
          ? html`<button class="turn-on" @click=${() => this.turnOn()}>
              Turn on “What was that?”
            </button>`
          : html`<p class="muted">An administrator can turn it on.</p>`}
      </div>`;
    }
    return html`${this._error
      ? html`<div class="empty error" role="alert">${this._error}</div>`
      : nothing}
    ${this._items.length
      ? this._items.map((item) => this._renderItem(item))
      : html`<div class="empty muted">
          Nothing to answer. Changes on entities you have annotated show up here
          (turn this on or off in the integration's options).
        </div>`}`;
  }
}

if (!customElements.get("annotations-prompts")) {
  customElements.define("annotations-prompts", AnnotationsPrompts);
}
