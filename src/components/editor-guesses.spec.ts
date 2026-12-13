import { afterEach, describe, expect, it } from "vitest";
import "./annotation-editor";
import type { AnnotationEditor } from "./annotation-editor";
import { fakeHass, until } from "./test-hass";
import { labelChips } from "../lib/labels";
import type { LabelUse, Suggestion } from "../lib/types";

afterEach(() => document.body.replaceChildren());

const START = Date.now() - 3_600_000;
const SHOWER: Suggestion = {
  label: "Shower",
  confidence: 0.72,
  examples: [],
  source: "yours",
  count: 6,
  likelihood: "likely",
  reason: "like your 6 showers: ~15 ft³, mornings",
};

async function editor(handlers = {}) {
  const { hass, sendMessagePromise } = fakeHass({
    "annotations/suggest": () => ({ suggestions: [SHOWER] }),
    ...handlers,
  });
  const el = document.createElement("annotation-editor") as AnnotationEditor;
  el.hass = hass;
  el.draft = {
    start: START,
    end: START + 15 * 60_000,
    label: "",
    note: "",
    tags: [],
    entity_ids: ["sensor.gas"],
  };
  document.body.appendChild(el);
  await el.updateComplete;
  await until(() => !!el.shadowRoot?.querySelector(".guess-row"), "guesses");
  return { el, sendMessagePromise };
}

describe("guesses in the editor", () => {
  it("says how sure and why, and Yes fills in the label without saving", async () => {
    const { el, sendMessagePromise } = await editor();
    const row = el.shadowRoot!.querySelector(".guess-row")!;
    expect(row.textContent!.replace(/\s+/g, " ")).toContain(
      "Shower? likely · 72% like your 6 showers: ~15 ft³, mornings"
    );
    row.querySelector<HTMLButtonElement>("button.yes")!.click();
    await el.updateComplete;
    expect(
      el.shadowRoot!.querySelector<HTMLInputElement>("input[name=label]")!.value
    ).toBe("Shower");
    expect(
      sendMessagePromise.mock.calls.some(([m]) =>
        /create|update/.test((m as { type: string }).type)
      )
    ).toBe(false);
  });

  it("remembers No for this change", async () => {
    const { el, sendMessagePromise } = await editor();
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      ".guess-row button.no"
    )!.click();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".guess-row")).toBeNull();
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/reject_guess",
      entity_ids: ["sensor.gas"],
      start_ms: START,
      label: "Shower",
    });
  });

  it("turns guesses off from the menu next to them", async () => {
    const { el, sendMessagePromise } = await editor({
      "annotations/set_options": () => ({ options: { guesses: false } }),
    });
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      ".guess-menu [role=menuitem]"
    )!.click();
    await until(
      () => !!el.shadowRoot?.querySelector(".guesses-off"),
      "guesses off"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/set_options",
      guesses: false,
    });
  });

  it("says a missing label at the field", async () => {
    const { el } = await editor();
    await el.save();
    await el.updateComplete;
    const input =
      el.shadowRoot!.querySelector<HTMLInputElement>("input[name=label]")!;
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.placeholder).toBe("e.g. Shower");
    expect(
      el.shadowRoot!.querySelector(".label-field #label-error")!.textContent
    ).toMatch(/Add a label first/);
  });
});

describe("label chips", () => {
  const use = (
    label: string,
    count: number,
    entity_ids: string[],
    last_ms = 0
  ): LabelUse => ({ label, count, last_ms, entity_ids });
  const kinds: Record<string, string> = {
    "sensor.gas": "gas",
    "sensor.gas2": "gas",
    "sensor.kwh": "electricity",
  };
  const kindOf = (id: string) => kinds[id] ?? null;

  it("offers at most 6 short labels used on these meters or their type", () => {
    const uses = [
      use("Sauna", 9, ["sensor.kwh"]),
      use("Shower", 8, ["sensor.gas"]),
      use("Furnace", 7, ["sensor.gas2"]),
      use("Called the plumber about the water heater", 6, ["sensor.gas"]),
      ...["A", "B", "C", "D", "E"].map((l, i) => use(l, 1, ["sensor.gas"], i)),
    ];
    expect(labelChips(uses, ["sensor.gas"], kindOf)).toEqual([
      "Shower",
      "Furnace",
      "E",
      "D",
      "C",
      "B",
    ]);
    expect(labelChips(uses, ["sensor.kwh"], kindOf)).toEqual(["Sauna"]);
  });

  it("offers general labels for a general annotation", () => {
    expect(
      labelChips(
        [use("Guests over", 2, []), use("Shower", 8, ["sensor.gas"])],
        [],
        kindOf
      )
    ).toEqual(["Guests over"]);
  });
});

describe("before any guess can be made", () => {
  async function bare(uses: LabelUse[] = []) {
    const { hass } = fakeHass({
      "annotations/suggest": () => ({ suggestions: [] }),
    });
    const el = document.createElement("annotation-editor") as AnnotationEditor;
    el.hass = hass;
    el.uses = uses;
    el.draft = {
      start: START,
      end: START + 15 * 60_000,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
    };
    document.body.appendChild(el);
    await el.updateComplete;
    return el;
  }

  it("says once, quietly, when guesses will start", async () => {
    window.localStorage.clear();
    const first = await bare();
    expect(
      first.shadowRoot!.querySelector(".no-guesses-yet")?.textContent
    ).toMatch(/Guesses start after you've labeled the same thing\s+3\s+times/);
    document.body.replaceChildren();
    const again = await bare();
    expect(again.shadowRoot!.querySelector(".no-guesses-yet")).toBeNull();
    window.localStorage.clear();
  });

  it("says nothing once a label has its 3 examples", async () => {
    window.localStorage.clear();
    const el = await bare([
      { label: "Shower", count: 3, last_ms: 0, entity_ids: ["sensor.gas"] },
    ]);
    expect(el.shadowRoot!.querySelector(".no-guesses-yet")).toBeNull();
    window.localStorage.clear();
  });
});
