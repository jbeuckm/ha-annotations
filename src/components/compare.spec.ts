import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import "./annotations-timeline";
import "./annotations-totals";
import "./annotation-editor";
import type { AnnotationsTimeline } from "./annotations-timeline";
import type { AnnotationsTotals } from "./annotations-totals";
import type { AnnotationEditor } from "./annotation-editor";
import type { AnnotationChart } from "./annotation-chart";
import { fakeHass, until } from "./test-hass";
import { resetContext } from "../lib/entity-context";
import type { CompareResult } from "../lib/api";

const H = 3_600_000;

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetContext();
});
afterEach(() => document.body.replaceChildren());

function compared(msg: Record<string, unknown>): CompareResult {
  const start = msg.start_ms as number;
  const end = msg.end_ms as number;
  return {
    start,
    end,
    compare_start: start - 7 * 24 * H,
    compare_end: end - 7 * 24 * H,
    against: msg.against as "week",
    so_far: false,
    currency: "USD",
    rows: [
      {
        entity_id: "sensor.gas",
        kind: "meter",
        unit: "ft³",
        now: { amount: 78, cost: 0.91, currency: "USD" },
        then: { amount: 66, cost: 0.78, currency: "USD" },
        change: {
          amount: { abs: 12, pct: 18.2 },
          cost: { abs: 0.13, pct: 16.7 },
        },
      },
    ],
  };
}

describe("Compare with… on the timeline", () => {
  it("draws the past faintly on each chart and says the difference", async () => {
    // Midday: just after midnight the last 24 h would be "yesterday".
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 13, 12, 7));
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const asked: Array<Record<string, unknown>> = [];
    const { hass } = fakeHass({
      "annotations/compare": (msg) => {
        asked.push(msg);
        return compared(msg);
      },
      "history/history_during_period": (msg) => {
        const start = Date.parse(msg.start_time as string);
        return {
          "sensor.gas": [
            { s: "1000", lu: start / 1000 },
            { s: "1010", lu: start / 1000 + 600 },
          ],
        };
      },
    });
    hass.locale = { language: "en-US" };
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    document.body.appendChild(el);
    el.addEntities(["sensor.gas"]);
    await until(() => !el["_loading"], "loaded");
    const select = el.shadowRoot!.querySelector<HTMLSelectElement>(
      "select[aria-label='Compare with']"
    )!;
    const names = [...select.options].map((o) => o.textContent!.trim());
    expect(names).toEqual([
      "Compare with…",
      "Previous 24 h",
      "Same time last week",
      "Same time last month",
      "Same time last year",
      "A custom start…",
    ]);
    select.value = "week";
    select.dispatchEvent(new Event("change"));
    await until(() => !!el.shadowRoot!.querySelector(".compare-note"), "note");
    expect(asked[0]).toMatchObject({
      entity_ids: ["sensor.gas"],
      against: "week",
    });
    expect(
      el.shadowRoot!.querySelector(".compare-note")!.textContent!.trim()
    ).toBe("vs last week: 12 ft³ more (up 18%) · $0.13 more");
    const chart = el.shadowRoot!.querySelector(
      "annotation-chart:not([lane])"
    ) as AnnotationChart;
    await until(() => chart.ghost.length > 0, "ghost");
    // Moved a week later, into the period shown.
    expect(chart.ghost[0][0]).toBeGreaterThanOrEqual(el.range.from - H);
    await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector("path.ghost")).not.toBeNull();
    select.value = "";
    select.dispatchEvent(new Event("change"));
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".compare-note")).toBeNull();
  });
});

describe("Compare with… in the editor", () => {
  it("compares the span on each ticked meter", async () => {
    const { hass } = fakeHass({
      "annotations/compare": (msg) => compared(msg),
    });
    hass.locale = { language: "en-US" };
    const el = document.createElement("annotation-editor") as AnnotationEditor;
    el.hass = hass;
    el.draft = {
      start: Date.now() - 2 * H,
      end: Date.now() - H,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
    };
    document.body.appendChild(el);
    await el.updateComplete;
    const select = el.shadowRoot!.querySelector<HTMLSelectElement>(
      "select.compare-with"
    )!;
    select.value = "week";
    select.dispatchEvent(new Event("change"));
    await until(() => !!el.shadowRoot!.querySelector(".compare-row"), "row");
    expect(
      el
        .shadowRoot!.querySelector(".compare-row")!
        .textContent!.replace(/\s+/g, " ")
        .trim()
    ).toBe("Gas vs last week: 12 ft³ more (up 18%) · $0.13 more");
  });
});

