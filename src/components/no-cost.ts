import { css, html } from "lit";

/** A cost of "—" that says why on hover (its title) or a tap (the reason
 * shown beside it): "no price configured", "no price before Dec 10,
 * 00:38", "not matched to an Energy source". Inside a checkbox's label a
 * tap shows the reason and leaves the box as it was. */
export function noCost(why: string) {
  return html`<button
    type="button"
    class="no-cost"
    title=${why}
    aria-label=${`No cost: ${why}`}
    @click=${(ev: Event) => {
      ev.preventDefault();
      ev.stopPropagation();
      (ev.currentTarget as HTMLElement).toggleAttribute("open");
    }}
  >
    —<span class="why">${why}</span>
  </button>`;
}

export const noCostStyles = css`
  button.no-cost {
    all: unset;
    cursor: help;
    border-bottom: 1px dotted currentColor;
  }
  button.no-cost:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
  }
  button.no-cost .why {
    display: none;
    margin-left: 4px;
    font-size: 0.9em;
    color: var(--secondary-text-color);
  }
  button.no-cost[open] .why {
    display: inline;
  }
`;
