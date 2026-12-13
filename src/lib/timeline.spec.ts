import { describe, expect, it } from "vitest";
import {
  markerX,
  colorFor,
  isRedOrGreen,
  nearestPaletteColor,
  PALETTE,
  entitiesWithAnnotations,
  linePath,
  pan,
  plottedEntities,
  perDay,
  selection,
  snapToReadings,
  zoom,
} from "./timeline";
import type { Annotation } from "./types";

const HOUR = 3_600_000;

const ann = (id: string, start: number, entity_ids: string[]): Annotation => ({
  id,
  start,
  end: start + 1,
  label: id,
  note: "",
  tags: [],
  entity_ids,
  color: null,
});

describe("zoom and pan", () => {
  it("zooms around the centre and keeps a sane span", () => {
    expect(zoom({ from: 0, to: 4 * HOUR }, 0.5)).toEqual({
      from: HOUR,
      to: 3 * HOUR,
    });
    const tiny = zoom({ from: 0, to: 20 * 60_000 }, 0.01);
    expect(tiny.to - tiny.from).toBe(10 * 60_000);
  });

  it("pans by a fraction of the span", () => {
    expect(pan({ from: 0, to: 10 }, -0.5)).toEqual({ from: -5, to: 5 });
  });
});

describe("markerX", () => {
  it("keeps a marker whole inside the plot", () => {
    expect(markerX(500, 500, 6)).toBe(494);
    expect(markerX(0, 500, 6)).toBe(6);
    expect(markerX(250, 500, 6)).toBe(250);
    expect(markerX(5, 8, 6)).toBe(4);
  });
});

describe("selection", () => {
  const range = { from: 0, to: 1000 };

  it("turns a drag into a span, either direction", () => {
    expect(selection(500, 100, range, 1000)).toEqual({ start: 100, end: 500 });
  });

  it("turns a tap into a moment and clamps to the chart", () => {
    expect(selection(300, 302, range, 1000)).toEqual({ start: 300, end: null });
    expect(selection(-50, 2000, range, 1000)).toEqual({ start: 0, end: 1000 });
  });
});

describe("rows to plot", () => {
  it("plots entities with annotations in first-seen order, plus added, minus removed", () => {
    const auto = entitiesWithAnnotations([
      ann("b", 20, ["sensor.power", "sensor.gas"]),
      ann("a", 10, ["sensor.gas"]),
    ]);
    expect(auto).toEqual(["sensor.gas", "sensor.power"]);
    expect(
      plottedEntities(auto, ["sensor.temp", "sensor.gas"], ["sensor.power"])
    ).toEqual(["sensor.gas", "sensor.temp"]);
  });
});

describe("linePath", () => {
  it("draws a step line starting from the reading before the window", () => {
    const path = linePath(
      [
        [-10, 0],
        [50, 10],
      ],
      { from: 0, to: 100 },
      100,
      20,
      0
    );
    expect(path).toBe("M0 20H50V0H100");
  });

  it("is empty without data", () => {
    expect(linePath([], { from: 0, to: 1 }, 10, 10)).toBe("");
  });
});

describe("colorFor", () => {
  it("keeps a label's colour stable and respects its own", () => {
    expect(colorFor({ label: "Shower", color: null })).toBe(
      colorFor({ label: "shower", color: null })
    );
    expect(colorFor({ label: "x", color: "#123456" })).toBe("#123456");
  });

  it("has no red or green in the palette", () => {
    expect(PALETTE.filter(isRedOrGreen)).toEqual([]);
    for (const c of ["#ef4444", "#10b981", "#84cc16"])
      expect(PALETTE).not.toContain(c);
    expect(new Set(PALETTE).size).toBe(PALETTE.length);
  });

  it("shows a stored red as violet and a green as blue, never pink or cyan", () => {
    const red = { label: "x", color: "#ef4444" };
    const green = { label: "x", color: "#10b981" };
    expect(colorFor(red)).toBe("#8b5cf6");
    expect(colorFor(green)).toBe("#3b82f6");
    for (const c of ["#dc2626", "#f43f5e", "#e11d48", "#ff0000"])
      expect(nearestPaletteColor(c)).toBe("#8b5cf6");
    for (const c of ["#22c55e", "#16a34a", "#84cc16", "#00ff00"])
      expect(nearestPaletteColor(c)).toBe("#3b82f6");
    // The palette's own pink is no red.
    expect(colorFor({ label: "x", color: "#ec4899" })).toBe("#ec4899");
    // Display only: the annotation itself is untouched.
    expect(red.color).toBe("#ef4444");
    expect(green.color).toBe("#10b981");
  });

  it("keeps other stored colours as they are", () => {
    for (const c of ["#03a9f4", "#ff9800", "#795548", "#9e9e9e", "#14b8a6"])
      expect(colorFor({ label: "x", color: c })).toBe(c);
  });
});

describe("bars", () => {
  const DAY = 24 * HOUR;
  it("are per day from a week, per hour below that", () => {
    expect(perDay({ from: 0, to: 7 * DAY })).toBe(true);
    expect(perDay({ from: 0, to: 6 * DAY })).toBe(false);
    expect(perDay({ from: 0, to: DAY })).toBe(false);
  });

  it("snap a dragged span to the meter's readings, not the bars' edges", () => {
    const M = 60_000;
    const points: [number, number][] = [
      [0, 100],
      [7 * M, 100],
      [9 * M, 102],
      [24 * M, 110],
      [26 * M, 110],
      [3 * HOUR, 111],
    ];
    // Dragged 8 to 25 min: from the reading before it to its last change,
    // 7 to 24, the same amount.
    expect(snapToReadings(8 * M, 25 * M, points)).toEqual({
      start: 7 * M,
      end: 24 * M,
    });
    // No change inside: the end is left where it is.
    expect(snapToReadings(30 * M, 40 * M, points)).toEqual({
      start: 26 * M,
      end: 40 * M,
    });
  });
});
