import { afterEach, describe, expect, it } from "vitest";
import "./annotations-totals";
import type { AnnotationsTotals } from "./annotations-totals";
import { fakeHass, until } from "./test-hass";
import {
  amountsText,
  changeText,
  chartMetric,
  headline,
  pctText,
} from "../lib/totals";
import type { Totals, TotalsRow } from "../lib/types";

const DAY = 86_400_000;
const MON = Date.UTC(2026, 11, 7, 6); // Monday, midnight in Chicago

function row(over: Partial<TotalsRow>): TotalsRow {
  return {
    key: "shower",
    label: "Shower",
    count: 7,
    one_offs: 0,
    unpriced: 0,
    entity_ids: ["sensor.water", "sensor.gas"],
    amounts: { "sensor.water": 140, "sensor.gas": 126 },
    cost: 3.27,
    currency: "USD",
    previous: {
      count: 5,
      amounts: { "sensor.water": 100, "sensor.gas": 90 },
      cost: 2.18,
      currency: "USD",
    },
    change: {
      count: { abs: 2, pct: 40 },
      cost: { abs: 1.09, pct: 50 },
      amounts: { "sensor.water": { abs: 40, pct: 40 } },
    },
    ...over,
  };
}

const TOTALS: Totals = {
  period: "week",
  start: MON,
  end: MON + 7 * DAY,
  previous_start: MON - 7 * DAY,
  previous_end: MON,
  include_one_offs: true,
  currency: "USD",
  priced: true,
  units: { "sensor.water": "gal", "sensor.gas": "ft³" },
  rows: [
    row({}),
    row({
      key: "plumber",
      label: "Plumber",
      count: 1,
      one_offs: 1,
      amounts: { "sensor.water": 40 },
      cost: 0.5,
      previous: { count: 0, amounts: {}, cost: null, currency: null },
      change: {
        count: { abs: 1, pct: null },
        cost: { abs: 0.5, pct: null },
        amounts: {},
      },
    }),
    row({
      key: "__unlabeled__",
      label: "Unlabeled",
      unlabeled: true,
      count: 0,
      amounts: { "sensor.water": 35 },
      cost: 0.44,
      previous: {
        count: 0,
        amounts: { "sensor.water": 30 },
        cost: 0.38,
        currency: "USD",
      },
      change: {
        count: null,
        cost: { abs: 0.06, pct: 15.8 },
        amounts: {},
      },
    }),
  ],
};

async function mount(totals = TOTALS, locale: Record<string, string> = {}) {
  const { hass, sendMessagePromise } = fakeHass({
    "annotations/totals": (msg) => ({
      ...totals,
      include_one_offs: msg.include_one_offs,
      rows: msg.include_one_offs
        ? totals.rows
        : totals.rows.filter((r) => !r.one_offs),
    }),
  });
  hass.locale = { language: "en-US", ...locale };
  hass.config = { time_zone: "America/Chicago" };
  const el = document.createElement("annotations-totals") as AnnotationsTotals;
  el.hass = hass;
  document.body.appendChild(el);
  await until(() => !!el.shadowRoot?.querySelector("tbody tr"), "rows");
  return { el, sendMessagePromise };
}