describe("Totals so far", () => {
  it("compares a week in progress with the same point last week by default, or all of it", async () => {
    const DAY = 24 * H;
    const start = Date.now() - 3 * DAY;
    const asked: Array<Record<string, unknown>> = [];
    const { hass } = fakeHass({
      "annotations/totals": (msg) => {
        asked.push(msg);
        const soFar = msg.compare === "elapsed";
        return {
          period: "week",
          start,
          end: start + 7 * DAY,
          previous_start: start - 7 * DAY,
          previous_end: soFar ? start - 4 * DAY : start,
          compare: msg.compare,
          so_far: soFar,
          include_one_offs: true,
          currency: "USD",
          priced: true,
          units: {},
          rows: [],
        };
      },
    });
    hass.locale = { language: "en-US" };
    const el = document.createElement(
      "annotations-totals"
    ) as AnnotationsTotals;
    el.hass = hass;
    document.body.appendChild(el);
    await until(
      () => !!el.shadowRoot!.querySelector(".so-far-switch"),
      "switch"
    );
    expect(asked[0]).toMatchObject({ compare: "elapsed" });
    const switchOn = el.shadowRoot!.querySelector(".so-far-switch")!;
    expect(switchOn.getAttribute("aria-checked")).toBe("true");
    expect(switchOn.textContent!.trim()).toBe("Last week, same time");
    expect(
      el.shadowRoot!.querySelector(".whole-switch")!.textContent!.trim()
    ).toBe("All of last week");
    expect(el.shadowRoot!.querySelector(".note")!.textContent).toContain(
      "compared with last week to the same time"
    );
    el.shadowRoot!.querySelector<HTMLButtonElement>(".whole-switch")!.click();
    await until(() => asked.length === 2, "whole week");
    expect(asked[1]).toMatchObject({ compare: "previous" });
  });
});

describe("Compare with… where history doesn't reach back", () => {
  function mountTimeline(then: Record<string, unknown>, stats: unknown[]) {
    const asked: string[] = [];
    const { hass } = fakeHass({
      "annotations/compare": (msg) => {
        const out = compared(msg);
        out.rows[0].then = then as never;
        out.rows[0].change = {
          amount: then.amount == null ? null : { abs: 12, pct: 18.2 },
          cost: null,
        };
        return out;
      },
      "history/history_during_period": (msg) => {
        asked.push("history");
        const start = Date.parse(msg.start_time as string);
        // State history only for the period shown, none a week back.
        return start > Date.now() - 2 * 24 * H
          ? { "sensor.gas": [{ s: "1000", lu: start / 1000 }] }
          : {};
      },
      "recorder/statistics_during_period": () => {
        asked.push("statistics");
        return { "sensor.gas": stats };
      },
    });
    hass.locale = { language: "en-US" };
    hass.states["sensor.gas"].attributes.state_class = "total_increasing";
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    document.body.appendChild(el);
    el.addEntities(["sensor.gas"]);
    return { el, asked };
  }

  it("draws last week from the hourly statistics, marked ≈ hourly", async () => {
    const begin = Date.now() - 7 * 24 * H - 20 * H;
    const { el, asked } = mountTimeline(
      { amount: 66, currency: "USD", hourly: true },
      [
        { start: begin, sum: 10 },
        { start: begin + H, sum: 16 },
      ]
    );
    await until(() => !el["_loading"], "loaded");
    el.compareWith({ against: "week" });
    await until(() => !!el.shadowRoot!.querySelector(".compare-note"), "note");
    expect(
      el.shadowRoot!.querySelector(".compare-note")!.textContent!.trim()
    ).toBe("vs last week: 12 ft³ more (up 18%) · ≈ hourly");
    expect(asked).toContain("statistics");
    const chart = el.shadowRoot!.querySelector(
      "annotation-chart:not([lane])"
    ) as AnnotationChart;
    await until(() => chart.ghost.length === 2, "ghost from statistics");
    // Each hour's sum at its end, a week later.
    expect(chart.ghost[0][0]).toBe(begin + H + 7 * 24 * H);
  });

  it("says there were no readings rather than dropping the note", async () => {
    const { el } = mountTimeline({ amount: null }, []);
    await until(() => !el["_loading"], "loaded");
    el.compareWith({ against: "week" });
    await until(() => !!el.shadowRoot!.querySelector(".compare-note"), "note");
    expect(
      el.shadowRoot!.querySelector(".compare-note")!.textContent!.trim()
    ).toBe("No readings for last week");
  });
});

