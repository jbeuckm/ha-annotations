import { afterEach, describe, expect, it } from "vitest";
import "./annotation-editor";
import "./annotations-library";
import type { AnnotationEditor } from "./annotation-editor";
import type { AnnotationsLibrary } from "./annotations-library";
import { withGroups } from "./annotations-timeline";
import type { ChangeGroup, Library, UnlabeledChange } from "../lib/types";
import { fakeHass, until } from "./test-hass";

const MIN = 60_000;
const T = Date.UTC(2026, 11, 9, 7);

function withWater(hass: ReturnType<typeof fakeHass>["hass"]) {
  hass.states["sensor.water"] = {
    entity_id: "sensor.water",
    state: "5000",
    attributes: {
      friendly_name: "Water",
      state_class: "total_increasing",
      unit_of_measurement: "gal",
    },
  };
  return hass;
}

const GROUP: ChangeGroup = {
  start_ms: T,
  end_ms: T + 15 * MIN,
  kind: "together",
  amount: 18,
  parts: [
    {
      entity_id: "sensor.water",
      start_ms: T,
      end_ms: T + 10 * MIN,
      amount: 18,
    },
    {
      entity_id: "sensor.gas",
      start_ms: T + MIN,
      end_ms: T + 15 * MIN,
      amount: 12,
    },
  ],
  suggestions: [
    { label: "shower", confidence: 0.8, examples: [], source: "yours" },
  ],
};

afterEach(() => document.body.replaceChildren());

