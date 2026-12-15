import { describe, expect, it, vi } from "vitest";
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

  it("flips a switch when its words are clicked", () => {
    if (!customElements.get("ha-switch"))
      customElements.define("ha-switch", class extends HTMLElement {});
    const host = document.createElement("div");
    document.body.appendChild(host);
    const onChange = vi.fn();
    const draw = (disabled = false) =>
      render(
        toggle({
          name: "detect",
          label: 'Ask "What was that?" about new changes',
          checked: false,
          disabled,
          onChange,
        }),
        host
      );
    draw();
    const sw = host.querySelector("ha-switch") as HTMLElement & {
      checked: boolean;
    };
    host.querySelector<HTMLElement>("label.toggle span")!.click();
    expect(sw.checked).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(true);
    host.querySelector<HTMLElement>("label.toggle span")!.click();
    expect(onChange).toHaveBeenLastCalledWith(false);
    // A click on the switch itself is the switch's own to handle.
    onChange.mockClear();
    sw.click();
    expect(onChange).not.toHaveBeenCalled();
    // Not when it's disabled.
    draw(true);
    host.querySelector<HTMLElement>("label.toggle span")!.click();
    expect(onChange).not.toHaveBeenCalled();
    host.remove();
  });
});