const text = (el: Element) =>
  (el.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");

afterEach(() => document.body.replaceChildren());

describe("annotations-totals", () => {
  it("lists each label's count, amounts, cost and change", async () => {
    const { el, sendMessagePromise } = await mount();
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/totals",
        period: "week",
        include_one_offs: true,
      })
    );
    const rows = [...el.shadowRoot!.querySelectorAll("tbody tr")].map((r) =>
      (r.textContent ?? "").replace(/\s+/g, " ").trim()
    );
    expect(rows[0]).toContain("Shower");
    expect(rows[0]).toContain("140 gal · 126 ft³");
    expect(rows[0]).toContain("$3.27");
    expect(rows[0]).toContain("$1.09 more (up 50%)");
    expect(rows[0]).toContain("last week: 5× · 100 gal · 90 ft³ · $2.18");
    expect(rows[1]).toContain("1 one-off");
    expect(rows[1]).toContain("new");
    // Nothing before: a "new" chip only, no "last week: 0×" line.
    expect(rows[1]).not.toContain("0×");
    expect(rows[1]).not.toContain("last week");
    expect(
      el.shadowRoot!.querySelectorAll("tbody tr")[1].querySelector(".new-chip")
    ).not.toBeNull();
    // Nothing before is not a rise: "new" is neutral, not red.
    const fresh = el.shadowRoot!.querySelectorAll("tbody tr")[1];
    expect(fresh.querySelector(".change .up")).toBeNull();
    expect(rows[2]).toContain("Unlabeled");
    expect(rows[2]).toContain("meters' use outside any annotation");
    expect(text(el)).toContain("Mon, Dec 7 – Sun, Dec 13");
  });

  it("says a period still in progress is so far", async () => {
    const now = Date.now();
    const { el } = await mount({
      ...TOTALS,
      start: now - 2 * DAY,
      end: now + 5 * DAY,
      previous_start: now - 9 * DAY,
      previous_end: now - 2 * DAY,
    });
    expect(text(el)).toContain("· so far");
    expect(text(el)).toContain(
      "This week so far, compared with all of last week"
    );
  });

  it("says nothing about so far for a period that is over", async () => {
    const { el } = await mount({
      ...TOTALS,
      start: MON - 7 * DAY,
      end: MON,
      previous_start: MON - 14 * DAY,
      previous_end: MON - 7 * DAY,
    });
    expect(text(el)).not.toContain("so far");
    expect(text(el)).toContain("Compared with");
  });

  it("draws a bar per label with its axis titled and in the currency", async () => {
    const { el } = await mount();
    const chart = el.shadowRoot!.querySelector("figure")!;
    expect(chart.querySelector("figcaption")!.textContent).toContain(
      "Cost (USD) per label"
    );
    expect(chart.querySelector(".axis-title")!.textContent).toBe("Cost (USD)");
    expect(chart.querySelector(".y-title")!.textContent).toBe("Label");
    const ticks = [...chart.querySelectorAll(".axis span")].map(
      (s) => s.textContent
    );
    expect(ticks[0]).toBe("$0");
    // Labels only; Unlabeled is in the table.
    expect(chart.querySelectorAll(".track")).toHaveLength(2);
    const widths = [...chart.querySelectorAll<HTMLElement>(".bar")].map((b) =>
      parseFloat(b.style.width)
    );
    // The costliest is the longest, and each is in proportion.
    expect(widths[0]).toBeGreaterThan(widths[1]);
    expect(widths[1] / widths[0]).toBeCloseTo(0.5 / 3.27, 2);
    expect(text(el)).toContain("This week");
    expect(text(el)).toContain("Previous week");
  });

  it("lists in the legend only the bars drawn", async () => {
    const fresh = {
      ...TOTALS,
      rows: TOTALS.rows.map((r) =>
        r.unlabeled
          ? r
          : {
              ...r,
              previous: { count: 0, amounts: {}, cost: null, currency: null },
            }
      ),
    };
    const { el } = await mount(fresh);
    const legend = el.shadowRoot!.querySelector("figure .legend")!;
    expect(legend.textContent).toContain("This week");
    expect(legend.textContent).not.toContain("Previous");
  });

  it("leaves room between the count and what was used", async () => {
    const { el } = await mount();
    const cells = [...el.shadowRoot!.querySelectorAll("tbody tr")][0].children;
    expect(cells[1].className).toBe("num");
    expect(cells[2].className).toBe("used-col");
    const css = (
      el.constructor as unknown as { styles: Array<{ cssText: string }> }
    ).styles
      .map((s) => s.cssText)
      .join("\n");
    expect(css).toMatch(
      /td\.num \+ td\.used-col[^{]*\{[^}]*padding-left: 24px/
    );
  });

  it("leaves one-offs out when unticked", async () => {
    const { el, sendMessagePromise } = await mount();
    const box = el.shadowRoot!.querySelector<HTMLInputElement>(".one-offs")!;
    box.checked = false;
    box.dispatchEvent(new Event("change"));
    await until(() => !text(el).includes("Plumber"), "no plumber");
    expect(sendMessagePromise).toHaveBeenLastCalledWith(
      expect.objectContaining({ include_one_offs: false })
    );
  });

  it("asks for the period chosen, and steps back a period", async () => {
    const { el, sendMessagePromise } = await mount();
    const month = [
      ...el.shadowRoot!.querySelectorAll<HTMLButtonElement>("[role=radio]"),
    ].find((b) => b.textContent?.trim() === "Month")!;
    month.click();
    await until(
      () => sendMessagePromise.mock.calls.some(([m]) => m.period === "month"),
      "month"
    );
    await until(() => text(el).includes("vs last month"), "month view");
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "[aria-label='Previous month']"
    )!.click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => m.period === "month" && m.anchor_ms === MON - (7 * DAY) / 2
        ),
      "previous"
    );
    const custom = [
      ...el.shadowRoot!.querySelectorAll<HTMLButtonElement>("[role=radio]"),
    ].find((b) => b.textContent?.trim() === "Custom")!;
    custom.click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) =>
            m.period === "custom" && Number(m.end_ms) > Number(m.start_ms)
        ),
      "custom"
    );
  });

  it("shows a partial cost, why one has none, and a jump to look at", async () => {
    const since = MON + 2 * DAY + 38 * 60_000;
    const at = MON + 3 * DAY + 8 * 3_600_000;
    const { el } = await mount({
      ...TOTALS,
      rows: [
        row({
          key: "dryer",
          label: "Dryer",
          cost: null,
          unpriced: 2,
          why: { reason: "unmatched" },
          change: { count: null, cost: null, amounts: {} },
        }),
        row({
          key: "__unlabeled__",
          label: "Unlabeled",
          unlabeled: true,
          amounts: { "sensor.gas": 1400 },
          cost: 12.5,
          partial_since: since,
          jumps: [{ entity_id: "sensor.gas", at, amount: 824, unit: "ft³" }],
        }),
      ],
    });
    const [dryer, rest] = [...el.shadowRoot!.querySelectorAll("tbody tr")];
    const dash = dryer.querySelector<HTMLElement>("button.no-cost")!;
    expect(dash.title).toBe("not matched to an Energy source");
    dash.click();
    expect(dash.hasAttribute("open")).toBe(true);
    const t = (rest.textContent ?? "").replace(/\s+/g, " ");
    expect(t).toContain("≥ $12.50");
    expect(t).toContain("(partial: no price before Dec 9, 12:38 AM)");
    expect(t).toContain("includes a jump of 824 ft³ on Dec 10, 8:00 AM · View");
    const shown: unknown[] = [];
    el.addEventListener("show-span", (e) =>
      shown.push((e as CustomEvent).detail)
    );
    rest.querySelector<HTMLAnchorElement>(".jump a")!.click();
    expect(shown).toEqual([
      { entity_id: "sensor.gas", start: at - 1_800_000, end: at + 1_800_000 },
    ]);
  });

  it("says how to get costs when no price is set", async () => {
    const unpriced: Totals = {
      ...TOTALS,
      priced: false,
      rows: [
        row({
          cost: null,
          previous: { ...row({}).previous, cost: null },
          change: { count: { abs: 2, pct: 40 }, cost: null, amounts: {} },
        }),
      ],
    };
    const { el } = await mount(unpriced);
    expect(text(el)).toContain("Set prices in the Energy dashboard");
    // Not priced and two units: the bars are how many times.
    expect(el.shadowRoot!.querySelector(".axis-title")!.textContent).toBe(
      "Times annotated"
    );
    expect(text(el)).toContain("2× more (up 40%)");
  });
});

