import { LitElement, css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import {
  CHANGED_EVENT,
  answerMany,
  answerPending,
  dismissPending,
  fetchOptions,
  fetchQueue,
  setOptions,
  undoAnswers,
} from "../lib/api";
import { dateText, clockSpan, clockTime, timeOpts } from "../lib/axis";
import {
  entityName,
  formatAmount,
  formatCost,
  formatEnergy,
  guessReasons,
  isPowerUnit,
} from "../lib/format";
import { toast } from "../lib/toast";
import type { HassLike, PendingChange, PendingGroup } from "../lib/types";
import { buttonStyles } from "./shared-styles";

/** After labelling one change of a group: "and the N others like it?". */
interface Offer {
  group: string;
  label: string;
  ids: string[];
}

/** What "label all" did, to undo it. */
interface Done {
  label: string;
  annotationIds: string[];
  closed: string[];
}

/** "What was that?": detected changes waiting for an answer, similar ones
 * as one row ("17 similar cycles overnight · Gas meter") that opens to each
 * of them. Answering creates the annotation, "Label all" one per change;
 * dismissing drops the prompt. Nothing is saved without a tap. */
export class AnnotationsPrompts extends LitElement {
  static properties = {
    hass: { attribute: false },
    _items: { state: true },
    _groups: { state: true },
    _open: { state: true },
    _offer: { state: true },
    _done: { state: true },
    _busy: { state: true },
    _error: { state: true },
    _on: { state: true },
  };

  declare hass?: HassLike;
  declare _items: PendingChange[] | null;
  declare _groups: PendingGroup[];
  /** The changes of groups opened to show each one. By change, not by
   * group: a group's id changes as its members are answered. */
  declare _open: Set<string>;
  declare _offer: Offer | null;
  declare _done: Done | null;
  declare _busy: Set<string>;
  /** Changes answered or dismissed here: kept off the list even if a
   * refresh that started before the server closed them returns late (each
   * answer of "Label all" fires its own change event). Undo takes them
   * back out. */
  private _closed = new Set<string>();
  /** The latest refresh: an older one that returns after it is dropped. */
  private _refreshes = 0;
  declare _error: string;
  /** Whether "What was that?" is turned on; null until known. */
  declare _on: boolean | null;
  private _started = false;
  private _unsubscribe?: () => void;

  constructor() {
    super();
    this._items = null;
    this._groups = [];
    this._open = new Set();
    this._offer = null;
    this._done = null;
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
      .group {
        padding: 12px 16px;
        border-bottom: 1px solid var(--divider-color, #eee);
        border-left: 4px solid var(--primary-color, #03a9f4);
      }
      .group .what {
        font-size: 1.05em;
      }
      .group .members {
        margin: 8px 0 0 8px;
      }
      .group .members .item {
        padding: 8px 0 8px 8px;
      }
      .offer,
      .done {
        margin: 8px 0;
        padding: 8px 12px;
        border-radius: 8px;
        background: var(--secondary-background-color, #f5f5f5);
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .done {
        margin: 8px 16px;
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
    const ask = ++this._refreshes;
    const options = await fetchOptions(this.hass).catch(() => null);
    if (ask !== this._refreshes) return;
    this._on = options ? options.detect : null;
    try {
      const queue = await fetchQueue(this.hass);
      if (ask !== this._refreshes) return;
      const open = (id: string) => !this._closed.has(id);
      this._items = queue.pending.filter((p) => open(p.id));
      this._groups = queue.groups
        .map((g) => ({ ...g, item_ids: g.item_ids.filter(open) }))
        .filter((g) => g.item_ids.length > 1);
      if (
        this._offer &&
        !this._offer.ids.some((id) => this._items!.some((p) => p.id === id))
      )
        this._offer = null;
      this._error = "";
    } catch (err) {
      if (ask !== this._refreshes) return;
      this._items = this._items ?? [];
      this._error = (err as { message?: string })?.message ?? String(err);
    }
    this._count();
  }

  /** Tell the panel how many are waiting (its badge and header button). */
  private _count() {
    this.dispatchEvent(
      new CustomEvent("pending-count", {
        detail: { count: (this._items ?? []).length },
        bubbles: true,
        composed: true,
      })
    );
  }

  private async _act(id: string, action: () => Promise<unknown>) {
    this._busy = new Set(this._busy).add(id);
    try {
      await action();
      this._closed.add(id);
      this._items = (this._items ?? []).filter((i) => i.id !== id);
      this._count();
      this._error = "";
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    } finally {
      const busy = new Set(this._busy);
      busy.delete(id);
      this._busy = busy;
    }
  }

  /** Answer one change. In a group, offer the others like it. */
  async answer(id: string, label: string): Promise<void> {
    if (!this.hass || !label.trim()) return;
    const group = this._groups.find((g) => g.item_ids.includes(id));
    await this._act(id, () => answerPending(this.hass!, id, label));
    if (!group || this._error) return;
    const left = group.item_ids.filter(
      (i) => i !== id && (this._items ?? []).some((p) => p.id === i)
    );
    this._offer = left.length
      ? { group: group.id, label: label.trim(), ids: left }
      : null;
  }

  /** "Label all like this": one annotation for each change, with Undo
   * that deletes them and puts every change back. */
  async labelAll(ids: string[], label: string): Promise<void> {
    if (!this.hass || !label.trim() || !ids.length) return;
    const key = `all:${ids[0]}`;
    this._busy = new Set(this._busy).add(key);
    try {
      const found = await answerMany(this.hass, ids, label);
      const made = new Set(found.annotations.map((a) => a.pending_id));
      for (const id of [...made, ...found.closed]) this._closed.add(id);
      this._items = (this._items ?? []).filter((i) => !this._closed.has(i.id));
      this._count();
      this._offer = null;
      const done: Done = {
        label: label.trim(),
        annotationIds: found.annotations.map((a) => a.id),
        closed: found.closed,
      };
      this._done = done;
      const n = done.annotationIds.length;
      toast(this, `${n} labelled “${done.label}”.`, {
        text: "Undo",
        action: () => void this.undo(done),
      });
      this._error = "";
      void this.refresh();
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    } finally {
      const busy = new Set(this._busy);
      busy.delete(key);
      this._busy = busy;
    }
  }

  /** Undo "label all": the annotations go, the changes come back. */
  async undo(done: Done | null = this._done): Promise<void> {
    if (!this.hass || !done) return;
    try {
      await undoAnswers(this.hass, done.annotationIds, done.closed);
      for (const id of done.closed) this._closed.delete(id);
      if (this._done === done) this._done = null;
      this._error = "";
      await this.refresh();
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    }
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

  /** "102 ft³ · $1.23": what a group used on each meter, and its cost. */
  /** "CenterPoint gas meter 123 ft³ in all · House power 0.39 kWh used, in
   * 5 of 12 · $1.23". A power sensor's figure is the energy used (its
   * changes each say their draw in kW), and a meter only some of them
   * touched says in how many. */
  private _groupAmounts(g: PendingGroup, items: PendingChange[]): string {
    const hass = this.hass!;
    const language = hass.locale?.language;
    const amounts = g.entity_ids.map((id, i) => {
      const unit = g.units[id] ?? "";
      const value = g.amounts[id] ?? 0;
      const text = isPowerUnit(unit)
        ? `${formatEnergy(value, unit, language)} used`
        : formatAmount(value, unit, language);
      const on = items.filter((m) =>
        (m.entity_ids ?? [m.entity_id]).includes(id)
      ).length;
      const some = on < items.length ? `, in ${on} of ${items.length}` : "";
      const named =
        g.entity_ids.length > 1 ? `${entityName(hass, id)} ${text}` : text;
      return `${named}${i === 0 && !some ? " in all" : ""}${some}`;
    });
    const cost = g.cost
      ? `${g.cost.priced < g.count ? "at least " : ""}${formatCost(g.cost.total, g.cost.currency, language)}`
      : "";
    return [...amounts, cost].filter((p) => p).join(" · ");
  }

  private _renderGroup(g: PendingGroup, items: PendingChange[]) {
    const hass = this.hass!;
    const opts = timeOpts(hass);
    const open = g.item_ids.some((id) => this._open.has(id));
    const ids = items.map((i) => i.id);
    const busy = this._busy.has(`all:${ids[0]}`);
    const labels = [
      ...new Set(
        [g.guess, ...items.flatMap((i) => i.labels)].filter(
          (l): l is string => !!l
        )
      ),
    ].slice(0, 4);
    // The group answered from: its id has changed (one fewer member).
    const offer =
      this._offer && this._offer.ids.some((id) => g.item_ids.includes(id))
        ? this._offer
        : null;
    const sameDay =
      dateText(g.start, opts) === dateText(g.end, opts)
        ? clockSpan(g.start, g.end, opts)
        : `${clockTime(g.start, opts)} – ${dateText(g.end, opts)}, ${clockTime(g.end, opts)}`;
    return html`<div class="group" data-group=${g.id}>
      <div class="what">${g.title}</div>
      <div class="muted when">
        ${dateText(g.start, opts)}, ${sameDay} · ${this._groupAmounts(g, items)}
        ${g.guess ? html` · looks like ${g.guess}` : nothing}
      </div>
      ${offer
        ? html`<div class="offer" role="status">
            Labelled “${offer.label}”. And the ${offer.ids.length}
            other${offer.ids.length === 1 ? "" : "s"} like it?
            <button
              class="primary label-others"
              ?disabled=${busy}
              @click=${() => this.labelAll(offer.ids, offer.label)}
            >
              Label ${offer.ids.length} as “${offer.label}”
            </button>
            <button class="quiet" @click=${() => (this._offer = null)}>
              No thanks
            </button>
          </div>`
        : nothing}
      <div class="chips">
        <span class="muted">Label all ${items.length} as:</span>
        ${labels.map(
          (label) =>
            html`<button
              class="chip label-all"
              ?disabled=${busy}
              @click=${() => this.labelAll(ids, label)}
            >
              ${label}
            </button>`
        )}
        <input
          aria-label="What were they?"
          placeholder="What were they?"
          ?disabled=${busy}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === "Enter")
              void this.labelAll(ids, (e.target as HTMLInputElement).value);
          }}
        />
        <button
          class="quiet expand"
          aria-expanded=${open ? "true" : "false"}
          @click=${() => {
            const next = new Set(this._open);
            for (const id of g.item_ids)
              if (open) next.delete(id);
              else next.add(id);
            this._open = next;
          }}
        >
          ${open ? "Hide each" : `Show each (${items.length})`}
        </button>
      </div>
      ${open
        ? html`<div class="members">
            ${repeat(
              items,
              (item) => item.id,
              (item) => this._renderItem(item)
            )}
          </div>`
        : nothing}
    </div>`;
  }

  /** The queue's rows, newest first: a group for each run of similar
   * changes still open, and each other change on its own. */
  private _rows() {
    const items = this._items ?? [];
    const byId = new Map(items.map((i) => [i.id, i]));
    const grouped = new Set<string>();
    const rows: { end: number; key: string; row: unknown }[] = [];
    for (const g of this._groups) {
      const members = g.item_ids
        .map((id) => byId.get(id))
        .filter((i): i is PendingChange => !!i);
      if (members.length < 2) continue;
      members.forEach((m) => grouped.add(m.id));
      rows.push({
        end: g.end,
        key: `g:${members[0].id}`,
        row: this._renderGroup(g, members),
      });
    }
    for (const item of items) {
      if (grouped.has(item.id)) continue;
      rows.push({ end: item.end, key: item.id, row: this._renderItem(item) });
    }
    // Keyed, so a row's typed text doesn't pass to the next one when a
    // change is answered.
    return repeat(
      rows.sort((a, b) => b.end - a.end),
      (r) => r.key,
      (r) => r.row
    );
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
    const done = this._done;
    return html`${this._error
      ? html`<div class="empty error" role="alert">${this._error}</div>`
      : nothing}
    ${done
      ? html`<div class="done" role="status">
          ${done.annotationIds.length} labelled “${done.label}”.
          <button class="undo" @click=${() => this.undo(done)}>Undo</button>
          <button class="quiet" @click=${() => (this._done = null)}>OK</button>
        </div>`
      : nothing}
    ${this._items.length
      ? this._rows()
      : html`<div class="empty muted">
          Nothing to answer. Changes on entities you have annotated show up here
          (turn this on or off in the integration's options).
        </div>`}`;
  }
}

if (!customElements.get("annotations-prompts")) {
  customElements.define("annotations-prompts", AnnotationsPrompts);
}
