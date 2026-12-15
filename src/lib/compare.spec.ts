import { describe, expect, it } from "vitest";
import type { CompareRow } from "./api";
import { againstName, alignGhost, diffText, sidesText } from "./compare";

const gas: CompareRow = {
  entity_id: "sensor.gas",
  kind: "meter",
  unit: "ft³",
  now: { amount: 78, cost: 0.91, currency: "USD" },
  then: { amount: 66, cost: 0.78, currency: "USD" },
  change: { amount: { abs: 12, pct: 18.2 }, cost: { abs: 0.13, pct: 16.7 } },
};

describe("diffText", () => {
  it('says "12 ft³ more (up 18%) · $0.13 more", in words', () => {
    expect(diffText(gas, "en-US")).toBe("12 ft³ more (up 18%) · $0.13 more");
  });

  it("groups thousands", () => {
    const big: CompareRow = {
      ...gas,
      now: { amount: 3288 },
      then: { amount: 1938 },
      change: { amount: { abs: 1350, pct: 69.7 }, cost: null },
    };
    expect(diffText(big, "en-US")).toBe("1,350 ft³ more (up 70%)");
    expect(sidesText(big, "en-US")).toBe("3,288 ft³ vs 1,938 ft³");
  });

  it("says less in words, and leaves out a % from nothing", () => {
    expect(
      diffText(
        {
          ...gas,
          change: {
            amount: { abs: -4.25, pct: null },
            cost: { abs: -0.05, pct: null },
          },
        },
        "en-US"
      )
    ).toBe("4.25 ft³ less · $0.05 less");
  });

  it("gives power as energy and a level as its mean", () => {
    expect(
      diffText({
        ...gas,
        kind: "power",
        unit: "Wh",
        now: { amount: 3000 },
        then: { amount: 2000 },
        change: { amount: { abs: 1000, pct: 50 }, cost: null },
      })
    ).toBe("1 kWh more (up 50%)");
    expect(
      diffText({
        ...gas,
        kind: "level",
        unit: "°F",
        now: { mean: 63 },
        then: { mean: 61.5 },
        change: { amount: { abs: 1.5, pct: 2.4 }, cost: null },
      })
    ).toBe("avg 1.5 °F higher (up 2%)");
  });

  it("says about the same for what rounds to nothing, and ≈ for a price from another time", () => {
    expect(
      diffText(
        {
          ...gas,
          kind: "level",
          unit: "°F",
          change: { amount: { abs: -0.002, pct: -0.004 }, cost: null },
        },
        "en-US"
      )
    ).toBe("avg about the same");
    expect(
      diffText({ ...gas, then: { ...gas.then, approx: "earliest" } }, "en-US")
    ).toBe("12 ft³ more (up 18%) · ≈$0.13 more");
  });

  it("says both sides for a tooltip", () => {
    expect(sidesText(gas, "en-US")).toBe("78 ft³ · $0.91 vs 66 ft³ · $0.78");
  });
});

describe("againstName", () => {
  it("names the previous interval by its length", () => {
    expect(againstName("previous", "24 h")).toBe("Previous 24 h");
    expect(againstName("week")).toBe("Same time last week");
  });
});

describe("alignGhost", () => {
  it("moves the past into the period shown", () => {
    expect(
      alignGhost(
        [
          [0, 5],
          [10, 7],
        ],
        100,
        {
          cumulative: false,
          current: [],
          from: 100,
        }
      )
    ).toEqual([
      [100, 5],
      [110, 7],
    ]);
  });

  it("starts a meter's past line at the shown reading", () => {
    expect(
      alignGhost(
        [
          [0, 1000],
          [50, 1030],
        ],
        100,
        {
          cumulative: true,
          current: [
            [90, 5000],
            [120, 5010],
          ],
          from: 100,
        }
      )
    ).toEqual([
      [100, 5000],
      [150, 5030],
    ]);
  });
});
