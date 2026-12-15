import { LitElement, css, html, nothing } from "lit";
import {
  CHANGED_EVENT,
  fetchLibrary,
  fetchOptions,
  forgetLabel,
  listAnnotations,
  renameLabel,
  setPriceMeter,
  setPromptMode,
} from "../lib/api";
import { entityName, formatCost } from "../lib/format";
import type {
  HassLike,
  KnownChange,
  KnownGroup,
  LabelPrice,
  Library,
} from "../lib/types";
import { buttonStyles } from "./shared-styles";

const FAMILY_NAMES = { gas: "Gas", water: "Water", electricity: "Electricity" };

/** The library of known changes: what each label looks like on each entity,
 * learned from your annotations, with rename, merge and forget. Emits
 * `show-annotation` {annotation} to open the latest example on the timeline. */
export class AnnotationsLibrary extends LitElement {
  static properties = {
    hass: { attribute: false },
    _library: { state: true },
    _startersOn: { state: true },
    _renaming: { state: true },
    _message: { state: true },
    _error: { state: true },
  };

  declare hass?: HassLike;
  declare _library: Library | null;
  /** "Suggest common appliances" (starter guesses) is on. */
  declare _startersOn: boolean;
  declare _renaming: string;
  declare _message: string;
  declare _error: string;
  private _loaded = false;
  private _unsubscribe?: () => void;

