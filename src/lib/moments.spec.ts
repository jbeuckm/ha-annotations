import { describe, expect, it } from "vitest";
import { clusterMoments } from "./moments";
import { isClick } from "./handles";
import type { Annotation } from "./types";

const H = 3_600_000;
const range = { from: 0, to: 30 * 24 * H };
const moment = (id: string, start: number): Annotation => ({
  id,
  start,
  end: null,
  label: id,
  note: "",
  tags: [],
  entity_ids: [],
  color: null,
});

describe("moments at the edge of a period", () => {
  it("are clustered with a count instead of piling up", () => {
    const end = range.to - 60_000;
    const items = [
      moment("a", end - 3 * H),
      moment("b", end - 2 * H),
      moment("c", end),
      moment("far", 10 * 24 * H),
      { ...moment("span", 2 * H), end: 5 * H },
    ];
    const { others, clusters } = clusterMoments(items, range, 600);
    expect(clusters).toHaveLength(1);
    expect(clusters[0].items.map((m) => m.id)).toEqual(["a", "b", "c"]);
    expect(others.map((a) => a.id).sort()).toEqual(["far", "span"]);
  });

  it("are left out when outside the period", () => {
    const { others, clusters } = clusterMoments(
      [moment("before", -H)],
      range,
      600
    );
    expect(others).toEqual([]);
    expect(clusters).toEqual([]);
  });
});

describe("a tap on a phone", () => {
  it("is a moment even when the finger moved a little", () => {
    // A press that moved 6 px is a tap on touch; 12 px, across most of an
    // hour's bar on a phone, is a drag, however quick.
    expect(isClick(6, 600, true)).toBe(true);
    expect(isClick(12, 600, true)).toBe(false);
    expect(isClick(12, 150, true)).toBe(false);
    expect(isClick(40, 600, true)).toBe(false);
  });
});

describe("General-lane labels", () => {
  it("never overlap, however crowded", async () => {
    const { laneLabeled } = await import("../components/annotation-chart");
    const items = [
      { a: "holiday", x: 0, w: 300, text: "On holiday at the coast" },
      // A moment right after it, and one close to it.
      { a: "filter", x: 120, w: 0, text: "Furnace filter changed" },
      { a: "guests", x: 320, w: 200, text: "Guests" },
      { a: "cleaner", x: 330, w: 0, text: "Window cleaner" },
    ];
    const shown = laneLabeled(items, 600);
    expect(shown.has("holiday")).toBe(true);
    // A moment under the holiday's label, and one with no room before
    // the next band's label: left out (the readout gives them).
    expect(shown.has("filter")).toBe(false);
    expect(shown.has("guests")).toBe(true);
    expect(shown.has("cleaner")).toBe(false);
    const spans = [...shown].map(([a, text]) => {
      const i = items.find((it) => it.a === a)!;
      const start = i.x + (i.w > 0 ? 4 : 7);
      return [start, start + text.length * 6.2];
    });
    spans.sort((p, q) => p[0] - q[0]);
    for (let k = 1; k < spans.length; k++)
      expect(spans[k][0]).toBeGreaterThanOrEqual(spans[k - 1][1]);
  });
});

describe("General-lane labels on a phone", () => {
  it("cut a label too long for its band short, not leave it blank", async () => {
    const { laneLabeled } = await import("../components/annotation-chart");
    // A 95 px band on a phone, too narrow for its whole label.
    const shown = laneLabeled(
      [{ a: "trip", x: 81, w: 95, text: "Away for the weekend" }],
      300
    );
    const text = shown.get("trip")!;
    expect(text).toMatch(/^Away for t.*…$/);
    expect(text.length * 6.2).toBeLessThanOrEqual(95 - 6);
    // Too narrow for even three letters: left to the band's title.
    expect(
      laneLabeled([{ a: "x", x: 0, w: 20, text: "Away" }], 300).has("x")
    ).toBe(false);
  });
});

describe("narrow ranges over a week", () => {
  it("are one mark with a count when close together", () => {
    const H = 3_600_000;
    const range = { from: 0, to: 7 * 24 * H };
    const shower = (id: string, start: number) => ({
      id,
      start,
      end: start + 15 * 60_000,
      label: "Shower",
      note: "",
      tags: [],
      entity_ids: ["sensor.water"],
      color: null,
    });
    const found = clusterMoments(
      [
        shower("a", 24 * H),
        shower("b", 24 * H + 2 * H),
        shower("c", 4 * 24 * H),
      ],
      range,
      700,
      undefined,
      6
    );
    expect(found.clusters).toHaveLength(1);
    expect(found.clusters[0].items.map((a) => a.id)).toEqual(["a", "b"]);
    expect(found.others.map((a) => a.id)).toEqual(["c"]);
  });
});