describe("Totals headline", () => {
  const meters = [
    {
      entity_id: "sensor.grid",
      kind: "electricity",
      unit: "kWh",
      now: { amount: 120, cost: 30, currency: "USD" },
      previous: { amount: 100, cost: 25, currency: "USD" },
    },
    {
      entity_id: "sensor.gas",
      kind: "gas",
      unit: "ft³",
      now: { amount: 412, cost: 4.94, currency: "USD" },
      previous: { amount: 500, cost: 6, currency: "USD" },
    },
    {
      entity_id: "sensor.water",
      kind: "water",
      unit: "gal",
      now: { amount: 35, cost: null, currency: null },
      previous: null,
    },
  ];

  it("adds up the cost, and gives a line per meter type", () => {
    const h = headline(meters, (id) => id, "en-US")!;
    expect(h.now).toBe("$34.94");
    expect(h.before).toBe("$31.00");
    expect(h.change).toBe("13% more");
    expect(h.direction).toBe(1);
    expect(h.lines.map((l) => l.name)).toEqual(["Electricity", "Gas", "Water"]);
    expect(h.lines[1].now).toBe("412 ft³ · $4.94");
    expect(h.lines[1].change).toBe("18% less");
    // Nothing before: no delta.
    expect(h.lines[2].before).toBe("");
    expect(h.lines[2].change).toBe("");
  });

  it("names each meter when a kind has two, and never adds them", () => {
    const two = [meters[0], { ...meters[0], entity_id: "sensor.solar_house" }];
    const h = headline(two, (id) => `Name of ${id}`, "en-US")!;
    expect(h.lines.map((l) => l.name)).toEqual([
      "Name of sensor.grid",
      "Name of sensor.solar_house",
    ]);
  });

  it("says a percent only with something before", () => {
    expect(pctText(5, null)).toBe("");
    expect(pctText(5, 0)).toBe("");
    expect(pctText(5, 5)).toBe("about the same");
    expect(pctText(4, 5)).toBe("20% less");
  });

  it("rounds a half away from zero, as the Weather box does", () => {
    expect(pctText(170.5, 100)).toBe("71% more");
    expect(pctText(29.5, 100)).toBe("71% less");
  });

  it("says the use beside the cost, as the Weather box speaks of use", () => {
    const h = headline(
      [
        {
          entity_id: "sensor.grid",
          kind: "electricity",
          unit: "kWh",
          now: {
            amount: 289.7,
            cost: 40.09,
            currency: "USD",
            partial_since: null,
          },
          previous: {
            amount: 169.5,
            cost: 23.36,
            currency: "USD",
            partial_since: null,
          },
        },
      ],
      (id) => id,
      "en-US"
    )!;
    expect(h.lines[0].use).toBe("71% more");
    expect(h.lines[0].change).toBe("72% more");
  });

  it("says the percent once when use and cost agree", () => {
    const f = (amount: number, cost: number) => ({
      amount,
      cost,
      currency: "USD",
      partial_since: null,
    });
    const h = headline(
      [
        {
          entity_id: "sensor.gas",
          kind: "gas",
          unit: "ft³",
          now: f(676, 6.01),
          previous: f(719, 6.39),
        },
      ],
      (id) => id,
      "en-US"
    )!;
    expect(h.lines[0].change).toBe("6% less");
    expect(h.lines[0].use).toBe("");
  });

  it("heads the table with this period beside the last", async () => {
    const { el } = await mount({ ...TOTALS, meters, so_far: true });
    const lead = el.shadowRoot!.querySelector(".headline .lead");
    expect(lead?.textContent).toContain("$34.94");
    // Always a second line: last week to this point, or why not.
    const said = (
      el.shadowRoot!.querySelector(".headline .lead-before")?.textContent ?? ""
    ).replace(/\s+/g, " ");
    // This week against last, in words: never a bare sign beside last
    // week's figure, which reads backwards.
    expect(said.trim()).toBe("13% more than last week by now ($31.00)");
    expect(said).not.toMatch(/[+−]\d/);
    expect(el.shadowRoot!.querySelectorAll(".kinds li")).toHaveLength(3);
  });
});

