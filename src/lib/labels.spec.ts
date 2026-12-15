import { describe, expect, it } from "vitest";
import {
  labelsForEntity,
  amountText,
  bandVariants,
  calmChanges,
  chartGuess,
  labelVariants,
  layoutLabels,
  type LabelItem,
  type PlacedLabel,
} from "./labels";
import type { Suggestion, UnlabeledChange } from "./types";

const GUESSES = [
  "Shower?",
  "furnace cycle?",
  "shower (water heater)?",
  "dishwasher?",
];

/** The screenshot's density: 14 guesses across the chart, most of them
 * bunched at the right, each a few px wide. */
function dense(width: number): LabelItem[] {
  const xs = [
    0.04, 0.18, 0.33, 0.52, 0.8, 0.83, 0.85, 0.87, 0.89, 0.9, 0.92, 0.94, 0.96,
    0.98,
  ];
  return xs.map((f, i) => ({
    x0: f * width,
    x1: f * width + 4,
    variants: labelVariants(GUESSES[i % 4], `${10 + i} ft³`, "07:22"),
  }));
}

function expectNoOverlap(placed: PlacedLabel[], width: number) {
  const drawn = placed.filter((p) => p.text);
  for (const p of drawn) {
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x + p.width).toBeLessThanOrEqual(width + 0.001);
    expect(p.row).toBeGreaterThanOrEqual(0);
    expect(p.row).toBeLessThan(2);
  }
  for (const a of drawn)
    for (const b of drawn) {
      if (a === b || a.row !== b.row) continue;
      expect(a.x + a.width <= b.x || b.x + b.width <= a.x).toBe(true);
    }
}

describe("layoutLabels", () => {
  it("writes a label in full where there is room", () => {
    const [placed] = layoutLabels(
      [{ x0: 100, x1: 140, variants: labelVariants("shower", "12 ft³", null) }],
      600
    );
    expect(placed).toMatchObject({ text: "shower · 12 ft³", row: 0, x: 100 });
  });

  it("never overlaps 14 crowded guesses, shortening or marking them", () => {
    for (const width of [860, 314]) {
      const items = dense(width);
      const placed = layoutLabels(items, width);
      expect(placed).toHaveLength(14);
      expectNoOverlap(placed, width);
      // The lone ones on the left keep long text; the bunch at the right
      // is shortened ("furnace?", "?"), and the rest are only markers.
      if (width > 600) expect(placed[0].text).toContain("·");
      expect(placed.slice(0, 4).every((p) => p.text)).toBe(true);
      const bunch = placed.slice(4);
      expect(bunch.some((p) => p.text === null)).toBe(true);
      expect(
        bunch.some((p, i) => p.text && p.text !== items[4 + i].variants[0])
      ).toBe(true);
    }
  });

  it("keeps a label near the right edge inside, ending at its band", () => {
    const [placed] = layoutLabels(
      [{ x0: 590, x1: 640, variants: ["furnace serviced (annual)"] }],
      600
    );
    expect(placed.x + placed.width).toBeLessThanOrEqual(600);
    expect(placed.text).toBe("furnace serviced (annual)");
  });

  it("puts earlier items first: your annotations before guesses", () => {
    const placed = layoutLabels(
      [
        { x0: 100, x1: 200, variants: ["dryer"] },
        { x0: 100, x1: 110, variants: ["kettle?"] },
        { x0: 102, x1: 110, variants: ["kettle?"] },
      ],
      600
    );
    expect(placed.map((p) => p.row)).toEqual([0, 1, -1]);
  });
});

