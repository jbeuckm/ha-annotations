import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "./annotation-editor";
import type { AnnotationEditor } from "./annotation-editor";
import { fakeHass, until } from "./test-hass";
import {
  currentContext,
  loadContext,
  resetContext,
} from "../lib/entity-context";

beforeEach(() => resetContext());
afterEach(() => document.body.replaceChildren());

async function mount() {
  const { hass } = fakeHass({
    "annotations/entities": () => ({
      entities: [],
      favourites: ["sensor.water"],
    }),
  });
  hass.states["light.kitchen"] = {
    entity_id: "light.kitchen",
    state: "on",
    attributes: { friendly_name: "Kitchen" },
  } as never;
  hass.states["sensor.temp"] = {
    entity_id: "sensor.temp",
    state: "61",
    attributes: {
      friendly_name: "Basement temperature",
      unit_of_measurement: "°F",
    },
  } as never;
  await loadContext(hass);
  const el = document.createElement("annotation-editor") as AnnotationEditor;
  el.hass = hass;
  el.candidates = ["sensor.temp"];
  el.draft = {
    start: Date.now() - 3_600_000,
    end: null,
    label: "",
    note: "",
    tags: [],
    entity_ids: ["sensor.gas"],
  };
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

describe("the editor's entities", () => {
  it("offers favourites first, after the ticked ones, each with a star", async () => {
    const el = await mount();
    expect(currentContext().favourites).toEqual(["sensor.water"]);
    expect(el.entityChoices()).toEqual([
      "sensor.gas",
      "sensor.water",
      "sensor.temp",
    ]);
    const stars = el.shadowRoot!.querySelectorAll(
      ".entity-choice annotations-star"
    );
    expect(stars).toHaveLength(3);
  });

  it("keeps the list still and changes only what is clicked", async () => {
    const el = await mount();
    const boxes = () =>
      [...el.shadowRoot!.querySelectorAll<HTMLElement>(".entity-choice")].map(
        (c) => [
          c.querySelector("label")!.textContent!.replace(/\s+/g, " ").trim(),
          c.querySelector<HTMLInputElement>("input[type=checkbox]")!.checked,
        ]
      );
    const click = async (name: string) => {
      const choice = [
        ...el.shadowRoot!.querySelectorAll<HTMLElement>(".entity-choice"),
      ].find((c) => c.textContent!.includes(name))!;
      choice.querySelector<HTMLInputElement>("input[type=checkbox]")!.click();
      await el.updateComplete;
    };
    expect(boxes()).toEqual([
      ["Gas", true],
      ["Water", false],
      ["Basement temperature", false],
    ]);
    await click("Basement temperature");
    await click("Gas");
    await click("Water");
    expect(boxes()).toEqual([
      ["Gas", false],
      ["Water", true],
      ["Basement temperature", true],
    ]);
    await click("Water");
    await click("Gas");
    expect(boxes()).toEqual([
      ["Gas", true],
      ["Water", false],
      ["Basement temperature", true],
    ]);
  });

  it("ranks the + another entity list: favourites, meters, then the rest", async () => {
    const el = await mount();
    await until(
      () => el.shadowRoot!.querySelectorAll("datalist option").length > 0,
      "options"
    );
    const options = [...el.shadowRoot!.querySelectorAll("datalist option")].map(
      (o) => [
        o.getAttribute("value"),
        o.textContent!.replace(/\s+/g, " ").trim(),
      ]
    );
    expect(options).toEqual([
      ["sensor.water", "★ Favourite · Water"],
      ["sensor.temp", "Basement temperature"],
      ["light.kitchen", "Kitchen"],
    ]);
  });
});