  constructor() {
    super();
    this._library = null;
    this._startersOn = false;
    this._renaming = "";
    this._message = "";
    this._error = "";
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
      }
      .intro,
      .message {
        padding: 12px 16px 0;
      }
      section,
      details.starters {
        padding: 8px 16px 12px;
        border-top: 1px solid var(--divider-color, #eee);
      }
      h3 {
        margin: 8px 0;
        font-size: 1em;
        font-weight: 500;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      td {
        padding: 6px 8px 6px 0;
        vertical-align: middle;
      }
      td.count {
        white-space: nowrap;
        width: 3em;
      }
      .label {
        font-weight: 500;
      }
      tr.forgotten .label {
        text-decoration: line-through;
        opacity: 0.6;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: flex-end;
      }
      .starters summary {
        cursor: pointer;
      }
      .starters summary h3 {
        display: inline;
      }
      .starters li {
        margin: 2px 0;
      }
      select,
      input {
        max-width: 12em;
      }
      /* The meter's whole name: "Automatic (Roof heat cable power)". */
      select.price-meter {
        max-width: min(24em, 100%);
      }
    `,
  ];

  connectedCallback(): void {
    super.connectedCallback();
    void this._subscribe();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubscribe?.();
    this._unsubscribe = undefined;
  }

  private async _subscribe() {
    const subscribe = this.hass?.connection.subscribeEvents;
    if (!subscribe || this._unsubscribe) return;
    try {
      this._unsubscribe = await subscribe.call(
        this.hass!.connection,
        () => void this.reload(),
        CHANGED_EVENT
      );
    } catch {
      // Not allowed for non-admins; actions here reload anyway.
    }
  }

  protected updated(): void {
    if (this.hass && !this._loaded) {
      this._loaded = true;
      void this.reload();
      void this._subscribe();
    }
  }

  async reload(): Promise<void> {
    if (!this.hass) return;
    try {
      const [library, options] = await Promise.all([
        fetchLibrary(this.hass),
        fetchOptions(this.hass).catch(() => null),
      ]);
      this._library = library;
      this._startersOn = options?.suggest_starters === true;
      this._error = "";
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    }
  }

  /** Price a label from one of its meters, or automatically (""). */
  async setPriceMeter(p: LabelPrice, entityId: string): Promise<void> {
    if (!this.hass) return;
    try {
      await setPriceMeter(this.hass, p.label, entityId || null);
      const name = entityName(this.hass, entityId || p.automatic || "");
      this._message = entityId
        ? `“${p.label}” is now priced from ${name}.`
        : `“${p.label}” is priced automatically again, from the most specific meter (${name}).`;
      await this.reload();
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    }
  }

  /** Labels on several meters of one carrier: which one prices each. */
  private _renderPrices(prices: LabelPrice[]) {
    const hass = this.hass!;
    const admin = hass.user?.is_admin !== false;
    return html`<section class="prices">
      <h3>Priced from</h3>
      <div class="muted">
        A label on more than one meter of the same kind (an EV charge on the
        charger and on grid import) has one price, from one meter: automatically
        the most specific (a device before a circuit before the whole house), or
        the one you choose.
      </div>
      <table>
        ${prices.map((p) => {
          const auto = p.automatic ? entityName(hass, p.automatic) : "";
          return html`<tr data-label=${p.label.toLowerCase()}>
            <td><span class="label">${p.label}</span></td>
            <td>
              <div class="actions">
                <select
                  class="price-meter"
                  aria-label="Price ${p.label} from"
                  ?disabled=${!admin}
                  .value=${p.chosen ?? ""}
                  @change=${(e: Event) =>
                    void this.setPriceMeter(
                      p,
                      (e.target as HTMLSelectElement).value
                    )}
                >
                  <option value="" ?selected=${!p.chosen}>
                    Automatic${auto ? ` (${auto})` : ""}
                  </option>
                  ${p.meters.map(
                    (id) =>
                      html`<option value=${id} ?selected=${p.chosen === id}>
                        ${entityName(hass, id)}
                      </option>`
                  )}
                </select>
              </div>
            </td>
          </tr>`;
        })}
      </table>
    </section>`;
  }

  private _key(k: KnownChange) {
    return `${k.entity_id}|${k.label.toLowerCase()}`;
  }

  async rename(k: KnownChange, newLabel: string): Promise<void> {
    if (!this.hass) return;
    const target = newLabel.trim();
    this._renaming = "";
    if (!target || target === k.label) return;
    try {
      const n = await renameLabel(this.hass, k.label, target, k.entity_id);
      this._message = `${n} annotation${n === 1 ? "" : "s"} now labeled “${target}”.`;
    } catch (err) {
      this._error = (err as { message?: string })?.message ?? String(err);
    }
    await this.reload();
  }

  async setPrompt(k: KnownChange, mode: "ask" | "suggest"): Promise<void> {
    if (!this.hass) return;
    await setPromptMode(
      this.hass,
      k.entity_id,
      k.label,
      mode === k.prompt_default ? null : mode
    );
    this._message =
      mode === "ask"
        ? `A change like “${k.label}” will ask “What was that?”.`
        : `A change like “${k.label}” will only be suggested, without asking.`;
    await this.reload();
  }

  async forget(k: KnownChange, forgotten: boolean): Promise<void> {
    if (!this.hass) return;
    await forgetLabel(this.hass, k.entity_id, k.label, forgotten);
    this._message = forgotten
      ? `“${k.label}” won't be suggested for ${entityName(this.hass, k.entity_id)}. Its annotations are kept.`
      : `“${k.label}” will be suggested again.`;
    await this.reload();
  }

  private async _showGroup(g: KnownGroup) {
    if (!this.hass) return;
    const [latest] = await listAnnotations(this.hass, {
      entity_ids: g.entity_ids,
      label: g.label,
      limit: 1,
    });
    if (!latest) return;
    this.dispatchEvent(
      new CustomEvent("show-annotation", {
        detail: { annotation: latest },
        bubbles: true,
        composed: true,
      })
    );
  }

  async forgetGroup(g: KnownGroup, forgotten: boolean): Promise<void> {
    if (!this.hass) return;
    // A group is forgotten under its entities joined, as the server keys it.
    await forgetLabel(
      this.hass,
      [...g.entity_ids].sort().join("+"),
      g.label,
      forgotten
    );
    this._message = forgotten
      ? `“${g.label}” won't be suggested for these meters together.`
      : `“${g.label}” will be suggested again.`;
    await this.reload();
  }

  private _renderTogether(groups: KnownGroup[]) {
    const hass = this.hass!;
    return html`<section class="together">
      <h3>Changes together</h3>
      <div class="muted">
        Labels you gave to several meters at once. A new change on the same
        meters is compared with all of them together.
      </div>
      <table>
        ${groups.map(
          (g) =>
            html`<tr class=${g.forgotten ? "forgotten" : ""}>
              <td class="count">×${g.count}</td>
              <td>
                <span class="label">${g.label}</span>
                <span class="muted">
                  ·
                  ${g.entity_ids
                    .map((e) => entityName(hass, e))
                    .join(" + ")}</span
                >
                <div class="muted">
                  ${g.typical} · last
                  ${new Date(g.last).toLocaleDateString(hass.locale?.language)}
                  ${g.forgotten ? " · not suggested" : ""}
                </div>
              </td>
              <td>
                <div class="actions">
                  <button class="quiet" @click=${() => this._showGroup(g)}>
                    Show
                  </button>
                  <button
                    class="quiet forget"
                    @click=${() => this.forgetGroup(g, !g.forgotten)}
                  >
                    ${g.forgotten ? "Suggest again" : "Don't suggest"}
                  </button>
                </div>
              </td>
            </tr>`
        )}
      </table>
    </section>`;
  }

  private async _show(k: KnownChange) {
    if (!this.hass) return;
    const [latest] = await listAnnotations(this.hass, {
      entity_ids: [k.entity_id],
      label: k.label,
      limit: 1,
    });
    if (!latest) return;
    this.dispatchEvent(
      new CustomEvent("show-annotation", {
        detail: { annotation: latest },
        bubbles: true,
        composed: true,
      })
    );
  }

  private _row(k: KnownChange, siblings: KnownChange[]) {
    const hass = this.hass!;
    const key = this._key(k);
    const others = siblings.filter((o) => o !== k);
    return html`<tr class=${k.forgotten ? "forgotten" : ""} data-key=${key}>
      <td class="count">×${k.count}</td>
      <td>
        ${this._renaming === key
          ? html`<input
              name="rename"
              aria-label="New label"
              .value=${k.label}
              @keydown=${(e: KeyboardEvent) => {
                if (e.key === "Enter")
                  void this.rename(k, (e.target as HTMLInputElement).value);
                if (e.key === "Escape") this._renaming = "";
              }}
              @blur=${(e: Event) =>
                void this.rename(k, (e.target as HTMLInputElement).value)}
            />`
          : html`<span class="label">${k.label}</span>`}
        <div class="muted">
          ${k.typical || "no measurements yet"}${k.typical_cost
            ? ` · about ${formatCost(k.typical_cost.cost, k.typical_cost.currency, hass.locale?.language)} each at the current ${k.typical_cost.grid_price ? "grid " : ""}price`
            : k.priced_from
              ? ` · priced from ${entityName(hass, k.priced_from)}`
              : ""}
          · last ${new Date(k.last).toLocaleDateString(hass.locale?.language)}
          ${k.forgotten ? " · not suggested" : ""}
        </div>
      </td>
      <td>
        <div class="actions">
          <button class="quiet" @click=${() => this._show(k)}>Show</button>
          <button class="quiet" @click=${() => (this._renaming = key)}>
            Rename
          </button>
          ${others.length
            ? html`<select
                aria-label="Merge ${k.label} into"
                @change=${(e: Event) => {
                  const select = e.target as HTMLSelectElement;
                  const into = select.value;
                  select.value = "";
                  if (
                    into &&
                    confirm(`Relabel every “${k.label}” here as “${into}”?`)
                  )
                    void this.rename(k, into);
                }}
              >
                <option value="">Merge into…</option>
                ${others.map(
                  (o) => html`<option value=${o.label}>${o.label}</option>`
                )}
              </select>`
            : nothing}
          ${k.prompt && !k.forgotten
            ? html`<select
                class="prompt"
                aria-label="When a change looks like ${k.label}"
                .value=${k.prompt}
                @change=${(e: Event) =>
                  void this.setPrompt(
                    k,
                    (e.target as HTMLSelectElement).value as "ask" | "suggest"
                  )}
              >
                <option value="ask">Ask when seen</option>
                <option value="suggest">Just suggest</option>
              </select>`
            : nothing}
          <button
            class="quiet forget"
            @click=${() => this.forget(k, !k.forgotten)}
          >
            ${k.forgotten ? "Suggest again" : "Don't suggest"}
          </button>
        </div>
      </td>
    </tr>`;
  }

  render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const library = this._library;
    if (!library)
      return html`<div class="intro muted">${this._error || "Loading…"}</div>`;
    const byEntity = new Map<string, KnownChange[]>();
    for (const k of library.known) {
      byEntity.set(k.entity_id, [...(byEntity.get(k.entity_id) ?? []), k]);
    }
    const families = [...new Set(library.starters.map((s) => s.family))];
    return html`
      <div class="intro muted">
        Each label is learned from your annotations: what it looks like on each
        meter. An unlabeled change you look at is compared with your labels to
        guess what it was. Nothing is saved until you choose a label.
      </div>
      ${this._message
        ? html`<div class="message" role="status">${this._message}</div>`
        : nothing}
      ${this._error
        ? html`<div class="message error" role="alert">${this._error}</div>`
        : nothing}
      ${library.prices?.length ? this._renderPrices(library.prices) : nothing}
      ${library.together?.length
        ? this._renderTogether(library.together)
        : nothing}
      ${byEntity.size
        ? [...byEntity].map(
            ([entityId, known]) =>
              html`<section>
                <h3>${entityName(hass, entityId)}</h3>
                <table>
                  ${known.map((k) => this._row(k, known))}
                </table>
              </section>`
          )
        : html`<section class="muted">
            No labels yet. Label a change on the timeline and it appears here.
          </section>`}
      ${families.length
        ? html`<details class="starters" ?open=${this._startersOn}>
            <summary>
              <h3>
                ${this._startersOn
                  ? "Common appliances, suggested until you have your own"
                  : html`Common appliances
                      <span class="muted">(a built-in list; not in use)</span>`}
              </h3>
            </summary>
            <div class="muted">
              ${this._startersOn
                ? "Typical changes, suggested as “maybe …” until you have labeled your own."
                : "A built-in list of typical changes. It isn't used, and you don't need it: guesses come from your own labels. To have these suggested as “maybe …” too, turn on “Also suggest common appliances” in Settings."}
            </div>
            ${families.map(
              (fam) =>
                html`<h3>${FAMILY_NAMES[fam]}</h3>
                  <ul>
                    ${library.starters
                      .filter((s) => s.family === fam)
                      .map(
                        (s) =>
                          html`<li>
                            ${s.label} <span class="muted">${s.typical}</span>
                          </li>`
                      )}
                  </ul>`
            )}
            ${library.starters_together?.length
              ? html`<h3>Together</h3>
                  <ul>
                    ${library.starters_together.map(
                      (s) =>
                        html`<li>
                          ${s.label} <span class="muted">${s.typical}</span>
                        </li>`
                    )}
                  </ul>`
              : nothing}
          </details>`
        : nothing}
    `;
  }
}

if (!customElements.get("annotations-library")) {
  customElements.define("annotations-library", AnnotationsLibrary);
}