describe("layoutLabels leaders", () => {
  it("never writes a label across a leader coming down from a row above", () => {
    // The phone's water chart: Shower's band, then Kitchen sink's just
    // right of it; the long Shower label was pulled left into row 1 and
    // drawn across Kitchen sink's leader from row 0.
    const width = 320;
    const items: LabelItem[] = [
      {
        x0: 227,
        x1: 232,
        variants: bandVariants("Shower", "19.3 gal", "$0.09", "10 min"),
        leader: true,
      },
      {
        x0: 283,
        x1: 287,
        variants: bandVariants("Kitchen sink", "2.4 gal", "$0.01", "1 min"),
        leader: true,
      },
    ];
    const placed = layoutLabels(items, width, { rows: 3, anchor: "start" });
    expect(placed.every((p) => p.text)).toBe(true);
    placed.forEach((p, i) => {
      const x = items[i].x0;
      for (const q of placed)
        if (q !== p && q.row > p.row)
          expect(x <= q.x || x >= q.x + q.width).toBe(true);
    });
  });

  it("writes a label under a guess's text, as a guess has no leader", () => {
    const placed = layoutLabels(
      [
        { x0: 100, x1: 104, variants: ["kettle?"] },
        { x0: 90, x1: 94, variants: ["dryer"], leader: true },
      ],
      600,
      { anchor: "start" }
    );
    expect(placed.map((p) => p.row)).toEqual([0, 1]);
  });
});

describe("labelVariants", () => {
  it("goes from the full text down to a cut one", () => {
    expect(labelVariants("maybe furnace cycle?", "2 ft³", "07:22")).toEqual([
      "maybe furnace cycle? · 2 ft³ · 07:22",
      "maybe furnace cycle? · 2 ft³",
      "maybe furn…? · 2 ft³",
      "maybe furnace cycle?",
      "maybe furn…?",
    ]);
    expect(labelVariants("shower?", "14 ft³", "07:22", "(with Water)")[0]).toBe(
      "shower? (with Water) · 14 ft³ · 07:22"
    );
    expect(labelVariants("dryer", null, null)).toEqual(["dryer"]);
  });

  it("cuts a band's label from the end, so two alike stay told apart", () => {
    const a = bandVariants("Furnace cycle", "11 ft³", "$0.10");
    const b = bandVariants("Furnace filter", "2 ft³", "$0.02");
    expect(a).toContain("Furnace c… $0.10");
    expect(b).toContain("Furnace f… $0.02");
    // Never the first word alone, as if it were the whole label.
    expect([...a, ...b].some((t) => /^Furnace \$/.test(t))).toBe(false);
    for (const t of [...a.slice(3), ...b.slice(3)])
      expect(t.includes("…") || /^Furnace (cycle|filter) \$/.test(t)).toBe(
        true
      );
  });
});

describe("amountText", () => {
  const span = { start_ms: 0, end_ms: 30 * 60_000 };
  it("says how much, in the entity's unit", () => {
    expect(amountText({ ...span, kind: "usage", amount: 14 }, "ft³")).toBe(
      "14 ft³"
    );
    expect(amountText({ ...span, kind: "drop", change: -2.5 }, "°C")).toBe(
      "−2.5 °C"
    );
    expect(amountText({ ...span, kind: "rise", change: 1 }, "°C")).toBe(
      "+1 °C"
    );
    expect(amountText({ ...span, kind: "usage" }, "ft³")).toBeNull();
  });

  it("groups thousands in HA's language", () => {
    expect(
      amountText({ ...span, kind: "usage", amount: 3288 }, "ft³", "en-US")
    ).toBe("3,288 ft³");
    expect(
      amountText({ ...span, kind: "rise", change: 1350 }, "lx", "en-US")
    ).toBe("+1,350 lx");
  });

  it("gives an appliance's draw on a power sensor", () => {
    expect(
      amountText({ ...span, kind: "on_off", amount: 900, step: 1800 }, "W")
    ).toBe("1.8 kW");
    expect(amountText({ ...span, kind: "usage", amount: 250 }, "W")).toBe(
      "500 W"
    );
  });
});

const yours = (count: number, confidence = 0.8): Suggestion => ({
  label: "shower",
  confidence,
  examples: [],
  source: "yours",
  count,
});

