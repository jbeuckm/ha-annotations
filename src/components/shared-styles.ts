import { css } from "lit";

export const buttonStyles = css`
  button {
    font: inherit;
    cursor: pointer;
    border-radius: 16px;
    border: 1px solid var(--divider-color, #ccc);
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color);
    padding: 4px 12px;
    touch-action: manipulation;
  }
  button:hover,
  button:focus-visible {
    border-color: var(--primary-color, #03a9f4);
  }
  button.primary {
    background: var(--primary-color, #03a9f4);
    border-color: var(--primary-color, #03a9f4);
    color: var(--text-primary-color, #fff);
  }
  button.quiet {
    border-color: transparent;
    color: var(--secondary-text-color);
  }
  button.chip {
    border-style: dashed;
  }
  button:disabled {
    /* Still readable on a light card: a muted colour, not see-through. */
    color: var(--disabled-text-color, #8a8a8a);
    border-color: var(--divider-color, #ccc);
    cursor: default;
  }
  /* Two or three choices side by side, the one in use filled in. */
  .seg {
    display: inline-flex;
    flex: none;
    border: 1px solid var(--divider-color, #ccc);
    border-radius: 18px;
    overflow: hidden;
  }
  .seg button {
    border: 0;
    border-radius: 0;
    padding: 4px 12px;
    white-space: nowrap;
  }
  .seg button + button {
    border-left: 1px solid var(--divider-color, #ccc);
  }
  .seg button[aria-pressed="true"] {
    background: var(--primary-color, #03a9f4);
    color: var(--text-primary-color, #fff);
    font-weight: 500;
  }
  .seg button:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
    outline-offset: -2px;
  }
  /* A menu behind an icon button (see lib/ha menu). */
  details.menu {
    position: relative;
    display: inline-block;
  }
  details.menu > summary {
    list-style: none;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    cursor: pointer;
    color: var(--secondary-text-color);
  }
  details.menu > summary::-webkit-details-marker {
    display: none;
  }
  details.menu > summary:hover,
  details.menu > summary:focus-visible,
  details.menu[open] > summary {
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
    outline: none;
  }
  details.menu > summary:focus-visible {
    box-shadow: 0 0 0 2px var(--primary-color, #03a9f4);
  }
  .menu-items {
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    z-index: 6;
    display: flex;
    flex-direction: column;
    min-width: 180px;
    padding: 4px 0;
    border-radius: 8px;
    background: var(--card-background-color, #fff);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  }
  .menu-items .menu-item {
    border: 0;
    border-radius: 0;
    text-align: left;
    padding: 10px 16px;
    min-height: 44px;
    white-space: nowrap;
    background: transparent;
  }
  .menu-items .menu-item:hover,
  .menu-items .menu-item:focus-visible {
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
  }
  .menu-items .tick {
    display: inline-block;
    width: 1.4em;
    color: var(--primary-color, #03a9f4);
  }
  label.toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    cursor: pointer;
  }
  /* A tip or note in Home Assistant's alert style, where ha-alert is not
   * loaded: a tinted box with a coloured edge, readable on either theme. */
  .alert {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 12px;
    padding: 8px 12px;
    border-radius: 4px;
    border-left: 4px solid var(--info-color, #039be5);
    background: color-mix(in srgb, var(--info-color, #039be5) 12%, transparent);
    color: var(--primary-text-color);
  }
  .alert.warning {
    border-left-color: var(--warning-color, #ffa600);
    background: color-mix(
      in srgb,
      var(--warning-color, #ffa600) 12%,
      transparent
    );
  }
  /* On a phone, everything tapped is at least 44 px tall. */
  @media (max-width: 600px) {
    button,
    select,
    input:not([type="checkbox"]):not([type="radio"]),
    ha-button,
    ha-select {
      min-height: 44px;
    }
    .seg button {
      min-height: 44px;
      min-width: 44px;
    }
    /* Home Assistant's chips are 32 px: the space around one is tapped
     * too. */
    ha-assist-chip,
    ha-filter-chip {
      padding: 6px 0;
    }
    summary {
      min-height: 44px;
    }
    label:has(> input[type="checkbox"]) {
      min-height: 44px;
    }
    label.cell-check {
      display: inline-grid;
      place-items: center;
      min-width: 44px;
      min-height: 44px;
    }
    input[type="checkbox"] {
      width: 22px;
      height: 22px;
    }
    label.toggle,
    label.check {
      min-height: 44px;
    }
    details.menu > summary {
      width: 44px;
      height: 44px;
    }
  }
  input,
  textarea,
  select {
    font: inherit;
    padding: 4px 10px;
    border-radius: 8px;
    border: 1px solid var(--divider-color, #ccc);
    background: transparent;
    color: var(--primary-text-color);
    box-sizing: border-box;
  }
  .muted {
    color: var(--secondary-text-color);
  }
  .error {
    color: var(--error-color, #db4437);
  }
`;
