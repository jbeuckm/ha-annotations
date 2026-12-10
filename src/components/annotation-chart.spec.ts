import { afterEach, describe, expect, it } from "vitest";
import "./annotation-chart";
import type { AnnotationChart } from "./annotation-chart";
import type { HistoryPoint, UnlabeledChange } from "../lib/types";

const M = 60_000;
const POINTS: HistoryPoint[] = [
  [0, 300],
  [60 * M, 5300],
  [80 * M, 7100],
  [83 * M, 5300],
  [110 * M, 300],
];
const run = (
  start: number,
  end: number,
  base: number,
  step: number
): UnlabeledChange => ({
  start_ms: start * M,
  end_ms: end * M,
  kind: "on_off",
  step,
  base,
  amount: (step * (end - start)) / 60,
  suggestions: [],
});

const kettle = {
  label: "kettle",
  confidence: 0.6,
  source: "typical" as const,
  examples: [],
};

afterEach(() => document.body.replaceChildren());

describe("annotation-chart", () => {
  it("draws stacked appliances as separate slabs", async () => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.power";
    chart.range = { from: 0, to: 120 * M };
    chart.points = POINTS;
    chart.changes = [run(60, 110, 300, 5000), run(80, 83, 5300, 1800)];
    document.body.appendChild(chart);
    await chart.updateComplete;
    const [dryer, kettle] = [
      ...chart.shadowRoot!.querySelectorAll<SVGRectElement>("rect.change"),
    ].map((r) => ({
      y: Number(r.getAttribute("y")),
      h: Number(r.getAttribute("height")),
    }));
    // The kettle sits on top of the dryer, and is about a third as tall.
    expect(kettle.y + kettle.h).toBeCloseTo(dryer.y, 0);
    expect(kettle.h / dryer.h).toBeCloseTo(1800 / 5000, 1);
  });

  it("annotates an appliance's own span and energy when tapped", async () => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.power";
    chart.range = { from: 0, to: 120 * M };
    chart.points = POINTS;
    chart.changes = [run(80, 83, 5300, 1800)];
    document.body.appendChild(chart);
    await chart.updateComplete;
    let detail: unknown = null;
    chart.addEventListener(
      "annotate",
      (e) => (detail = (e as CustomEvent).detail)
    );
    chart
      .shadowRoot!.querySelector("[data-change]")!
      .dispatchEvent(new Event("click"));
    expect(detail).toEqual({
      entityId: "sensor.power",
      start: 80 * M,
      end: 83 * M,
      amount: 90,
    });
  });

  it("writes each annotation's label on the chart, without overlapping labels", async () => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.power";
    chart.range = { from: 0, to: 120 * M };
    chart.points = POINTS;
    chart.annotations = [
      {
        id: "d",
        start: 60 * M,
        end: 110 * M,
        label: "dryer",
        note: "",
        tags: [],
        entity_ids: ["sensor.power"],
        color: null,
      },
    ];
    chart.changes = [
      { ...run(80, 83, 5300, 1800), suggestions: [kettle] },
      { ...run(81, 84, 5300, 1800), suggestions: [kettle] },
    ];
    document.body.appendChild(chart);
    await chart.updateComplete;
    const band = chart.shadowRoot!.querySelector("text.band-label");
    expect(band?.textContent).toBe("dryer");
    const texts = [
      ...chart.shadowRoot!.querySelectorAll<SVGTextElement>("text"),
    ].map((t) => `${t.getAttribute("x")}|${t.getAttribute("y")}`);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("opens a change tapped anywhere inside its dashed box", async () => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.water";
    chart.range = { from: 0, to: 120 * M };
    chart.points = POINTS;
    chart.changes = [
      {
        start_ms: 30 * M,
        end_ms: 90 * M,
        kind: "usage",
        amount: 4.5,
        suggestions: [],
      },
    ];
    document.body.appendChild(chart);
    await chart.updateComplete;
    let detail: { start: number; end: number | null } | null = null;
    chart.addEventListener(
      "annotate",
      (e) => (detail = (e as CustomEvent).detail)
    );
    const svg = chart.shadowRoot!.querySelector("svg")!;
    svg.getBoundingClientRect = () =>
      ({ left: 0, width: 600, top: 0, height: 72 }) as DOMRect;
    const at = (type: string) =>
      svg.dispatchEvent(
        new PointerEvent(type, { clientX: 300, clientY: 60, button: 0 })
      );
    at("pointerdown");
    at("pointerup");
    expect(detail).toMatchObject({ start: 30 * M, end: 90 * M });
  });

  it("keeps the label of a band running past the right edge inside", async () => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.gas";
    chart.range = { from: 0, to: 120 * M };
    chart.points = POINTS;
    chart.annotations = [
      {
        id: "f",
        start: 110 * M,
        end: 180 * M,
        label: "furnace serviced (annual)",
        note: "",
        tags: [],
        entity_ids: ["sensor.gas"],
        color: null,
      },
    ];
    document.body.appendChild(chart);
    await chart.updateComplete;
    const text = chart.shadowRoot!.querySelector("text.band-label")!;
    expect(text.getAttribute("text-anchor")).toBe("end");
    expect(Number(text.getAttribute("x"))).toBeLessThanOrEqual(
      chart["_width"] as number
    );
  });
});