describe("totals text", () => {
  const UNITS = {
    "sensor.gateway": "kWh",
    "sensor.grid": "kWh",
    "sensor.water": "gal",
    "sensor.gas": "ft³",
  };
  const NAMES: Record<string, string> = {
    "sensor.gateway": "Gateway",
    "sensor.grid": "Grid import",
  };
  const name = (id: string) => NAMES[id] ?? id;

  it("lists each meter's amount in a steady order", () => {
    expect(
      amountsText(
        { "sensor.gateway": 10.24, "sensor.water": 140, "sensor.gas": 0 },
        UNITS,
        name
      )
    ).toBe("140 gal · 10.2 kWh");
  });

  it("never adds kWh from two meters: each is named", () => {
    expect(
      amountsText({ "sensor.gateway": 1.5, "sensor.grid": 1.52 }, UNITS, name)
    ).toBe("Gateway 1.5 kWh · Grid import 1.52 kWh");
  });

  it("says a change with its sign and percent", () => {
    const f = (n: number) => `$${n.toFixed(2)}`;
    expect(changeText({ abs: -0.5, pct: -25 }, f, true)).toBe(
      "$0.50 less (down 25%)"
    );
    expect(changeText({ abs: 0, pct: 0 }, f, true)).toBe("no change");
    expect(changeText({ abs: 2, pct: null }, f, false)).toBe("new");
  });

  it("charts the amount when nothing is priced and there is one unit", () => {
    const one: Totals = {
      ...TOTALS,
      rows: [
        row({
          amounts: { "sensor.water": 10 },
          cost: null,
          previous: {
            count: 1,
            amounts: { "sensor.water": 5 },
            cost: null,
            currency: null,
          },
        }),
      ],
    };
    expect(chartMetric(one).title).toBe("Used (gal)");
  });
});