describe("chartGuess", () => {
  it("puts only your own, well-learned, confident labels on a chart", () => {
    expect(chartGuess([yours(3)])?.label).toBe("shower");
    expect(chartGuess([yours(2)])).toBeNull();
    expect(chartGuess([yours(5, 0.5)])).toBeNull();
    expect(
      chartGuess([
        {
          label: "furnace cycle",
          confidence: 0.9,
          examples: [],
          source: "typical",
        },
      ])
    ).toBeNull();
    expect(chartGuess([])).toBeNull();
  });
});

const change = (
  minute: number,
  amount: number,
  suggestions: Suggestion[] = []
): UnlabeledChange => ({
  start_ms: minute * 60_000,
  end_ms: (minute + 10) * 60_000,
  kind: "usage",
  amount,
  suggestions,
});

describe("calmChanges", () => {
  it("summarises frequent similar small changes as one strip", () => {
    // 23 furnace cycles of about 2 ft³, two showers, a bath.
    const furnace = Array.from({ length: 23 }, (_, i) =>
      change(i * 60, 1.5 + (i % 4) * 0.3)
    );
    const big = [change(400, 14), change(900, 12), change(1300, 30)];
    const calm = calmChanges([...furnace, ...big]);
    expect(calm.background?.count).toBe(23);
    expect(calm.shown.map((c) => c.amount)).toEqual([14, 12, 30]);
    expect(calm.hidden).toBe(0);
  });

  it("draws at most 8, the biggest, and counts the rest", () => {
    const many = Array.from({ length: 12 }, (_, i) => change(i * 60, 2 ** i));
    const calm = calmChanges(many);
    expect(calm.shown).toHaveLength(8);
    expect(Math.min(...calm.shown.map((c) => c.amount!))).toBe(2 ** 4);
    expect(calm.hidden).toBe(4);
    expect(calmChanges(many, { all: true }).shown).toHaveLength(12);
  });

  it("always draws changes with one of your labels", () => {
    const many = Array.from({ length: 12 }, (_, i) => change(i * 60, 2 ** i));
    const mine = change(999, 1, [yours(4)]);
    const calm = calmChanges([...many, mine]);
    expect(calm.shown).toContain(mine);
    expect(calm.shown).toHaveLength(8);
  });

  it("leaves a few changes alone", () => {
    const few = [change(0, 2), change(60, 2.2), change(120, 14)];
    expect(calmChanges(few)).toMatchObject({ background: null, hidden: 0 });
  });

  it("folds the changes the integration marks as background into stretches", () => {
    // A night of furnace bursts every 15 min, an evening's, and a shower.
    const night = Array.from({ length: 30 }, (_, i) => ({
      ...change(i * 15, 4),
      background: true,
    }));
    const evening = Array.from({ length: 10 }, (_, i) => ({
      ...change(900 + i * 15, 4),
      background: true,
    }));
    const shower = { ...change(600, 18), background: false };
    const calm = calmChanges([...night, shower, ...evening]);
    expect(calm.shown).toEqual([shower]);
    expect(calm.background?.count).toBe(40);
    expect(calm.background?.stretches.map((s) => s.count)).toEqual([30, 10]);
  });
});

describe("labelsForEntity", () => {
  it("offers the entity's own labels first, most used first", () => {
    const all = ["Plumber", "Shower", "Cold snap", "Laundry", "Dishwasher"];
    const own = [
      { label: "laundry" },
      { label: "Shower" },
      { label: "Laundry" },
      { label: "Dishwasher" },
      { label: "Laundry" },
    ];
    expect(labelsForEntity(all, own)).toEqual([
      "Laundry",
      "Shower",
      "Dishwasher",
      "Plumber",
      "Cold snap",
    ]);
  });

  it("never offers a one-off's label", () => {
    const own = [
      { label: "Plumber fixed the heater", one_off: true },
      { label: "Shower" },
    ];
    expect(labelsForEntity(["Shower", "Laundry"], own)).toEqual([
      "Shower",
      "Laundry",
    ]);
  });

  it("keeps the latest labels when the entity has none", () => {
    expect(labelsForEntity(["A", "B"], [])).toEqual(["A", "B"]);
  });
});
