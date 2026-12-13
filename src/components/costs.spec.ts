import { afterEach, describe, expect, it } from "vitest";
import "./annotation-chart";
import "./annotation-editor";
import "./annotations-library";
import type { AnnotationChart } from "./annotation-chart";
import { carrierTotal, type AnnotationEditor } from "./annotation-editor";
import type { AnnotationsLibrary } from "./annotations-library";
import { meterText, totalText } from "./annotations-list";
import { lastChange } from "./quick-annotate";
import { fakeHass, until } from "./test-hass";
import { costSuffix, formatCost, noCostText } from "../lib/format";
import type { Annotation, Cost } from "../lib/types";

const M = 60_000;
const T = Date.UTC(2026, 11, 9, 13, 0);

const cost = (value: number, source = "gas:sensor.gas"): Cost => ({
  cost: value,
  currency: "USD",
  source,
  via: "fixed",
});

const SHOWER: Annotation = {
  id: "a1",
  start: T,
  end: T + 15 * M,
  label: "shower",
  note: "",
  tags: [],
  entity_ids: ["sensor.water", "sensor.gas"],
  color: null,
  parts: {
    "sensor.water": { amount: 20, start: null, end: null },
    "sensor.gas": { amount: 18, start: null, end: null },
  },
  costs: {
    "sensor.water": cost(0.25, "water:sensor.water"),
    "sensor.gas": cost(0.21),
  },
  cost: { total: 0.46, currency: "USD" },
};

afterEach(() => document.body.replaceChildren());

