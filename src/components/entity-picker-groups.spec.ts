import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "./entity-picker";
import type { EntityPicker } from "./entity-picker";
import { fakeHass, until } from "./test-hass";
import { resetContext } from "../lib/entity-context";

beforeEach(() => resetContext());
afterEach(() => document.body.replaceChildren());

async function mount() {
  const { hass, sendMessagePromise } = fakeHass({
    "annotations/library": () => ({ known: [] }),
    "config/area_registry/list": () => [],
    "config/device_registry/list": () => [],
    "annotations/entities": () => ({
      entities: [],
      favourites: ["sensor.temp"],
    }),
    "config/label_registry/list": () => [
      { label_id: "basement", name: "Basement" },
    ],
    "config/entity_registry/list": () => [
      { entity_id: "sensor.temp", labels: ["basement"] },
      { entity_id: "sensor.water", labels: ["basement"] },
    ],
  });
  hass.states["sensor.temp"] = {
    entity_id: "sensor.temp",
    state: "61",
    attributes: {
      friendly_name: "Basement temperature",
      unit_of_measurement: "°F",
    },
  } as never;
  const el = document.createElement(
    "annotations-entity-picker"
  ) as EntityPicker;
  el.hass = hass;
  document.body.appendChild(el);
  await el.updateComplete;
  return { el, sendMessagePromise };
}

describe("the entity picker's groups", () => {
  it("lists favourites, then meters, under headings, each with a star", async () => {
    const { el } = await mount();
    await until(
      () =>
        el.shadowRoot!.querySelector("li.group-title")?.textContent?.trim() ===
        "Favourites",
      "groups"
    );
    const rows = [...el.shadowRoot!.querySelectorAll("#entity-list li")].map(
      (li) =>
        li.classList.contains("group-title")
          ? `# ${li.textContent!.trim()}`
          : li.id.replace("pick-", "")
    );
    expect(rows).toEqual([
      "# Favourites",
      "sensor.temp",
      "# Meters: energy, power, gas, water",
      "sensor.gas",
      "sensor.water",
    ]);
    expect(
      el.shadowRoot!.querySelectorAll("li[role=option] annotations-star")
    ).toHaveLength(3);
    // Each row's box is named by the entity it adds.
    expect(
      [
        ...el.shadowRoot!.querySelectorAll<HTMLInputElement>(
          "li[role=option] input[type=checkbox]"
        ),
      ].map((box) => box.getAttribute("aria-label"))
    ).toEqual(["Basement temperature", "Gas", "Water"]);
    const presets = [...el.shadowRoot!.querySelectorAll("button.preset")].map(
      (b) => b.textContent!.trim()
    );
    expect(presets[0]).toBe("★ Favourites (1)");
  });

  it("opens all of a Home Assistant label in one click, changing no label", async () => {
    const { el, sendMessagePromise } = await mount();
    await until(
      () => !!el.shadowRoot!.querySelector("button.open-label"),
      "labels"
    );
    const added: string[][] = [];
    el.addEventListener("add-entities", (e) =>
      added.push((e as CustomEvent).detail.ids)
    );
    const button =
      el.shadowRoot!.querySelector<HTMLButtonElement>("button.open-label")!;
    expect(button.textContent!.trim()).toBe("Basement: open all (2)");
    button.click();
    expect(added).toEqual([["sensor.temp", "sensor.water"]]);
    const writes = sendMessagePromise.mock.calls.filter(([m]) =>
      /label_registry\/(create|update|delete)|entity_registry\/update/.test(
        String((m as { type: string }).type)
      )
    );
    expect(writes).toEqual([]);
    // The Label filter is still there.
    expect(
      el.shadowRoot!.querySelector("select[aria-label=Label]")
    ).not.toBeNull();
  });
});
