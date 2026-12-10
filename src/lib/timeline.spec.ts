import { describe, expect, it } from "vitest";
import {
  colorFor,
  datapointsToItems,
  entitiesWithAnnotations,
  labelLines,
  linePath,
  pan,
  plottedEntities,
  selection,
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
});

describe("datapointsToItems", () => {
  it("maps notes, ranges and tags, and leaves out notes without entities", () => {
    const { items, without_entities } = datapointsToItems([
      {
        id: "1",
        timestamp: "2026-01-15T07:00:00Z",
        end_timestamp: "2026-01-15T07:12:00Z",
        message: "shower",
        annotation: "long",
        tags: ["bath"],
        entity_ids: ["sensor.gas"],
        color: "#ff0000",
      },
      { id: "2", timestamp: "2026-01-15T08:00:00Z", message: "x" },
      {
        id: "3",
        timestamp: "2026-01-15T09:00:00Z",
        message: "",
        tags: ["dryer"],
        entity_ids: ["sensor.power"],
        color: "red",
      },
    ]);
    expect(without_entities).toBe(1);
    expect(items).toEqual([
      {
        source_id: "datapoints:1",
        start_ms: Date.parse("2026-01-15T07:00:00Z"),
        end_ms: Date.parse("2026-01-15T07:12:00Z"),
        label: "shower",
        note: "long",
        tags: ["bath"],
        entity_ids: ["sensor.gas"],
        color: "#ff0000",
      },
      expect.objectContaining({
        source_id: "datapoints:3",
        end_ms: null,
        label: "dryer",
        color: null,
      }),
    ]);
  });
});

describe("labelLines", () => {
  it("moves a label that would overlap down a line", () => {
    // A dishwasher label, then a shower that starts 10 min later.
    expect(
      labelLines([
        [100, 280],
        [150, 300],
        [400, 450],
      ])
    ).toEqual([0, 1, 0]);
  });

  it("reuses the first free line and leaves out a label with no room", () => {
    expect(
      labelLines(
        [
          [0, 100],
          [10, 100],
          [20, 100],
          [120, 200],
        ],
        2
      )
    ).toEqual([0, 1, -1, 0]);
  });

  it("fits a later label into a gap left of an earlier one", () => {
    // Labels are laid out in priority order, not left to right.
    expect(
      labelLines([
        [300, 400],
        [0, 100],
        [50, 350],
      ])
    ).toEqual([0, 0, 1]);
  });
});