describe("Totals before state history", () => {
  it("is not new where last week had use, and marks hourly figures", async () => {
    const { el } = await mount({
      ...TOTALS,
      rows: [
        row({
          key: "__unlabeled__",
          label: "Unlabeled",
          unlabeled: true,
          count: 0,
          amounts: { "sensor.water": 35 },
          cost: 0.44,
          previous: {
            count: 0,
            amounts: { "sensor.water": 30 },
            cost: null,
            currency: null,
            hourly: true,
          },
          change: { count: null, cost: { abs: 0.44, pct: null }, amounts: {} },
        }),
        row({
          previous: {
            count: 3,
            amounts: {},
            cost: null,
            currency: null,
          },
          change: {
            count: { abs: 4, pct: 133 },
            cost: { abs: 3.27, pct: null },
            amounts: {},
          },
        }),
      ],
    });
    const rows = [...el.shadowRoot!.querySelectorAll("tbody tr")].map((r) =>
      (r.textContent ?? "").replace(/\s+/g, " ").trim()
    );
    const shower = rows.find((r) => r.includes("Shower"))!;
    const unlabeled = rows.find((r) => r.includes("Unlabeled"))!;
    expect(shower).not.toContain("new");
    expect(shower).toContain("4× more");
    expect(unlabeled).not.toContain("new");
    expect(unlabeled).toContain("30 gal (≈ hourly)");
  });

  it("offers Today and Yesterday", async () => {
    const { el, sendMessagePromise } = await mount();
    const radio = (name: string) =>
      [
        ...el.shadowRoot!.querySelectorAll<HTMLButtonElement>("[role=radio]"),
      ].find((b) => b.textContent?.trim() === name)!;
    radio("Yesterday").click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) =>
            m.period === "day" && Number(m.anchor_ms) < Date.now() - DAY / 2
        ),
      "yesterday"
    );
    radio("Today").click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) =>
            m.period === "day" &&
            Math.abs(Number(m.anchor_ms) - Date.now()) < 60_000
        ),
      "today"
    );
  });
});

describe("Totals headline, partly priced", () => {
  it("gives no percent for a sum missing a price, and compares that meter by amount", async () => {
    const { headline } = await import("../lib/totals");
    const found = headline(
      [
        {
          entity_id: "sensor.gas",
          kind: "gas",
          unit: "ft³",
          now: {
            amount: 4663,
            cost: 99.38,
            currency: "USD",
            partial_since: null,
          },
          previous: {
            amount: 3463,
            cost: 0,
            currency: "USD",
            partial_since: 1,
          },
        },
      ],
      (id) => id,
      "en-US"
    )!;
    expect(found.before).toBe("≥ $0.00");
    expect(found.change).toBe("");
    expect(found.lines[0].change).toBe("35% more");
  });
});

describe("Totals headline, before the readings", () => {
  const meter = (previous: Record<string, unknown> | null) => ({
    entity_id: "sensor.gas",
    kind: "gas",
    unit: "ft³",
    now: { amount: 400, cost: 17.74, currency: "USD", partial_since: null },
    previous: previous as never,
  });

  it("says plainly when last week had no readings", async () => {
    const { headline } = await import("../lib/totals");
    const found = headline([meter(null)], (id) => id, "en-US")!;
    expect(found.before).toBe("");
    expect(found.beforeReason).toBe("no readings");
  });

  it("marks last week from hourly statistics and the earliest price as ≈", async () => {
    const { headline } = await import("../lib/totals");
    const found = headline(
      [
        meter({
          amount: 380,
          cost: 16.2,
          currency: "USD",
          partial_since: null,
          hourly: true,
          approx: "earliest",
          from_ms: null,
        }),
      ],
      (id) => id,
      "en-US"
    )!;
    expect(found.before).toBe("≈ $16.20");
    expect(found.beforeNote).toEqual({
      hourly: true,
      approx: true,
      from: null,
    });
    expect(found.lines[0].before).toBe("≈ 380 ft³ · ≈ $16.20");
    expect(found.change).toBe("10% more");
  });
});

