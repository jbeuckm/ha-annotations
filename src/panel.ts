import { LitElement, css, html, nothing } from "lit";
import "./components/annotations-list";
import "./components/annotations-prompts";
import "./components/annotations-settings";
import "./components/annotations-library";
import "./components/annotations-totals";
import "./components/annotations-timeline";
import type { AnnotationsTimeline } from "./components/annotations-timeline";
import { colorScheme } from "./lib/format";
import { RECALLED_EVENT, recall, withRecalled } from "./lib/recall";
import {
  CHANGED_EVENT,
  fetchOptions,
  fetchPending,
  listAnnotations,
  syncDatapoints,
} from "./lib/api";
import { HOUR } from "./lib/timeline";
import { parseDeepLink } from "./lib/deeplink";
import type { Annotation, HassLike } from "./lib/types";

type Tab = "timeline" | "prompts" | "list" | "library" | "totals" | "settings";

/** Whether the "What was that?" tab shows while prompts are off (with
 * nothing waiting). The one place this is decided: the owner may want it
 * shown, as a way in to turning prompts on. Whether prompts are on by
 * default is the integration's DEFAULT_DETECT (const.py). */
export const SHOW_QUEUE_TAB_WHEN_OFF = false;

/** In the order of the jobs: look and annotate, find, add up, what's been
 * learned, the optional prompts, then settings. "What was that?" is left out
 * while prompts are off and none are waiting; Settings turns them on. */
const TABS: [Tab, string][] = [
  ["timeline", "Timeline"],
  ["list", "List"],
  ["totals", "Totals"],
  ["library", "Library"],
  ["prompts", "What was that?"],
  ["settings", "Settings"],
];

/** The sidebar panel. Opens on the timeline graph. */
export class AnnotationsPanel extends LitElement {
  static properties = {
    hass: { attribute: false },
    narrow: { type: Boolean },
    route: { attribute: false },
    _tab: { state: true },
    _pending: { state: true },
    _promptsOn: { state: true },
  };

  declare hass?: HassLike;
  declare narrow: boolean;
  /** Home Assistant's route for the panel; it changes on navigation. */
  declare route?: { path?: string };
  declare _tab: Tab;
  declare _pending: number;
  /** Whether "What was that?" prompts are on; null until known. */
  declare _promptsOn: boolean | null;

  constructor() {
    super();
    this.narrow = false;
    this._tab = "timeline";
    this._pending = 0;
    this._promptsOn = null;
  }

  /** The tabs shown: "What was that?" only while prompts are on, or while
   * some are still waiting from when they were. */
  get tabs(): [Tab, string][] {
    const prompts =
      this._promptsOn === true ||
      this._pending > 0 ||
      (SHOW_QUEUE_TAB_WHEN_OFF && this._promptsOn === false);
    return TABS.filter(([t]) => t !== "prompts" || prompts);
  }

  private _optionsRead = false;
  private _unsubscribe?: () => void;
  private async _readOptions(): Promise<void> {
    if (!this.hass) return;
    const options = await fetchOptions(this.hass).catch(() => null);
    this._promptsOn = options?.detect ?? null;
    await this._readPending();
    // New prompts (a scan, an answer elsewhere) update the count.
    const subscribe = this.hass.connection.subscribeEvents;
    if (subscribe && !this._unsubscribe)
      subscribe
        .call(
          this.hass.connection,
          (ev: unknown) => {
            const action = (ev as { data?: { action?: string } })?.data?.action;
            if (action === "pending") void this._readPending();
          },
          CHANGED_EVENT
        )
        .then((unsub) => (this._unsubscribe = unsub))
        .catch(() => undefined);
  }

