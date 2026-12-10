import { describe, expect, it } from "vitest";
import { buildLanes, dayBounds } from "./lanes";
import type { DatapointNote } from "./types";

const DAY_START = Date.parse("2026-01-15T00:00:00Z");
const DAY_END = Date.parse("2026-01-16T00:00:00Z");

const note = (
  id: string,
  start: string,
  end: string | null,
  tags: string[] = [],
  message = ""
): DatapointNote => ({
  id,
  timestamp: start,
  end_timestamp: end,
  tags,
  message,
});

describe("buildLanes", () => {
  it("makes one lane per activity, ordered by first occurrence", () => {
    const lanes = buildLanes(
      [
        note("b", "2026-01-15T20:00:00Z", "2026-01-15T21:30:00Z", [
          "dishwasher",
        ]),
        note("a", "2026-01-15T07:00:00Z", "2026-01-15T07:12:00Z", ["laundry"]),
        note("c", "2026-01-15T18:00:00Z", "2026-01-15T18:10:00Z", ["Laundry"]),
      ],
      DAY_START,
      DAY_END
    );
    expect(lanes.map((lane) => lane.label)).toEqual(["laundry", "dishwasher"]);
    expect(lanes[0].bars.map((bar) => bar.id)).toEqual(["a", "c"]);
  });

  it("skips point notes, untagged notes and other days, and clips to the day", () => {
    const lanes = buildLanes(
      [
        note("point", "2026-01-15T07:00:00Z", null, ["laundry"]),
        note("untagged", "2026-01-15T07:00:00Z", "2026-01-15T08:00:00Z"),
        note("other", "2026-01-17T07:00:00Z", "2026-01-17T08:00:00Z", ["x"]),
        note("late", "2026-01-15T23:30:00Z", "2026-01-16T01:00:00Z", ["dryer"]),
      ],
      DAY_START,
      DAY_END
    );
    expect(lanes).toHaveLength(1);
    expect(lanes[0].bars[0]).toMatchObject({ id: "late", end: DAY_END });
    expect(lanes[0].bars[0].title).toBe("dryer");
  });
});

describe("dayBounds", () => {
  it("spans local midnight to midnight", () => {
    const [start, end] = dayBounds(Date.parse("2026-01-15T12:34:00"));
    expect(new Date(start).getHours()).toBe(0);
    expect(end - start).toBe(86_400_000);
  });
});
