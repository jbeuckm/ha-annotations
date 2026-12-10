import { afterEach, describe, expect, it } from "vitest";
import "./annotations-timeline";
import { findEntity, type AnnotationsTimeline } from "./annotations-timeline";
import type { AnnotationEditor } from "./annotation-editor";
import type { Annotation } from "../lib/types";
import { fakeHass, until } from "./test-hass";

const NOW = Date.now();
const SHOWER: Annotation = {
  id: "a1",
  start: NOW - 3_600_000,
  end: NOW - 3_000_000,
  label: "shower",
  note: "",
  tags: [],
  entity_ids: ["sensor.gas"],
  color: null,
};

async function mount(handlers = {}) {
  const { hass, sendMessagePromise } = fakeHass(handlers);
  const el = document.createElement(
    "annotations-timeline"
  ) as AnnotationsTimeline;
  el.hass = hass;
  document.body.appendChild(el);
  return { el, sendMessagePromise };
}

afterEach(() => document.body.replaceChildren());

describe("annotations-timeline", () => {
  it("shows the card's hours_to_show", async () => {
    const { hass } = fakeHass();
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    el.entities = ["sensor.gas"];
    el.hours = 3;
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.range.to - el.range.from).toBe(3 * 3_600_000);
  });

  it("plots each entity that has annotations in view", async () => {
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    expect(el.rows()).toEqual(["sensor.gas"]);
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "history/history_during_period",
        entity_ids: ["sensor.gas"],
      })
    );
  });

  it("opens the editor from a drag and saves the annotation", async () => {
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
      "history/history_during_period": () => ({
        "sensor.gas": [
          { s: "1000", lu: (NOW - 7_200_000) / 1000 },
          { s: "1012", lu: (NOW - 1_200_000) / 1000 },
        ],
      }),
      "annotations/create": (msg: Record<string, unknown>) => ({
        annotation: { ...SHOWER, id: "new", label: msg.label },
      }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    const chart = el.shadowRoot!.querySelector("annotation-chart:not([lane])")!;
    chart.dispatchEvent(
      new CustomEvent("annotate", {
        detail: {
          entityId: "sensor.gas",
          start: NOW - 1_800_000,
          end: NOW - 600_000,
        },
        bubbles: true,
        composed: true,
      })
    );
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-editor"),
      "editor"
    );
    const editor = el.shadowRoot!.querySelector(
      "annotation-editor"
    ) as AnnotationEditor;
    await editor.updateComplete;
    const label =
      editor.shadowRoot!.querySelector<HTMLInputElement>("input[name=label]")!;
    label.value = "laundry";
    label.dispatchEvent(new Event("input"));
    await editor.save();
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/create",
        label: "laundry",
        entity_ids: ["sensor.gas"],
        start_ms: NOW - 1_800_000,
        end_ms: NOW - 600_000,
        amount: 12,
      })
    );
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-editor[hidden]"),
      "closed"
    );
  });

  it("opens the editor under the chart it came from, and Escape closes it", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart"),
      "chart"
    );
    el.shadowRoot!.querySelector("annotation-chart")!.dispatchEvent(
      new CustomEvent("annotate", {
        detail: { entityId: "sensor.gas", start: NOW - 60_000, end: null },
        bubbles: true,
        composed: true,
      })
    );
    await until(
      () =>
        el.shadowRoot?.querySelector<HTMLElement>("annotation-editor")?.style
          .order === "1",
      "editor under the row"
    );
    const editor = el.shadowRoot!.querySelector(
      "annotation-editor"
    ) as AnnotationEditor;
    await editor.updateComplete;
    editor
      .shadowRoot!.querySelector("form")!
      .dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-editor[hidden]"),
      "closed"
    );
  });

  it("makes annotations and a new one reachable from the keyboard", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    const chart = el.shadowRoot!.querySelector("annotation-chart:not([lane])")!;
    await (chart as unknown as { updateComplete: Promise<unknown> })
      .updateComplete;
    const band = chart.shadowRoot!.querySelector<SVGElement>(".band")!;
    expect(band.getAttribute("tabindex")).toBe("0");
    expect(band.getAttribute("aria-label")).toMatch(/^Edit shower, /);
    band.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
    await until(() => el["_draft"]?.id === "a1", "editing the shower");
    el["_draft"] = null;
    const add = [...el.shadowRoot!.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("New annotation")
    )!;
    add.click();
    await el.updateComplete;
    expect(el["_draft"]).toMatchObject({
      entity_ids: ["sensor.gas"],
      end: null,
    });
  });

  it("lets you remove an automatic row and add another entity", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      ".row:not(.general-row) header button"
    )!.click();
    await el.updateComplete;
    expect(el.rows()).toEqual([]);
  });

  it("remembers the rows you added and keeps their order", async () => {
    // happy-dom under this Node has sessionStorage but no localStorage.
    Object.defineProperty(window, "localStorage", {
      value: window.sessionStorage,
      configurable: true,
    });
    window.localStorage.clear();
    const first = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(() => first.el.rows().length === 1, "row");
    first.el["_addEntity"]("sensor.water");
    expect(first.el.rows()).toEqual(["sensor.gas", "sensor.water"]);
    document.body.replaceChildren();
    // Next visit: no annotations in view any more on the gas, one on the
    // water. The water row is still there, and the gas row comes back first.
    const next = await mount({
      "annotations/list": () => ({
        annotations: [{ ...SHOWER, entity_ids: ["sensor.water"] }],
      }),
    });
    await until(() => next.el.rows().includes("sensor.water"), "water row");
    next.el["_addEntity"]("sensor.gas");
    expect(next.el.rows()).toEqual(["sensor.gas", "sensor.water"]);
    window.localStorage.clear();
  });

  it("adds an entity by its name, and says when there is none", async () => {
    const { hass } = fakeHass();
    expect(findEntity(hass, "sensor.gas")).toBe("sensor.gas");
    expect(findEntity(hass, "Water")).toBe("sensor.water");
    expect(findEntity(hass, "wat")).toBe("sensor.water");
    expect(findEntity(hass, "s")).toBeNull();
    const { el } = await mount();
    el["_adding"] = true;
    el["_addEntity"]("gas");
    await el.updateComplete;
    expect(el.rows()).toContain("sensor.gas");
    el["_adding"] = true;
    el["_addEntity"]("nothing like it");
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("[role=alert]")?.textContent).toMatch(
      /No sensor called “nothing like it”/
    );
  });

  it("draws the time axis unstretched, its end labels inside the edges", async () => {
    const { el } = await mount();
    await el.updateComplete;
    const lane = el.shadowRoot!.querySelector("svg.lane")!;
    expect(lane.getAttribute("preserveAspectRatio")).toBeNull();
    const anchors = [...lane.querySelectorAll("text.axis")].map((t) =>
      t.getAttribute("text-anchor")
    );
    expect(anchors[0]).toBe("start");
    expect(anchors.at(-1)).toBe("end");
    // On a phone, fewer times so they don't run together.
    el["_laneWidth"] = 358;
    el.requestUpdate();
    await el.updateComplete;
    expect(lane.querySelectorAll("text.axis").length).toBe(4);
  });

  it("uses fixed entities on a card", async () => {
    const { hass } = fakeHass();
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    el.entities = ["sensor.gas"];
    document.body.appendChild(el);
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    expect(el.shadowRoot!.querySelector(".add")).toBeNull();
  });
});

