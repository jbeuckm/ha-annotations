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
  it("draws a moment made now whole, inside the plot", async () => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.setAttribute("lane", "");
    chart.entityId = "";
    chart.range = { from: 0, to: 120 * M };
    chart.annotations = [
      {
        id: "now",
        start: 120 * M,
        end: null,
        label: "Furnace filter changed",
        note: "",
        tags: [],
        entity_ids: [],
        color: null,
      },
    ];
    document.body.appendChild(chart);
    await chart.updateComplete;
    const width = chart["_pw"] as number;
    const line = chart.shadowRoot!.querySelector(".moment line")!;
    const x = Number(line.getAttribute("x1"));
    // At now, the plot's right edge, and drawn whole: the 10 px diamond
    // and its stroke end inside the room right of the plot.
    expect(x + 5).toBeLessThanOrEqual(width + 28 - 1);
    expect(x).toBeGreaterThan(width - 10);
  });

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
        new PointerEvent(type, { clientX: 300, clientY: 50, button: 0 })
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
    const right =
      Number(text.getAttribute("x")) + (text.textContent ?? "").length * 6.2;
    // Inside the chart: the plot and the room right of it.
    expect(right).toBeLessThanOrEqual((chart["_width"] as number) - 44);
  });
});

describe("annotation-chart axes and readout", () => {
  const H = 60 * M;
  const yours = {
    label: "shower",
    confidence: 0.8,
    examples: [],
    source: "yours" as const,
    count: 4,
  };
  const gas = (): AnnotationChart => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.gas";
    chart.unit = "ft³";
    chart.cumulative = true;
    chart.time = { language: "en-GB", timeZone: "UTC", hour12: false };
    chart.range = { from: 0, to: 7 * 24 * H };
    chart.points = [
      [0, 12_403],
      [3 * 24 * H, 12_417],
      [6 * 24 * H, 12_431],
    ];
    return chart;
  };

  it("draws bars in the meter's colour, last week as a dashed step, with a legend", async () => {
    const chart = gas();
    chart.rate = true;
    chart.color = "var(--energy-gas-color)";
    chart.ghost = [
      [0, 12_000],
      [3 * 24 * H, 12_030],
      [6 * 24 * H, 12_040],
    ];
    chart.ghostName = "Same time last week";
    document.body.appendChild(chart);
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    expect(root.querySelector("svg")!.getAttribute("style")).toContain(
      "--meter-color: var(--energy-gas-color)"
    );
    expect(root.querySelectorAll("rect.bar").length).toBeGreaterThan(0);
    expect(root.querySelector("path.ghost")!.getAttribute("d")).toMatch(/^M/);
    expect(root.querySelector(".legend")!.textContent).toMatch(
      /This period\s*Same time last week/
    );
  });

  it("gives bars of a meter that used nothing an axis from 0 up", async () => {
    const chart = gas();
    chart.rate = true;
    chart.points = [
      [0, 12_403],
      [6 * 24 * H, 12_403],
    ];
    document.body.appendChild(chart);
    await chart.updateComplete;
    const labels = [...chart.shadowRoot!.querySelectorAll("text.value")].map(
      (t) => t.textContent ?? ""
    );
    expect(Number(labels[0])).toBe(0);
    expect(labels.some((l) => /^[-−]/.test(l))).toBe(false);
  });

  it("says a dragged span's amount and cost as it is dragged", async () => {
    const chart = gas();
    chart.range = { from: 0, to: 6 * 24 * H };
    chart.rate = true;
    chart.unitPrice = { price: 0.02, currency: "USD" };
    document.body.appendChild(chart);
    await chart.updateComplete;
    chart["_drag"] = { x0: 0, x1: chart["_pw"] as number };
    await chart.updateComplete;
    const tip = chart.shadowRoot!.querySelector(".drag-tip")!;
    expect(tip.textContent).toMatch(/28 ft³ · ≈US\$0\.56/);
  });

  it("labels values with the unit, counting a meter up from the start", async () => {
    const chart = gas();
    document.body.appendChild(chart);
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    expect(root.querySelector("text.unit")!.textContent).toBe("ft³");
    expect(
      [...root.querySelectorAll("text.value")].map((t) => t.textContent)
    ).toEqual(["0", "+10", "+20", "+30"]);
    // A week: a date under each day, and a faint line at each midnight.
    const days = [...root.querySelectorAll("text.axis")].map(
      (t) => t.textContent
    );
    expect(days.some((d) => /1 Jan$/.test(d ?? ""))).toBe(true);
    expect(root.querySelectorAll("line.day").length).toBe(8);
  });

  it("keeps 14 crowded labels apart, above the line, shortened or as markers", async () => {
    const chart = gas();
    chart.range = { from: 0, to: 24 * H };
    chart.changes = [
      0.04, 0.18, 0.33, 0.52, 0.8, 0.83, 0.85, 0.87, 0.89, 0.9, 0.92, 0.94,
      0.96, 0.98,
    ].map((f, i) => ({
      start_ms: f * 24 * H,
      end_ms: f * 24 * H + 10 * M,
      kind: "usage",
      amount: 10 + i,
      suggestions: [yours],
    }));
    document.body.appendChild(chart);
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    const texts = [...root.querySelectorAll<SVGTextElement>(".change-label")];
    const pw = (chart["_width"] as number) - 44;
    const strip = chart["_strip"] as number;
    const spans = texts.map((t) => ({
      y: Number(t.getAttribute("y")),
      l: Number(t.getAttribute("x")),
      r: Number(t.getAttribute("x")) + (t.textContent ?? "").length * 6.2,
    }));
    for (const s of spans) {
      // In the strip above the plot, not over the line.
      expect(s.y).toBeLessThan(strip);
      expect(s.l).toBeGreaterThanOrEqual(0);
      expect(s.r).toBeLessThanOrEqual(pw);
    }
    for (const a of spans)
      for (const b of spans)
        if (a !== b && a.y === b.y) expect(a.r <= b.l || b.r <= a.l).toBe(true);
    expect(texts.length).toBeGreaterThan(3);
    // At most 8 of your guesses are marked, the biggest.
    expect(root.querySelectorAll("[data-change]").length).toBe(8);
    expect(root.querySelectorAll("path.marker").length).toBe(8 - texts.length);
    // The 8 kept are the biggest, crowded at the end of the day: short.
    expect(texts[0].textContent).toMatch(/^shower\?/);
  });

  it("reads out the time and value on hover, and what a change was", async () => {
    const chart = gas();
    chart.range = { from: 0, to: 24 * H };
    chart.changes = [
      {
        start_ms: 7 * H + 22 * M,
        end_ms: 7 * H + 35 * M,
        kind: "usage",
        amount: 14,
        suggestions: [],
      },
    ];
    document.body.appendChild(chart);
    await chart.updateComplete;
    const svg = chart.shadowRoot!.querySelector("svg")!;
    svg.getBoundingClientRect = () =>
      ({ left: 0, width: 600, top: 0, height: 122 }) as DOMRect;
    const x = 44 + ((7.5 * H) / (24 * H)) * 528;
    svg.dispatchEvent(
      new PointerEvent("pointermove", { clientX: x, pointerType: "mouse" })
    );
    await chart.updateComplete;
    const readout = chart.shadowRoot!.querySelector(".readout")!;
    expect(readout.querySelector(".what")!.textContent).toBe(
      "14 ft³ · 07:22–07:35 · 13 min"
    );
    expect(readout.textContent).toContain("12,403 ft³ (+0 ft³ since 00:00)");
    svg.dispatchEvent(new PointerEvent("pointerleave"));
    await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector(".readout")).toBeNull();
  });

  it("moves the readout with the arrow keys and notes a moment with Enter", async () => {
    const chart = gas();
    document.body.appendChild(chart);
    await chart.updateComplete;
    const svg = chart.shadowRoot!.querySelector("svg")!;
    expect(svg.getAttribute("tabindex")).toBe("0");
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "Home" }));
    await chart.updateComplete;
    const readout = chart.shadowRoot!.querySelector(".readout")!;
    expect(readout.getAttribute("role")).toBe("status");
    expect(readout.textContent).toContain("Thu 1 Jan, 00:00");
    let detail: { start: number; end: number | null } | null = null;
    chart.addEventListener(
      "annotate",
      (e) => (detail = (e as CustomEvent).detail)
    );
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(detail).toMatchObject({ start: (7 * 24 * H) / 48, end: null });
  });

  it("shows only the biggest few changes, and the rest on request", async () => {
    const chart = gas();
    chart.range = { from: 0, to: 24 * H };
    chart.changes = Array.from({ length: 11 }, (_, i) => ({
      start_ms: i * 2 * H,
      end_ms: i * 2 * H + 10 * M,
      kind: "usage",
      amount: 2 ** i,
      suggestions: [],
    }));
    document.body.appendChild(chart);
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    expect(root.querySelectorAll("[data-change]").length).toBe(8);
    const more = root.querySelector<HTMLButtonElement>("button.more")!;
    expect(more.textContent!.trim()).toBe("Mark 3 more");
    expect(root.querySelector(".summary")!.textContent).toContain(
      "The 8 biggest unlabeled uses are outlined."
    );
    more.click();
    await chart.updateComplete;
    expect(root.querySelectorAll("[data-change]").length).toBe(11);
  });
});