describe("Totals headline, like for like", () => {
  const when = (ms: number) =>
    new Date(ms).toLocaleString("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
      hour: "numeric",
    });
  const DEC9 = Date.UTC(2026, 11, 9, 15);

  it("never gives a percent between a lower bound and a whole figure", async () => {
    const { headline } = await import("../lib/totals");
    // This week's readings begin Wednesday: its figures are at least.
    const found = headline(
      [
        {
          entity_id: "sensor.gas",
          kind: "gas",
          unit: "ft³",
          now: {
            amount: 1724,
            cost: 19.26,
            currency: "USD",
            from_ms: DEC9,
            approx: "earliest",
          },
          previous: { amount: 1910, cost: 21.4, currency: "USD" },
        },
      ],
      (id) => id,
      "en-US",
      when
    )!;
    expect(found.now).toBe("≥ $19.26");
    expect(found.change).toBe("");
    expect(found.why).toBe("Gas: readings begin Dec 9, 3 PM");
    expect(found.lines[0].now).toBe("≥ 1,724 ft³ · ≥ $19.26");
    expect(found.lines[0].change).toBe("");
    expect(found.lines[0].why).toBe("readings begin Dec 9, 3 PM");
  });

  it("compares by cost when both are priced by the same rule, ≈ or not", async () => {
    const { headline } = await import("../lib/totals");
    const found = headline(
      [
        {
          entity_id: "sensor.grid",
          kind: "electricity",
          unit: "kWh",
          now: { amount: 160, cost: 29.5, currency: "USD", approx: "earliest" },
          previous: { amount: 152, cost: 28.17, currency: "USD", hourly: true },
        },
      ],
      (id) => id,
      "en-US",
      when
    )!;
    expect(found.now).toBe("≈ $29.50");
    expect(found.before).toBe("≈ $28.17");
    expect(found.change).toBe("5% more");
  });

  it("compares amounts only when part of a side has no price, and says so", async () => {
    const { headline } = await import("../lib/totals");
    const found = headline(
      [
        {
          entity_id: "sensor.gas",
          kind: "gas",
          unit: "ft³",
          now: { amount: 1640, cost: 15, currency: "USD", partial_since: DEC9 },
          previous: { amount: 1910, cost: 21.4, currency: "USD" },
        },
      ],
      (id) => id,
      "en-US",
      when
    )!;
    expect(found.change).toBe("");
    expect(found.why).toBe("part of it has no price");
    expect(found.lines[0].basis).toBe("amount");
    expect(found.lines[0].change).toBe("14% less");
  });

  it("says which meter had nothing then, and doesn't compare the sums", async () => {
    const { headline } = await import("../lib/totals");
    const found = headline(
      [
        {
          entity_id: "sensor.grid",
          kind: "electricity",
          unit: "kWh",
          now: { amount: 160, cost: 29.5, currency: "USD" },
          previous: { amount: 152, cost: 28.17, currency: "USD" },
        },
        {
          entity_id: "sensor.gas",
          kind: "gas",
          unit: "ft³",
          now: { amount: 1724, cost: 19.26, currency: "USD" },
          previous: null,
        },
      ],
      (id) => id,
      "en-US",
      when
    )!;
    expect(found.change).toBe("");
    expect(found.why).toBe("Gas had no readings then");
    expect(found.lines[0].change).toBe("5% more");
  });

  it("treats hours with no readings as a lower bound", async () => {
    const { headline } = await import("../lib/totals");
    const found = headline(
      [
        {
          entity_id: "sensor.grid",
          kind: "electricity",
          unit: "kWh",
          now: {
            amount: 160,
            cost: 29.5,
            currency: "USD",
            gap: [DEC9 - 3 * 3_600_000, DEC9],
          },
          previous: { amount: 152, cost: 28.17, currency: "USD" },
        },
      ],
      (id) => id,
      "en-US",
      when
    )!;
    expect(found.now).toBe("≥ $29.50");
    expect(found.change).toBe("");
    expect(found.lines[0].why).toBe("3 h from Dec 9, 12 PM not recorded");
  });

  it("writes a week Monday to Sunday in the server's zone, times shown in the browser's", async () => {
    // The browser (UTC here) is east of Chicago, where the server cuts
    // weeks: its last moment, 23:59 Sunday there, is Monday in UTC.
    const { el } = await mount(
      { ...TOTALS, start: MON + 7 * DAY, end: MON + 14 * DAY },
      { time_zone: "local" }
    );
    const range = el.shadowRoot!.querySelector(".range")?.textContent ?? "";
    expect(range.replace(/\s+/g, " ")).toContain("Mon, Dec 14 – Sun, Dec 20");
  });

  it("writes a period before cut short within one day as that day", async () => {
    const { el } = await mount({
      ...TOTALS,
      start: MON + 7 * DAY,
      end: MON + 14 * DAY,
      previous_start: MON,
      previous_end: MON + 17 * 3_600_000 + 52 * 60_000,
      so_far: true,
    });
    expect(text(el)).toContain(
      "compared with last week to the same time: Mon, Dec 7 until 5:52 PM."
    );
  });

  it("asks for a custom period's days from midnight in the server's zone", async () => {
    const { el, sendMessagePromise } = await mount(TOTALS, {
      time_zone: "local",
    });
    const custom = [
      ...el.shadowRoot!.querySelectorAll<HTMLButtonElement>("[role=radio]"),
    ].find((b) => b.textContent?.trim() === "Custom")!;
    custom.click();
    await until(
      () => sendMessagePromise.mock.calls.some(([m]) => m.period === "custom"),
      "custom"
    );
    const [msg] = sendMessagePromise.mock.calls.find(
      ([m]) => m.period === "custom"
    )!;
    // Chicago midnight: 06:00 UTC in winter, 05:00 in summer.
    expect([5, 6]).toContain(new Date(Number(msg.start_ms)).getUTCHours());
    expect([5, 6]).toContain(new Date(Number(msg.end_ms)).getUTCHours());
  });
});

