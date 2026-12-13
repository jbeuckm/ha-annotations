import { afterEach, describe, expect, it } from "vitest";
import "./annotation-editor";
import "./annotations-library";
import "./annotations-list";
import type { AnnotationsList } from "./annotations-list";
import type { AnnotationEditor } from "./annotation-editor";
import type { AnnotationsLibrary } from "./annotations-library";
import { withGroups } from "./annotations-timeline";
import type {
  Annotation,
  ChangeGroup,
  Library,
  UnlabeledChange,
} from "../lib/types";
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

  it("keeps a found change's own guesses and shows power as energy", async () => {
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
    expect(text).toContain("Power · 1.7 kWh · avg 1.2 kW");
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

  it("snaps each ticked meter to its own change and saves its part", async () => {
    // The demo shower: water 11:01–11:12, its gas 11:01:30–11:12:30.
    const W0 = T + MIN;
    const G0 = W0 + 30_000;
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/propose": () => ({
        spans: [
          { start_ms: W0, end_ms: W0 + 11 * MIN, kind: "usage", amount: 20 },
        ],
      }),
      "annotations/parts": (msg) => ({
        parts: Object.fromEntries(
          (msg.entity_ids as string[]).map((id) => [
            id,
            id === "sensor.water"
              ? {
                  amount: 20,
                  start_ms: W0,
                  end_ms: W0 + 11 * MIN,
                  together: true,
                }
              : {
                  amount: 18,
                  start_ms: G0,
                  end_ms: G0 + 11 * MIN,
                  together: true,
                },
          ])
        ),
      }),
      "annotations/create": (msg) => ({ annotation: { id: "n", ...msg } }),
    });
    withWater(hass);
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.candidates = ["sensor.water", "sensor.gas"];
    editor.draft = {
      start: T - 15 * MIN,
      end: T + 35 * MIN,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.water"],
      amount: 20,
    };
    document.body.appendChild(editor);
    await editor.updateComplete;
    const gas = editor.shadowRoot!.querySelectorAll<HTMLInputElement>(
      "fieldset.entities input[type=checkbox]"
    )[1];
    gas.checked = true;
    gas.dispatchEvent(new Event("change"));
    await until(
      () => (editor.shadowRoot!.textContent ?? "").includes("Gas · 18 ft³"),
      "the ticked gas meter's own amount"
    );
    await editor.snap();
    const text = (editor.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain(
      "Snapped to cover each meter's change: Water 20 gal · Gas 18 ft³."
    );
    editor.shadowRoot!.querySelector<HTMLInputElement>(
      "input[name=label]"
    )!.value = "shower";
    editor
      .shadowRoot!.querySelector<HTMLInputElement>("input[name=label]")!
      .dispatchEvent(new Event("input"));
    await editor.save();
    const create = sendMessagePromise.mock.calls
      .map(([m]) => m)
      .find((m) => m.type === "annotations/create")!;
    // The span covers both meters' changes; each is measured over it.
    expect([create.start_ms, create.end_ms]).toEqual([W0, G0 + 11 * MIN]);
    expect(create.parts).toEqual({
      "sensor.water": { amount: 20, start_ms: W0, end_ms: G0 + 11 * MIN },
      "sensor.gas": { amount: 18, start_ms: W0, end_ms: G0 + 11 * MIN },
    });
  });

  it("says a ticked meter had no change", async () => {
    const { hass } = fakeHass({
      "annotations/parts": () => ({
        parts: {
          "sensor.water": {
            amount: 20,
            start_ms: T,
            end_ms: T + 11 * MIN,
            together: true,
          },
          "sensor.gas": {
            amount: 0,
            start_ms: null,
            end_ms: null,
            together: false,
          },
        },
      }),
    });
    withWater(hass);
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.candidates = ["sensor.water", "sensor.gas"];
    editor.draft = {
      start: T,
      end: T + 11 * MIN,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.water"],
      amount: 20,
    };
    document.body.appendChild(editor);
    await editor.updateComplete;
    const gas = editor.shadowRoot!.querySelectorAll<HTMLInputElement>(
      "fieldset.entities input[type=checkbox]"
    )[1];
    gas.checked = true;
    gas.dispatchEvent(new Event("change"));
    await until(
      () => (editor.shadowRoot!.textContent ?? "").includes("Gas · no change"),
      "no change"
    );
  });

  it("hints that another meter on screen changed with a drag", async () => {
    const W0 = T + MIN;
    const G0 = W0 + 30_000;
    const parts: Record<string, unknown> = {
      "sensor.water": {
        amount: 20,
        start_ms: W0,
        end_ms: W0 + 11 * MIN,
        together: true,
      },
      "sensor.gas": {
        amount: 18,
        start_ms: G0,
        end_ms: G0 + 11 * MIN,
        lag_ms: 30_000,
        together: true,
      },
      // A meter that didn't change, and one that changed on its own.
      "sensor.garage": {
        amount: 0,
        start_ms: null,
        end_ms: null,
        together: false,
      },
      "sensor.power": {
        amount: 50,
        start_ms: T - 30 * MIN,
        end_ms: T - 20 * MIN,
        together: false,
      },
    };
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/parts": () => ({ parts }),
      "annotations/create": (msg) => ({ annotation: { id: "n", ...msg } }),
    });
    withWater(hass);
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.candidates = [
      "sensor.water",
      "sensor.gas",
      "sensor.garage",
      "sensor.power",
    ];
    editor.draft = {
      start: T - 15 * MIN,
      end: T + 35 * MIN,
      label: "shower",
      note: "",
      tags: [],
      entity_ids: ["sensor.water"],
      amount: 20,
    };
    document.body.appendChild(editor);
    await until(
      () => !!editor.shadowRoot?.querySelector(".together-hint"),
      "the hint"
    );
    const hints = editor.shadowRoot!.querySelectorAll(".together-hint");
    expect(hints).toHaveLength(1);
    expect(hints[0].textContent!.replace(/\s+/g, " ").trim()).toMatch(
      /^Gas changed too \(18 ft³, \d\d?:\d\d–\d\d?:\d\d( [AP]M)?\) · Add$/
    );
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/parts",
        entity_ids: [
          "sensor.water",
          "sensor.gas",
          "sensor.garage",
          "sensor.power",
        ],
      })
    );

    editor.shadowRoot!.querySelector<HTMLButtonElement>(".add-hinted")!.click();
    await until(
      () => (editor.shadowRoot!.textContent ?? "").includes("Gas · 18 ft³"),
      "the added gas measured over the widened span"
    );
    expect(editor.shadowRoot!.querySelector(".together-hint")).toBeNull();
    const text = (editor.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Gas · 18 ft³");
    await editor.save();
    const create = sendMessagePromise.mock.calls
      .map(([m]) => m)
      .find((m) => m.type === "annotations/create")!;
    expect(create.entity_ids).toEqual(["sensor.water", "sensor.gas"]);
    // The span widened to cover both changes; each part is over it.
    expect([create.start_ms, create.end_ms]).toEqual([
      T - 15 * MIN,
      T + 35 * MIN,
    ]);
    expect(create.parts).toMatchObject({
      "sensor.water": { amount: 20, start_ms: T - 15 * MIN },
      "sensor.gas": { amount: 18, start_ms: T - 15 * MIN },
    });
  });

  it("offers to extend the span to a ticked meter's whole change", async () => {
    // The span covers the water; the gas went on 6 min past it.
    const W0 = T + MIN;
    const G1 = W0 + 17 * MIN;
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/parts": (msg) => {
        const end = msg.end_ms as number;
        return {
          parts: {
            "sensor.water": {
              amount: 20,
              start_ms: W0,
              end_ms: W0 + 11 * MIN,
              together: true,
              span: { amount: 20 },
              beyond: null,
            },
            "sensor.gas": {
              amount: 18,
              start_ms: W0 + MIN,
              end_ms: G1,
              together: true,
              span: { amount: end >= G1 ? 18 : 12 },
              beyond:
                end >= G1
                  ? null
                  : { start_ms: msg.start_ms, end_ms: G1, extra: 6 },
            },
          },
        };
      },
    });
    withWater(hass);
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.candidates = ["sensor.water", "sensor.gas"];
    editor.draft = {
      start: W0,
      end: W0 + 11 * MIN,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.water", "sensor.gas"],
    };
    document.body.appendChild(editor);
    const shown = () =>
      (editor.shadowRoot?.textContent ?? "").replace(/\s+/g, " ");
    await until(() => shown().includes("Extend"), "the hint");
    // Gas over the span shown, with what extending would add.
    expect(shown()).toContain("Gas · 12 ft³");
    expect(shown()).toMatch(
      /Gas continued until \d\d?:\d\d( [AP]M)? \(\+6 ft³\) · Extend/
    );
    editor.shadowRoot!.querySelector<HTMLButtonElement>(".extend")!.click();
    await until(() => shown().includes("Gas · 18 ft³"), "extended");
    expect(shown()).not.toContain("Extend");
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({ type: "annotations/parts", end_ms: G1 })
    );
  });

  it("lists every meter's own amount", async () => {
    const shower: Annotation = {
      id: "s1",
      start: T,
      end: T + 12 * MIN,
      label: "shower",
      note: "",
      tags: [],
      entity_ids: ["sensor.water", "sensor.gas", "sensor.garage"],
      color: null,
      amount: 20,
      parts: {
        "sensor.water": { amount: 20, start: T, end: T + 11 * MIN },
        "sensor.gas": { amount: 18, start: T + MIN, end: T + 12 * MIN },
        "sensor.garage": { amount: 0, start: null, end: null },
      },
    };
    const bath: Annotation = {
      ...shower,
      id: "s2",
      label: "bath",
      entity_ids: ["sensor.water", "sensor.gas"],
      amount: null,
      parts: {},
      estimated: { "sensor.water": 40, "sensor.gas": 30 },
    };
    const { hass } = fakeHass({
      "annotations/list": () => ({ annotations: [shower, bath] }),
    });
    hass.states["sensor.garage"] = {
      entity_id: "sensor.garage",
      state: "1",
      attributes: {
        friendly_name: "Garage gas",
        state_class: "total_increasing",
        unit_of_measurement: "ft³",
      },
    };
    const el = document.createElement("annotations-list") as AnnotationsList;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => el.shadowRoot!.querySelectorAll("li").length === 2);
    const [first, second] = [...el.shadowRoot!.querySelectorAll("li")].map(
      (li) => li.textContent!.replace(/\s+/g, " ")
    );
    expect(first).toContain(
      "· Water 20 gal · Gas 18 ft³ · Garage gas no change"
    );
    expect(second).toContain("· Water ≈40 gal · Gas ≈30 ft³");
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