describe("unlabeled changes", () => {
  it("draws them dashed and opens the editor with a guess when tapped", async () => {
    const change = {
      start_ms: NOW - 2_400_000,
      end_ms: NOW - 1_800_000,
      kind: "usage",
      amount: 12,
      suggestions: [
        { label: "shower", confidence: 0.8, examples: ["a1"], source: "yours" },
      ],
    };
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
      "annotations/changes": () => ({ changes: [change] }),
      "annotations/suggest": () => ({
        suggestions: [
          {
            label: "shower",
            confidence: 0.8,
            examples: ["a1"],
            source: "yours",
            why: "like your shower",
          },
        ],
      }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    const chart = el.shadowRoot!.querySelector("annotation-chart:not([lane])")!;
    await until(
      () => !!chart.shadowRoot?.querySelector("[data-change]"),
      "change"
    );
    expect(chart.shadowRoot!.querySelector(".change-label")!.textContent).toBe(
      "shower?"
    );
    chart
      .shadowRoot!.querySelector("[data-change]")!
      .dispatchEvent(new Event("click", { bubbles: true }));
    const editor = el.shadowRoot!.querySelector(
      "annotation-editor"
    ) as AnnotationEditor;
    await until(() => !!editor.shadowRoot?.querySelector(".guess"), "guesses");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/suggest",
      entity_id: "sensor.gas",
      start_ms: change.start_ms,
      end_ms: change.end_ms,
      amount: 12,
    });
    const guess =
      editor.shadowRoot!.querySelector<HTMLButtonElement>(".guess")!;
    expect(guess.textContent!.replace(/\s+/g, " ").trim()).toBe("shower 80%");
    guess.click();
    await editor.updateComplete;
    expect(
      editor.shadowRoot!.querySelector<HTMLInputElement>("input[name=label]")!
        .value
    ).toBe("shower");
  });
});

describe("annotation-editor", () => {
  it("edits and deletes an existing annotation", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/update": () => ({ annotation: SHOWER }),
    });
    await import("./annotation-editor");
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.draft = { ...SHOWER, amount: null, parts: undefined };
    document.body.appendChild(editor);
    await editor.updateComplete;
    const tags =
      editor.shadowRoot!.querySelector<HTMLInputElement>("input[name=tags]")!;
    tags.value = "bath, Bath, hot";
    tags.dispatchEvent(new Event("input"));
    await editor.save();
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/update",
        annotation_id: "a1",
        tags: ["bath", "hot"],
      })
    );
    globalThis.confirm = () => true;
    await editor.remove();
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/delete",
      annotation_id: "a1",
    });
  });

  it("asks for a label before saving", async () => {
    const { hass, sendMessagePromise } = fakeHass();
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.draft = {
      start: 0,
      end: null,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
    };
    document.body.appendChild(editor);
    await editor.updateComplete;
    await editor.save();
    await editor.updateComplete;
    expect(editor.shadowRoot!.textContent).toContain("Add a label first.");
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => m.type === "annotations/create"
      )
    ).toBe(false);
  });
});