describe("costs", () => {
  it("formats money in the currency", () => {
    expect(formatCost(0.2149, "USD", "en-US")).toBe("$0.21");
    expect(costSuffix(null)).toBe("");
    expect(costSuffix(cost(1.8), "en-US")).toBe(" · $1.80");
  });

  it("says a power sensor is at the grid price, and an earliest price", () => {
    expect(costSuffix({ ...cost(0.18), grid_price: true }, "en-US")).toBe(
      " · $0.18 at grid price"
    );
    expect(costSuffix({ ...cost(0.22), approx: "earliest" }, "en-US")).toBe(
      " · ≈$0.22 (earliest known price)"
    );
  });

  it("says why there is no cost", () => {
    const opts = {
      language: "en-US",
      timeZone: "America/Chicago",
      hour12: false,
    };
    expect(noCostText({ reason: "no_price" })).toBe("no price configured");
    expect(noCostText({ reason: "unmatched" })).toBe(
      "not matched to an Energy source"
    );
    expect(
      noCostText(
        { reason: "no_price_before", since: Date.UTC(2026, 11, 10, 6, 38) },
        opts
      )
    ).toBe("no price before Dec 10, 00:38");
  });

  it("counts each carrier once, preferring the Energy source meter", () => {
    const gateway: Cost = {
      ...cost(0.18, "electricity:sensor.grid"),
      grid_price: true,
    };
    const grid: Cost = {
      ...cost(0.19, "electricity:sensor.grid"),
      source_meter: true,
    };
    expect(carrierTotal([gateway, grid, cost(0.21)])).toBeCloseTo(0.4);
    expect(carrierTotal([gateway, cost(0.21)])).toBeCloseTo(0.39);
  });

  it("shows why a meter has no cost in the List, on hover or a tap", async () => {
    const { hass } = fakeHass({
      "annotations/list": () => ({
        annotations: [
          {
            ...SHOWER,
            costs: { "sensor.water": cost(0.25, "water:sensor.water") },
            cost_missing: { "sensor.gas": { reason: "no_price" } },
          },
        ],
      }),
    });
    hass.locale = { language: "en-US" };
    await import("./annotations-list");
    const list = document.createElement("annotations-list") as HTMLElement & {
      hass: unknown;
    };
    list.hass = hass;
    document.body.appendChild(list);
    await until(() => !!list.shadowRoot?.querySelector("button.no-cost"), "—");
    const dash = list.shadowRoot!.querySelector<HTMLElement>("button.no-cost")!;
    expect(dash.title).toBe("no price configured");
    dash.click();
    expect(dash.hasAttribute("open")).toBe(true);
    expect(dash.textContent).toContain("no price configured");
  });

  it("shows each meter's cost and the total in the List", () => {
    const { hass } = fakeHass();
    hass.locale = { language: "en-US" };
    expect(meterText(hass, SHOWER, "sensor.gas")).toBe("Gas 18 ft³ · $0.21");
    expect(meterText(hass, SHOWER, "sensor.water")).toBe(
      "Water 20 gal · $0.25"
    );
    expect(totalText(hass, SHOWER)).toBe(" · total $0.46");
    // No price: nothing, not a guess.
    const unpriced = { ...SHOWER, costs: undefined, cost: undefined };
    expect(meterText(hass, unpriced, "sensor.gas")).toBe("Gas 18 ft³");
    expect(totalText(hass, unpriced)).toBe("");
  });

  it("puts the cost in the chart's label and readout", async () => {
    const chart = document.createElement("annotation-chart") as AnnotationChart;
    chart.entityId = "sensor.gas";
    chart.unit = "ft³";
    chart.cumulative = true;
    chart.time = { language: "en-US", timeZone: "UTC" };
    chart.range = { from: T - 60 * M, to: T + 60 * M };
    chart.points = [
      [T - 60 * M, 1000],
      [T + 15 * M, 1018],
    ];
    chart.annotations = [SHOWER];
    document.body.appendChild(chart);
    await chart.updateComplete;
    const text = chart.shadowRoot!.textContent ?? "";
    expect(text).toContain("18 ft³ · $0.21");
  });

  it("prices the editor's parts and totals them", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/price": (msg) => ({
        costs: (msg.items as { entity_id: string; amount: number }[]).map(
          (i) =>
            i.entity_id === "sensor.gas"
              ? cost(i.amount * 0.012)
              : cost(i.amount * 0.0125, "water:sensor.water")
        ),
      }),
    });
    hass.locale = { language: "en-US" };
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.draft = {
      id: "a1",
      start: T,
      end: T + 15 * M,
      label: "shower",
      note: "",
      tags: [],
      entity_ids: ["sensor.water", "sensor.gas"],
      parts: {
        "sensor.water": { amount: 20, start_ms: T, end_ms: T + 10 * M },
        "sensor.gas": { amount: 18, start_ms: T + M, end_ms: T + 15 * M },
      },
    };
    document.body.appendChild(editor);
    await until(
      () => (editor.shadowRoot?.textContent ?? "").includes("total"),
      "costs"
    );
    const text = (editor.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Water · 20 gal · $0.25");
    expect(text).toContain("Gas · 18 ft³ · $0.22");
    expect(text).toContain("total $0.47");
    const asked = sendMessagePromise.mock.calls
      .map(([m]) => m)
      .find((m) => m.type === "annotations/price")!;
    expect(asked.items).toEqual([
      {
        entity_id: "sensor.water",
        amount: 20,
        start_ms: T,
        end_ms: T + 15 * M,
      },
      {
        entity_id: "sensor.gas",
        amount: 18,
        // Every meter over the annotation's span.
        start_ms: T,
        end_ms: T + 15 * M,
      },
    ]);
  });

  it("shows nothing in the editor when no price applies", async () => {
    const { hass } = fakeHass({
      "annotations/price": () => ({ costs: [null] }),
    });
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.draft = {
      start: T,
      end: T + 15 * M,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
      amount: 18,
    };
    document.body.appendChild(editor);
    await editor.updateComplete;
    await new Promise((r) => setTimeout(r, 20));
    const text = editor.shadowRoot!.textContent ?? "";
    expect(text).toContain("≈18 ft³");
    expect(text).not.toContain("$");
  });

  it("gives a known change's typical cost in the Library", async () => {
    const { hass } = fakeHass({
      "annotations/library": () => ({
        library: {
          known: [
            {
              entity_id: "sensor.gas",
              label: "shower",
              count: 6,
              amount: { low: 12, median: 13, high: 14 },
              minutes: null,
              when: "mornings",
              typical: "12–14 ft³",
              last: T,
              examples: [],
              forgotten: false,
              typical_cost: { cost: 0.16, currency: "USD" },
            },
          ],
          starters: [],
        },
      }),
    });
    hass.locale = { language: "en-US" };
    const el = document.createElement(
      "annotations-library"
    ) as AnnotationsLibrary;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector("tr"), "rows");
    const text = (el.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("12–14 ft³ · about $0.16 each at the current price");
  });

  it("adds the cost to a tile's last change", async () => {
    const { hass } = fakeHass({
      "annotations/changes": () => ({
        changes: [
          {
            start_ms: T,
            end_ms: T + 12 * M,
            kind: "usage",
            amount: 18,
            suggestions: [],
          },
        ],
      }),
      "annotations/price": () => ({ costs: [cost(0.21)] }),
    });
    hass.locale = { language: "en-US", time_format: "24" };
    hass.config = { time_zone: "UTC" };
    const found = await lastChange(hass, "sensor.gas", T + 60 * M);
    expect(found?.text).toMatch(/^18 ft³ · \$0\.21 · 13:00/);
  });
});