describe("annotations-totals weather", () => {
  it("shows heating degree-days and gas per degree-day beside the totals", async () => {
    const { el } = await mount({
      ...TOTALS,
      weather: {
        entity_id: "sensor.out",
        unit: "°F",
        base: 65,
        season: "heating",
        now: { hdd: 120, cdd: 0, hours: 168, of_hours: 168, mean: 48 },
        then: { hdd: 100, cdd: 0, hours: 168, of_hours: 168, mean: 51 },
        per_degree_day: [
          {
            entity_id: "sensor.gas",
            kind: "gas",
            unit: "ft³",
            per: "hdd",
            now: 9.333,
            then: 10,
            change: { abs: -0.667, pct: -6.7 },
          },
        ],
        sentences: ["12% more gas, but 20% colder: 7% less per degree-day."],
        missing: null,
      },
    });
    const w = el.shadowRoot!.querySelector(".weather")!;
    const t = (w.textContent ?? "").replace(/\s+/g, " ");
    expect(t).toContain(
      "Heating degree-days: 120 (avg 48 °F) vs 100 (avg 51 °F)"
    );
    expect(t).toContain("20% colder");
    expect(t).toContain("Gas: 9.33 ft³ per heating degree-day vs 10 (7% less)");
    expect(w.querySelector(".weather-sentence")!.textContent).toBe(
      "12% more gas, but 20% colder: 7% less per degree-day."
    );
  });

  it("says plainly when there is no outdoor temperature", async () => {
    const { el } = await mount({
      ...TOTALS,
      weather: {
        entity_id: null,
        unit: "",
        base: 65,
        season: null,
        now: null,
        then: null,
        per_degree_day: [],
        sentences: [],
        missing: "no_source",
      },
    });
    expect(
      el.shadowRoot!.querySelector(".weather-missing")!.textContent
    ).toContain("No outdoor temperature: pick one in Settings");
  });
});
