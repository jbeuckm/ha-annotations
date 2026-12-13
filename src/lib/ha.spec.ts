import { describe, expect, it } from "vitest";
import { render } from "lit";
import { toggle } from "./ha";

describe("Home Assistant controls", () => {
  it("names a switch by its words, so it isn't only 'on, switch'", () => {
    if (!customElements.get("ha-switch"))
      customElements.define("ha-switch", class extends HTMLElement {});
    const host = document.createElement("div");
    render(
      toggle({
        name: "guesses",
        label: "Offer guesses from your own labels",
        checked: true,
        onChange: () => undefined,
      }),
      host
    );
    const sw = host.querySelector("ha-switch")!;
    expect(sw.getAttribute("aria-label")).toBe(
      "Offer guesses from your own labels"
    );
  });
});
