import { afterEach, describe, expect, it } from "vitest";
import "./annotations-timeline";
import "./annotations-list";
import "./annotation-chart";
import type { AnnotationsTimeline } from "./annotations-timeline";
import type { AnnotationsList } from "./annotations-list";
import type { AnnotationChart } from "./annotation-chart";
import type { AnnotationEditor } from "./annotation-editor";
import type { Annotation } from "../lib/types";
import { isGeneral } from "../lib/timeline";
import { fakeHass, until } from "./test-hass";

const NOW = Date.now();
const H = 3_600_000;
const SHOWER: Annotation = {
  id: "a1",
  start: NOW - 3 * H,
  end: NOW - 2.8 * H,
  label: "shower",
  note: "",
  tags: [],
  entity_ids: ["sensor.gas"],
  color: null,
};
const HOLIDAY: Annotation = {
  id: "g1",
  start: NOW - 20 * H,
  end: NOW - 1 * H,
  label: "on holiday",
  note: "",
  tags: [],
  entity_ids: [],
  color: null,
};
const FILTER: Annotation = {
  ...HOLIDAY,
  id: "g2",
  start: NOW - 5 * H,
  end: null,
  label: "furnace filter changed",
};

afterEach(() => document.body.replaceChildren());

async function mount(handlers = {}) {
  const { hass, sendMessagePromise } = fakeHass(handlers);
  const el = document.createElement(
    "annotations-timeline"
  ) as AnnotationsTimeline;
  el.hass = hass;
  document.body.appendChild(el);
  return { el, sendMessagePromise };
}

async function editorOf(el: AnnotationsTimeline): Promise<AnnotationEditor> {
  await until(
    () => !!el.shadowRoot?.querySelector("annotation-editor:not([hidden])"),
    "editor"
  );
  const editor = el.shadowRoot!.querySelector(
    "annotation-editor"
  ) as AnnotationEditor;
  await editor.updateComplete;
  return editor;
}

function typeLabel(editor: AnnotationEditor, text: string) {
  const label =
    editor.shadowRoot!.querySelector<HTMLInputElement>("input[name=label]")!;
  label.value = text;
  label.dispatchEvent(new Event("input"));
}

describe("general annotations", () => {
  it("tells general annotations apart", () => {
    expect(isGeneral(HOLIDAY)).toBe(true);
    expect(isGeneral(SHOWER)).toBe(false);
  });

  it("shows them in the General lane and faintly across every chart", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER, HOLIDAY, FILTER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    // The general ones make no chart row of their own.
    expect(el.rows()).toEqual(["sensor.gas"]);
    const lane = el.shadowRoot!.querySelector(
      "annotation-chart[lane]"
    ) as AnnotationChart;
    expect(lane.annotations.map((a) => a.id)).toEqual(["g1", "g2"]);
    const chart = el.shadowRoot!.querySelector(
      "annotation-chart:not([lane])"
    ) as AnnotationChart;
    await chart.updateComplete;
    // A range is a band, a moment a thin line; neither catches taps.
    expect(chart.shadowRoot!.querySelector("rect.general")).not.toBeNull();
    expect(chart.shadowRoot!.querySelector("line.general")).not.toBeNull();
    // And in the all-annotations lane.
    expect(el.shadowRoot!.querySelector(".lane")!.textContent).toContain(
      "on holiday"
    );
  });

  it("creates one by dragging across the General lane", async () => {
    const { el, sendMessagePromise } = await mount({
      "annotations/create": (msg: Record<string, unknown>) => ({
        annotation: { ...HOLIDAY, id: "new", label: msg.label },
      }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart[lane]"),
      "lane"
    );
    el.shadowRoot!.querySelector("annotation-chart[lane]")!.dispatchEvent(
      new CustomEvent("annotate", {
        detail: { entityId: "", start: NOW - 10 * H, end: NOW - 2 * H },
        bubbles: true,
        composed: true,
      })
    );
    const editor = await editorOf(el);
    expect(editor.shadowRoot!.textContent).toContain("general annotation");
    // Nothing to snap to without an entity.
    expect(editor.shadowRoot!.textContent).not.toContain("Snap to change");
    typeLabel(editor, "guests staying");
    await editor.save();
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/create",
        label: "guests staying",
        entity_ids: [],
        start_ms: NOW - 10 * H,
        end_ms: NOW - 2 * H,
      })
    );
  });

  it("lets the keyboard reach and edit a band in the General lane", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [HOLIDAY] }),
    });
    await until(
      () =>
        !!el.shadowRoot
          ?.querySelector("annotation-chart[lane]")
          ?.shadowRoot?.querySelector(".band"),
      "lane band"
    );
    const band = el
      .shadowRoot!.querySelector("annotation-chart[lane]")!
      .shadowRoot!.querySelector<SVGElement>(".band")!;
    expect(band.getAttribute("tabindex")).toBe("0");
    expect(band.getAttribute("role")).toBe("button");
    expect(band.getAttribute("aria-label")).toMatch(/^Edit on holiday, /);
    band.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
    await until(() => el["_draft"]?.id === "g1", "editing the holiday");
  });

  it("creates a moment from the Add annotation button", async () => {
    const { el } = await mount();
    await until(
      () => !!el.shadowRoot?.querySelector("button.add-general"),
      "button"
    );
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.add-general"
    )!.click();
    const editor = await editorOf(el);
    expect(editor.draft?.entity_ids).toEqual([]);
    expect(editor.draft?.end).toBeNull();
  });

  it("detaches the last entity and attaches another", async () => {
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
      "annotations/update": () => ({ annotation: SHOWER }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    el.edit(SHOWER);
    const editor = await editorOf(el);
    const box = editor.shadowRoot!.querySelector<HTMLInputElement>(
      "fieldset.entities input[type=checkbox]"
    )!;
    expect(box.disabled).toBe(false);
    box.checked = false;
    box.dispatchEvent(new Event("change"));
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector(".general-hint")).not.toBeNull();
    await editor.save();
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/update",
        annotation_id: "a1",
        entity_ids: [],
      })
    );
    editor.attach("sensor.gas");
    editor.attach("sensor.unknown");
    expect(editor._entities).toEqual(["sensor.gas"]);
  });

  it("asks for general ones too on a card", async () => {
    const { hass, sendMessagePromise } = fakeHass();
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    el.entities = ["sensor.gas"];
    document.body.appendChild(el);
    await until(() => sendMessagePromise.mock.calls.length > 0, "list");
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/list",
        entity_ids: ["sensor.gas"],
        include_general: true,
      })
    );
    expect(el.shadowRoot!.querySelector("annotation-chart[lane]")).toBeNull();
  });

  it("lists them as General, and filters to them", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/list": () => ({ annotations: [HOLIDAY] }),
    });
    const el = document.createElement("annotations-list") as AnnotationsList;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector("li"), "item");
    expect(el.shadowRoot!.querySelector("li")!.textContent).toContain(
      "General"
    );
    const only =
      el.shadowRoot!.querySelector<HTMLInputElement>("input.general-only")!;
    only.checked = true;
    only.dispatchEvent(new Event("change"));
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => (m as { general?: boolean }).general === true
        ),
      "general filter"
    );
  });
});
