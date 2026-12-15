import { describe, expect, it } from "vitest";
import { weatherLines } from "./weather";
import type { WeatherCompare } from "./types";

const name = (id: string) =>
  ({ "sensor.gas": "Gas meter", "sensor.out": "Outdoor" })[id] ?? id;

const week = (hdd: number, cdd: number, mean: number) => ({
  hdd,
  cdd,
  hours: 168,
  of_hours: 168,
  mean,
});

const base: WeatherCompare = {
  entity_id: "sensor.out",
  unit: "°F",
  base: 65,
  season: "heating",
  now: week(120, 0, 48),
  then: week(100, 0, 51),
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
};

describe("weatherLines", () => {
  it("says heating degree-days now and then, and gas per degree-day", () => {
    const lines = weatherLines(base, name, "last week", "en")!;
    expect(lines.seasons).toEqual([
      "Heating degree-days: 120 (avg 48 °F) vs 100 (avg 51 °F) last week · 20% colder",
    ]);
    expect(lines.meters).toEqual([
      "Gas meter: 9.33 ft³ per heating degree-day vs 10 (7% less)",
    ]);
    expect(lines.sentences[0]).toBe(
      "12% more gas, but 20% colder: 7% less per degree-day."
    );
    expect(lines.missing).toBe("");
  });

  it("shows cooling degree-days in a hot spell, and both when neither dominates", () => {
    const hot = weatherLines(
      {
        ...base,
        season: "cooling",
        now: week(0, 70, 82),
        then: week(0, 50, 78),
        per_degree_day: [],
        sentences: [],
      },
      name,
      "last week"
    )!;
    expect(hot.seasons).toEqual([
      "Cooling degree-days: 70 (avg 82 °F) vs 50 (avg 78 °F) last week · 40% hotter",
    ]);
    const both = weatherLines(
      {
        ...base,
        season: "both",
        now: week(20, 15, 64),
        then: week(20, 15, 64),
      },
      name,
      "last week"
    )!;
    expect(both.seasons.map((l) => l.split(":")[0])).toEqual([
      "Heating degree-days",
      "Cooling degree-days",
    ]);
  });

  it("says plainly when there is no outdoor temperature", () => {
    const none = weatherLines(
      { ...base, missing: "no_source", now: null, then: null },
      name,
      "last week"
    )!;
    expect(none.missing).toMatch(
      /No outdoor temperature: pick one in Settings/
    );
    const empty = weatherLines(
      { ...base, missing: "no_data", now: null, then: null },
      name,
      "last week"
    )!;
    expect(empty.missing).toBe(
      "No outdoor temperature readings (Outdoor) for these periods."
    );
    expect(weatherLines(null, name, "last week")).toBeNull();
  });

  it("notes gaps in the readings and mild weather", () => {
    const gappy = weatherLines(
      { ...base, now: { ...week(60, 0, 48), hours: 84 } },
      name,
      "last week"
    )!;
    expect(gappy.seasons[0]).toContain("(readings for 50% of it)");
    const mild = weatherLines(
      { ...base, season: null, now: week(1, 1, 64) },
      name,
      "last week"
    )!;
    expect(mild.missing).toBe(
      "Mild weather: few degree-days against the 65 °F base (avg 64 °F)."
    );
  });
});