describe("annotation-chart, crowded", () => {
  it("counts the labels with no room in a +N, and keeps the unit whole", async () => {
    const H = 3_600_000;
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.gas";
    chart.unit = "kWh";
    chart.cumulative = true;
    chart.rate = true;
    chart.time = { language: "en-GB", timeZone: "UTC", hour12: false };
    chart.range = { from: 0, to: 7 * 24 * H };
    chart.points = [
      [0, 1],
      [7 * 24 * H, 100],
    ];
    chart.annotations = Array.from({ length: 14 }, (_, i) => ({
      id: `a${i}`,
      start: 3 * 24 * H + i * 3 * H,
      end: 3 * 24 * H + i * 3 * H + 2.5 * H,
      label: `Something long number ${i}`,
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
      color: null,
    }));
    document.body.appendChild(chart);
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    const more = root.querySelector(".more-labels");
    expect(more?.textContent).toMatch(/^\+\d+/);
    // Two rows over a week, at most.
    const rows = new Set(
      [...root.querySelectorAll("text.band-label:not(.more-labels)")].map((t) =>
        t.getAttribute("y")
      )
    );
    expect(rows.size).toBeLessThanOrEqual(2);
    const unit = root.querySelector("text.unit")!;
    expect(unit.textContent).toBe("kWh/day");
    expect(unit.getAttribute("text-anchor")).toBe("start");
  });
});