  private _pendingReads = 0;
  private async _readPending(): Promise<void> {
    if (!this.hass) return;
    // Each answer of "Label all" fires an event: only the latest read
    // counts, not one that started earlier and returned later.
    const ask = ++this._pendingReads;
    const pending = await fetchPending(this.hass).catch(() => null);
    if (pending && ask === this._pendingReads) this._pending = pending.length;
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
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
      padding: 0 16px;
      min-height: 56px;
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
      gap: 2px;
      margin-left: auto;
      overflow-x: auto;
    }
    [role="tab"] {
      font: inherit;
      background: none;
      border: 0;
      color: inherit;
      opacity: 0.75;
      padding: 8px 10px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
      white-space: nowrap;
    }
    [role="tab"][aria-selected="true"] {
      opacity: 1;
      border-bottom-color: currentColor;
    }
    .queue {
      font: inherit;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      border-radius: 16px;
      padding: 4px 12px;
      min-height: 32px;
      cursor: pointer;
      background: var(--accent-color, #ff9800);
      color: #fff;
      font-weight: 500;
    }
    .queue .count {
      font-variant-numeric: tabular-nums;
    }
    .badge {
      display: inline-block;
      min-width: 1.4em;
      padding: 0 4px;
      border-radius: 10px;
      background: var(--accent-color, #ff9800);
      color: #fff;
      font-size: 0.8em;
      text-align: center;
    }
    /* A phone: the six tabs fit on one line (none cut off at the edge). */
    @media (max-width: 480px) {
      header {
        padding: 0 4px;
      }
      [role="tablist"] {
        margin-left: 0;
        width: 100%;
        justify-content: space-between;
        overflow-x: visible;
      }
      [role="tab"] {
        padding: 8px 4px;
        min-height: 44px;
        font-size: 0.92em;
      }
    }
    main {
      max-width: 1200px;
      margin: 16px auto;
      background: var(--card-background-color, #fff);
      border-radius: var(--ha-card-border-radius, 12px);
      /* Clipped to the rounded corners, but not a scroll box: the
       * timeline's toolbar stays in view while the page scrolls. */
      overflow: clip;
    }
  `;

  private _synced = false;

  protected willUpdate(): void {
    this.style.colorScheme = colorScheme(this.hass);
    if (this.hass) void recall(this.hass);
  }

  private _recalled = () => this.requestUpdate();

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener(RECALLED_EVENT, this._recalled);
  }

  disconnectedCallback(): void {
    window.removeEventListener(RECALLED_EVENT, this._recalled);
    this._unsubscribe?.();
    this._unsubscribe = undefined;
    this._optionsRead = false;
    super.disconnectedCallback();
  }

  /** A link such as `/annotations?entity=sensor.gas_meter&start=-1h&new=1`:
   * open the timeline focused on it, zoomed to the span, with the editor
   * filled in when `new=1`. The query is then dropped from the address, so
   * a reload doesn't open the editor again. */
  private _link = "";
  private async _openLink(): Promise<void> {
    const search = window.location.search;
    if (!search) {
      this._link = "";
      return;
    }
    if (search === this._link) return;
    this._link = search;
    const link = parseDeepLink(search, Date.now());
    if (!link) return;
    this._tab = "timeline";
    await this.updateComplete;
    const timeline = this.renderRoot.querySelector(
      "annotations-timeline"
    ) as AnnotationsTimeline | null;
    if (!timeline) return;
    try {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.hash
      );
    } catch {
      // The query stays in the address.
    }
    if (link.annotation && this.hass) {
      // `annotation=<id>`: open the panel focused on that annotation.
      const [found] = await listAnnotations(this.hass, {
        annotation_id: link.annotation,
      }).catch(() => []);
      if (found) await this._show(found);
      return;
    }
    timeline.openLink(link);
  }

  protected updated(): void {
    void this._openLink();
    if (this.hass && !this._optionsRead) {
      this._optionsRead = true;
      void this._readOptions();
    }
    // Hidden while selected (prompts turned off elsewhere): back to Timeline.
    if (!this.tabs.some(([t]) => t === this._tab)) this._tab = "timeline";
    // Opening the panel catches up with Data Points edits and deletes, which
    // Data Points announces to no one. Nothing happens without it.
    if (this.hass && !this._synced) {
      this._synced = true;
      syncDatapoints(this.hass).catch(() => undefined);
    }
  }

  private _tabButton(tab: Tab, label: string, badge = 0) {
    const selected = this._tab === tab;
    return html`<button
      role="tab"
      id="tab-${tab}"
      aria-selected=${selected ? "true" : "false"}
      aria-controls="panel"
      tabindex=${selected ? "0" : "-1"}
      @click=${() => (this._tab = tab)}
    >
      ${label}
      ${badge
        ? html`<span class="badge" aria-label="${badge} waiting"
            >${badge}</span
          >`
        : ""}
    </button>`;
  }

  /** WAI-ARIA tabs: ← → move along them (wrapping), Home and End go to
   * the first and last; the tab moved to is shown and focused. */
  private async _tabKey(ev: KeyboardEvent) {
    const tabs = this.tabs;
    const i = tabs.findIndex(([t]) => t === this._tab);
    const next =
      ev.key === "ArrowRight"
        ? (i + 1) % tabs.length
        : ev.key === "ArrowLeft"
          ? (i - 1 + tabs.length) % tabs.length
          : ev.key === "Home"
            ? 0
            : ev.key === "End"
              ? tabs.length - 1
              : -1;
    if (next < 0) return;
    ev.preventDefault();
    this._tab = tabs[next][0];
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>(`#tab-${this._tab}`)?.focus();
  }

  private async _show(annotation: Annotation) {
    this._tab = "timeline";
    await this.updateComplete;
    const timeline = this.renderRoot.querySelector(
      "annotations-timeline"
    ) as AnnotationsTimeline | null;
    if (!timeline) return;
    // Its entities get a chart if they have none.
    for (const id of annotation.entity_ids) timeline.showEntity(id);
    const end = annotation.end ?? annotation.start;
    const pad = Math.max(2 * HOUR, (end - annotation.start) * 2);
    timeline.setRange({ from: annotation.start - pad, to: end + pad });
    timeline.edit(annotation);
  }

  /** A meter around a time on the timeline (Totals' "View" on a jump). */
  private async _showSpan(span: {
    entity_id: string;
    start: number;
    end: number;
  }) {
    this._tab = "timeline";
    await this.updateComplete;
    const timeline = this.renderRoot.querySelector(
      "annotations-timeline"
    ) as AnnotationsTimeline | null;
    if (!timeline) return;
    timeline.showEntity(span.entity_id);
    timeline.setRange({ from: span.start, to: span.end });
  }

  private _body() {
    // Meters with no state yet (after a restart) as last known.
    const hass = withRecalled(this.hass);
    switch (this._tab) {
      case "prompts":
        return html`<annotations-prompts .hass=${hass}></annotations-prompts>`;
      case "list":
        return html`<annotations-list
          .hass=${hass}
          @show-annotation=${(e: CustomEvent) =>
            this._show((e.detail as { annotation: Annotation }).annotation)}
        ></annotations-list>`;
      case "library":
        return html`<annotations-library
          .hass=${hass}
          @show-annotation=${(e: CustomEvent) =>
            this._show((e.detail as { annotation: Annotation }).annotation)}
        ></annotations-library>`;
      case "totals":
        return html`<annotations-totals
          .hass=${hass}
          @show-span=${(e: CustomEvent) =>
            this._showSpan(
              e.detail as { entity_id: string; start: number; end: number }
            )}
        ></annotations-totals>`;
      case "settings":
        return html`<annotations-settings
          .hass=${hass}
          @options-changed=${(e: CustomEvent) =>
            (this._promptsOn = (e.detail as { detect: boolean }).detect)}
        ></annotations-settings>`;
      default:
        return html`<annotations-timeline
          sync-url
          .hass=${hass}
        ></annotations-timeline>`;
    }
  }

  render() {
    return html`<header>
        ${this.narrow
          ? html`<ha-menu-button
              .hass=${this.hass}
              .narrow=${this.narrow}
            ></ha-menu-button>`
          : nothing}
        <h1>Annotations</h1>
        ${this._pending > 0 && this._tab !== "prompts"
          ? html`<button
              class="queue"
              title="Changes nobody has explained yet"
              @click=${() => (this._tab = "prompts")}
            >
              What was that?
              <span class="count">${this._pending} to explain</span>
            </button>`
          : nothing}
        <div
          role="tablist"
          aria-label="Annotations"
          @keydown=${(ev: KeyboardEvent) => void this._tabKey(ev)}
        >
          ${this.tabs.map(([tab, label]) =>
            this._tabButton(tab, label, tab === "prompts" ? this._pending : 0)
          )}
        </div>
      </header>
      <main
        id="panel"
        role="tabpanel"
        aria-labelledby="tab-${this._tab}"
        @pending-count=${(e: CustomEvent) => {
          // The list knows best: what it shows outranks a read in flight.
          this._pendingReads++;
          this._pending = (e.detail as { count: number }).count;
        }}
      >
        ${this._body()}
      </main>`;
  }
}

if (!customElements.get("annotations-panel")) {
  customElements.define("annotations-panel", AnnotationsPanel);
}