describe("Compare with… a custom start in the editor", () => {
  it("offers a custom start, as the timeline does", async () => {
    const asked: Array<Record<string, unknown>> = [];
    const { hass } = fakeHass({
      "annotations/compare": (msg) => {
        asked.push(msg);
        return compared(msg);
      },
    });
    hass.locale = { language: "en-US" };
    const el = document.createElement("annotation-editor") as AnnotationEditor;
    el.hass = hass;
    const start = Date.now() - 2 * H;
    el.draft = {
      start,
      end: start + H,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
    };
    document.body.appendChild(el);
    await el.updateComplete;
    const select = el.shadowRoot!.querySelector<HTMLSelectElement>(
      "select.compare-with"
    )!;
    expect([...select.options].map((o) => o.textContent!.trim())).toContain(
      "A custom start…"
    );
    select.value = "custom";
    select.dispatchEvent(new Event("change"));
    await until(() => asked.length === 1, "asked");
    expect(asked[0]).toMatchObject({
      against: "custom",
      compare_start_ms: start - 7 * 24 * H,
    });
    await el.updateComplete;
    const input = el.shadowRoot!.querySelector<HTMLInputElement>(
      "input.compare-start"
    )!;
    input.value = "2026-12-01T08:00";
    input.dispatchEvent(new Event("change"));
    await until(() => asked.length === 2, "asked again");
    expect(asked[1].compare_start_ms).toBe(
      new Date("2026-12-01T08:00").getTime()
    );
  });
});

describe("Today on the timeline", () => {
  it("compares today so far with yesterday to the same time", async () => {
    const asked: Array<Record<string, unknown>> = [];
    const { hass } = fakeHass({
      "annotations/compare": (msg) => {
        asked.push(msg);
        return compared(msg);
      },
    });
    hass.locale = { language: "en-US" };
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    document.body.appendChild(el);
    el.addEntities(["sensor.gas"]);
    await until(() => !el["_loading"], "loaded");
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.day-today"
    )!.click();
    await el.updateComplete;
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    expect(el.range.from).toBe(midnight.getTime());
    expect(
      el
        .shadowRoot!.querySelector("button.day-today")!
        .getAttribute("aria-pressed")
    ).toBe("true");
    const select = el.shadowRoot!.querySelector<HTMLSelectElement>(
      "select[aria-label='Compare with']"
    )!;
    expect(select.options[1].textContent!.trim()).toBe("Yesterday, same time");
    el.compareWith({ against: "previous" });
    await until(() => asked.length > 0, "asked");
    // The whole day, compared as far as it has got.
    const tomorrow = new Date(midnight);
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(asked[0]).toMatchObject({
      against: "previous",
      start_ms: midnight.getTime(),
      end_ms: tomorrow.getTime(),
    });
    await until(() => !!el.shadowRoot!.querySelector(".compare-note"), "note");
    expect(
      el.shadowRoot!.querySelector(".compare-note")!.textContent!.trim()
    ).toMatch(/^vs yesterday: /);
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.day-yesterday"
    )!.click();
    await el.updateComplete;
    expect(el.range).toEqual({
      from: midnight.getTime() - 24 * H,
      to: midnight.getTime(),
    });
  });
});
