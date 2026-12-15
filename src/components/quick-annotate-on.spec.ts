import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openQuickAnnotate } from "./quick-annotate";
import { fakeHass, until } from "./test-hass";
import { loadContext, resetContext } from "../lib/entity-context";

beforeEach(() => resetContext());
afterEach(() => document.body.replaceChildren());

describe("the Annotate dialog's On", () => {
  it("offers favourites, then meters, in groups, and can switch to general", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/entities": () => ({
        entities: [],
        favourites: ["sensor.temp"],
      }),
    });
    hass.states["sensor.temp"] = {
      entity_id: "sensor.temp",
      state: "61",
      attributes: {
        friendly_name: "Basement temperature",
        unit_of_measurement: "°F",
      },
    } as never;
    await loadContext(hass);
    const dialog = openQuickAnnotate(hass, "sensor.gas");
    await dialog.updateComplete;
    const select = dialog.shadowRoot!.querySelector<HTMLSelectElement>(
      "select[name=entity]"
    )!;
    await until(
      () => select.querySelectorAll("optgroup").length === 2,
      "groups"
    );
    const groups = [...select.querySelectorAll("optgroup")].map((g) => [
      g.label,
      [...g.querySelectorAll("option")].map((o) => o.value),
    ]);
    expect(groups).toEqual([
      ["Favourites", ["sensor.temp"]],
      ["Meters: energy, power, gas, water", ["sensor.gas", "sensor.water"]],
    ]);
    expect(select.value).toBe("sensor.gas");
    expect(dialog.shadowRoot!.querySelector("annotations-star")).not.toBeNull();
    select.value = "";
    select.dispatchEvent(new Event("change"));
    await until(() => dialog.entityId === null, "general");
    await dialog.updateComplete;
    expect(dialog.shadowRoot!.querySelector("h2")!.textContent).toContain(
      "Add a general annotation"
    );
    expect(sendMessagePromise).toHaveBeenCalled();
  });
});

describe("the Annotate dialog right after a restart", () => {
  it("offers a meter with no state yet, as last known", async () => {
    const { hass } = fakeHass({
      "annotations/entities": () => ({ entities: [], favourites: [] }),
      "annotations/recall": () => ({
        entities: {
          "sensor.gas": {
            state: "1010",
            attributes: {
              friendly_name: "Gas",
              state_class: "total_increasing",
              unit_of_measurement: "ft³",
            },
            last_changed: null,
          },
        },
      }),
    });
    delete (hass.states as Record<string, unknown>)["sensor.gas"];
    await loadContext(hass);
    const dialog = openQuickAnnotate(hass, "sensor.gas");
    await dialog.updateComplete;
    const options = () => [
      ...dialog.shadowRoot!.querySelectorAll<HTMLOptionElement>(
        "select[name=entity] option"
      ),
    ];
    // Named and grouped as the meter it is, not a bare id.
    await until(
      () =>
        !!options()
          .find((o) => o.value === "sensor.gas")
          ?.textContent?.includes("Gas") &&
        !!dialog.shadowRoot!.querySelector(
          "optgroup[label^='Meters'] option[value='sensor.gas']"
        ),
      "gas offered as a meter"
    );
  });
});

describe("the Annotate dialog on a phone", () => {
  const css = () =>
    (
      customElements.get("annotations-quick-annotate") as unknown as {
        styles: Array<{ cssText?: string }>;
      }
    ).styles
      .map((s) => s.cssText ?? "")
      .join("\n");

  it("keeps Save and Cancel in view at its foot, the form scrolling", () => {
    expect(css()).toMatch(
      /dialog \{[^}]*max-height: calc\(100dvh - 24px\);[^}]*overflow: auto/
    );
    expect(css()).toMatch(
      /\.actions \{[^}]*position: sticky;[^}]*bottom: 0;[^}]*background:/
    );
  });

  it("lets no field, From and To included, widen it past the screen", () => {
    expect(css()).toMatch(
      /form \{[^}]*grid-template-columns: minmax\(0, 1fr\)/
    );
    expect(css()).toMatch(
      /\.range \{[^}]*grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 13em\), 1fr\)\)/
    );
    expect(css()).toMatch(/\.range input \{[^}]*min-width: 0/);
  });
});
