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