describe("changes together", () => {
  it("puts a group's parts on each of its rows in place of the single changes", () => {
    const single: UnlabeledChange = {
      start_ms: T + MIN,
      end_ms: T + 15 * MIN,
      kind: "usage",
      amount: 12,
      suggestions: [],
    };
    const elsewhere: UnlabeledChange = {
      ...single,
      start_ms: T + 120 * MIN,
      end_ms: T + 130 * MIN,
    };
    const rows = withGroups(
      { "sensor.gas": [single, elsewhere], "sensor.water": [] },
      [GROUP]
    );
    expect(rows["sensor.gas"].map((c) => c.kind)).toEqual([
      "together",
      "usage",
    ]);
    expect(rows["sensor.water"][0].group?.parts).toHaveLength(2);
    expect(rows["sensor.gas"][0].group?.index).toBe(0);
  });

  it("offers every meter on screen and asks what they look like together", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/suggest_together": () => ({
        suggestions: [
          {
            label: "shower",
            confidence: 0.82,
            examples: [],
            source: "yours",
            why: "water 18 gal + gas 12 ft³, like your shower ×5",
          },
        ],
      }),
      "annotations/create": (msg) => ({ annotation: { id: "n", ...msg } }),
    });
    withWater(hass);
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.candidates = ["sensor.gas", "sensor.water"];
    editor.draft = {
      start: T,
      end: T + 15 * MIN,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.water", "sensor.gas"],
      amount: 18,
      parts: {
        "sensor.water": { amount: 18, start_ms: T, end_ms: T + 10 * MIN },
        "sensor.gas": { amount: 12, start_ms: T + MIN, end_ms: T + 15 * MIN },
      },
    };
    document.body.appendChild(editor);
    await until(
      () => !!editor.shadowRoot?.querySelector(".guesses"),
      "guesses"
    );
    const text = (editor.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Water · 18 gal");
    expect(text).toContain("Gas · 12 ft³");
    expect(text).toContain("like your shower ×5");
    const boxes = editor.shadowRoot!.querySelectorAll<HTMLInputElement>(
      "fieldset.entities input[type=checkbox]"
    );
    expect([...boxes].map((b) => b.checked)).toEqual([true, true]);

    editor.shadowRoot!.querySelector<HTMLButtonElement>(".guess")!.click();
    await editor.save();
    const create = sendMessagePromise.mock.calls
      .map(([m]) => m)
      .find((m) => m.type === "annotations/create")!;
    expect(create.entity_ids).toEqual(["sensor.water", "sensor.gas"]);
    expect(create.label).toBe("shower");
    expect(create.parts).toEqual({
      "sensor.water": { amount: 18, start_ms: T, end_ms: T + 10 * MIN },
      "sensor.gas": { amount: 12, start_ms: T + MIN, end_ms: T + 15 * MIN },
    });
  });

  it("keeps a found change's own guesses and shows power by its draw", async () => {
    const { hass, sendMessagePromise } = fakeHass({});
    withWater(hass);
    hass.states["sensor.power"] = {
      entity_id: "sensor.power",
      state: "300",
      attributes: { friendly_name: "Power", unit_of_measurement: "W" },
    };
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.candidates = ["sensor.water", "sensor.power"];
    editor.draft = {
      start: T,
      end: T + 88 * MIN,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.water", "sensor.power"],
      parts: {
        "sensor.water": { amount: 4.5, start_ms: T, end_ms: T + 72 * MIN },
        "sensor.power": {
          amount: 1700,
          start_ms: T + 3 * MIN,
          end_ms: T + 88 * MIN,
        },
      },
      suggestions: [
        { label: "dishwasher", confidence: 0.9, examples: [], source: "yours" },
      ],
    };
    document.body.appendChild(editor);
    await until(
      () => !!editor.shadowRoot?.querySelector(".guesses"),
      "guesses"
    );
    const text = (editor.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("dishwasher");
    expect(text).toContain("Power · 1.2 kW");
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => m.type === "annotations/suggest_together"
      )
    ).toBe(false);
  });

  it("drops a meter you untick", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/create": (msg) => ({ annotation: { id: "n", ...msg } }),
    });
    withWater(hass);
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.candidates = ["sensor.gas", "sensor.water"];
    editor.draft = {
      start: T,
      end: T + 15 * MIN,
      label: "kettle",
      note: "",
      tags: [],
      entity_ids: ["sensor.water", "sensor.gas"],
      parts: {
        "sensor.water": { amount: 18, start_ms: T, end_ms: T + 10 * MIN },
        "sensor.gas": { amount: 12, start_ms: T + MIN, end_ms: T + 15 * MIN },
      },
    };
    document.body.appendChild(editor);
    await editor.updateComplete;
    const gas = editor.shadowRoot!.querySelectorAll<HTMLInputElement>(
      "fieldset.entities input[type=checkbox]"
    )[1];
    gas.checked = false;
    gas.dispatchEvent(new Event("change"));
    await editor.save();
    const create = sendMessagePromise.mock.calls
      .map(([m]) => m)
      .find((m) => m.type === "annotations/create")!;
    expect(create.entity_ids).toEqual(["sensor.water"]);
    expect(Object.keys(create.parts as object)).toEqual(["sensor.water"]);
  });

  it("shows labels learned across meters in the library", async () => {
    const library: Library = {
      known: [],
      starters: [],
      together: [
        {
          label: "shower",
          entity_ids: ["sensor.gas", "sensor.water"],
          count: 5,
          parts: [],
          typical: "water 16–20 gal + gas 11–12 ft³ (from +1 min)",
          last: T,
          examples: ["a1"],
          forgotten: false,
        },
      ],
    };
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/library": () => ({ library }),
      "annotations/forget": () => ({}),
    });
    withWater(hass);
    const el = document.createElement(
      "annotations-library"
    ) as AnnotationsLibrary;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".together"), "section");
    const text = (el.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Changes together");
    expect(text).toContain("×5 shower · Gas + Water");
    expect(text).toContain("water 16–20 gal + gas 11–12 ft³ (from +1 min)");
    await el.forgetGroup(library.together![0], true);
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/forget",
      entity_id: "sensor.gas+sensor.water",
      label: "shower",
      forgotten: true,
    });
  });
});
