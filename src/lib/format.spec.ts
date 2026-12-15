import { describe, expect, it } from "vitest";
import {
  amountOver,
  colorScheme,
  entityName,
  formatAmount,
  formatDraw,
  formatEnergy,
  formatSpan,
  fromLocalInput,
  guessReasons,
  parseTags,
  toLocalInput,
  valueAt,
} from "./format";
import type { HassLike } from "./types";

const hass = {
  states: {
    "sensor.gas": {
      entity_id: "sensor.gas",
      state: "1",
      attributes: { friendly_name: "gas_meter Total" },
    },
  },
  connection: { sendMessagePromise: async () => ({}) },
} as unknown as HassLike;

describe("entityName", () => {
  it("replaces underscores and falls back to the id", () => {
    expect(entityName(hass, "sensor.gas")).toBe("gas meter Total");
    expect(entityName(hass, "sensor.none")).toBe("sensor.none");
  });
});

describe("formatAmount", () => {
  it("rounds to two decimals and adds the unit", () => {
    expect(formatAmount(1.256, "kWh")).toBe("1.26 kWh");
    expect(formatAmount(40, "")).toBe("40");
  });

  it("groups thousands as HA's language does", () => {
    expect(formatAmount(3288, "ft³", "en-US")).toBe("3,288 ft³");
    expect(formatAmount(12_431.5, "gal", "de")).toBe("12.431,5 gal");
    expect(formatDraw(1350, "kW", "en-US")).toBe("1,350 kW");
    expect(formatDraw(1350, "W", "de")).toBe("1,4 kW");
    expect(formatDraw(450, "W", "en-US")).toBe("450 W");
    expect(formatEnergy(1_234_000, "W", "en-US")).toBe("1,234 kWh");
  });
});

describe("formatSpan", () => {
  it("shows the day and both times", () => {
    const start = Date.parse("2026-01-15T14:00:00Z");
    expect(
      formatSpan(start, start + 12 * 60_000, "en-GB", "Europe/Berlin")
    ).toBe("Thu 15 Jan, 15:00–15:12");
  });

  it("shows one time for a moment", () => {
    const start = Date.parse("2026-01-15T14:00:00Z");
    expect(formatSpan(start, null, "en-GB", "UTC")).toBe("Thu 15 Jan, 14:00");
  });
});

describe("amountOver", () => {
  const points: [number, number][] = [
    [0, 100],
    [10, 102],
    [20, 110],
  ];

  it("is how much a meter used over a span", () => {
    expect(valueAt(points, 15)).toBe(102);
    expect(amountOver(points, 5, 25)).toBe(10);
  });

  it("is null without readings or after a reset", () => {
    expect(amountOver(points, -5, 5)).toBeNull();
    expect(
      amountOver(
        [
          [0, 5],
          [1, 1],
        ],
        0,
        1
      )
    ).toBeNull();
  });
});

describe("parseTags", () => {
  it("splits, trims and de-duplicates", () => {
    expect(parseTags(" bath, Bath,, hot  water ")).toEqual([
      "bath",
      "hot water",
    ]);
  });
});

describe("local datetime inputs", () => {
  it("round-trips to the minute", () => {
    const ms = new Date(2026, 0, 15, 7, 5).getTime();
    expect(toLocalInput(ms)).toBe("2026-01-15T07:05");
    expect(fromLocalInput("2026-01-15T07:05")).toBe(ms);
    expect(fromLocalInput("")).toBeNull();
  });
});

describe("guessReasons", () => {
  const furnace = {
    label: "furnace cycle",
    confidence: 0.6,
    examples: [],
    source: "typical" as const,
    why: "a typical furnace cycle is 3–15 ft³, 5–25 min",
  };
  const shower = {
    label: "shower",
    confidence: 0.06,
    examples: [],
    source: "yours" as const,
    why: "like your shower ×6; but Water meter didn't change",
    missing: ["Water meter"],
  };

  it("gives the best guess's reason", () => {
    expect(guessReasons([furnace])).toEqual([furnace.why]);
  });

  it("also says why your own label was made less likely", () => {
    expect(guessReasons([furnace, shower])).toEqual([
      furnace.why,
      `shower: ${shower.why}`,
    ]);
  });

  it("leaves out the other guesses' reasons", () => {
    expect(guessReasons([furnace, { ...shower, missing: undefined }])).toEqual([
      furnace.why,
    ]);
  });

  it("has nothing to say without guesses", () => {
    expect(guessReasons([])).toEqual([]);
  });
});

describe("colorScheme", () => {
  it("follows the Home Assistant theme's dark mode", () => {
    expect(colorScheme({ themes: { darkMode: true } } as never)).toBe("dark");
    expect(colorScheme({ themes: { darkMode: false } } as never)).toBe("light");
    expect(colorScheme(undefined)).toBe("light");
  });
});