describe("annotation-chart, the line under it", () => {
  it("says the small grey uses in plain words, with no count of nothing", async () => {
    const H = 3_600_000;
    const M = 60_000;
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.gas";
    chart.unit = "ft³";
    chart.cumulative = true;
    chart.time = { language: "en-US", timeZone: "UTC", hour12: true };
    chart.range = { from: 0, to: 24 * H };
    chart.points = [
      [0, 1],
      [24 * H, 300],
    ];
    chart.changes = Array.from({ length: 31 }, (_, i) => ({
      start_ms: i * 40 * M,
      end_ms: i * 40 * M + 5 * M,
      kind: "usage",
      amount: 8,
      suggestions: [],
    }));
    document.body.appendChild(chart);
    await chart.updateComplete;
    const said = chart
      .shadowRoot!.querySelector(".summary")
      ?.textContent?.replace(/\s+/g, " ")
      .trim();
    expect(said).toMatch(
      /small uses \(about 8 ft³ each\) aren't labeled — shaded grey\./
    );
    expect(said).not.toMatch(/^0 /);
  });
});

describe("annotation-chart outdoor temperature", () => {
  it("draws the outdoor line on its own labeled right axis, only when given", async () => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.power";
    chart.range = { from: 0, to: 120 * M };
    chart.points = POINTS;
    chart.unit = "W";
    document.body.appendChild(chart);
    await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector("path.outdoor")).toBeNull();
    expect(chart.shadowRoot!.querySelector(".outdoor-axis")).toBeNull();
    chart.outdoor = [
      [0, 30],
      [60 * M, 34],
      [120 * M, 41],
    ];
    chart.outdoorUnit = "°F";
    await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector("path.outdoor")).not.toBeNull();
    const axis = chart.shadowRoot!.querySelector(".outdoor-axis")!;
    expect(
      chart
        .shadowRoot!.querySelector(".outdoor-legend")!
        .textContent!.replace(/\s+/g, " ")
        .trim()
    ).toBe("Outdoor temperature (°F, right axis)");
    const labels = [...axis.querySelectorAll(".outdoor-value")];
    expect(labels.length).toBeGreaterThan(1);
    expect(labels.length).toBeLessThanOrEqual(4);
    expect(labels.every((l) => l.textContent!.endsWith("°"))).toBe(true);
  });
});
