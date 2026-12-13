import { describe, expect, it } from "vitest";
import {
  gripHits,
  MIN_GAP,
  isClick,
  moveGrip,
  snapEdge,
  snapMode,
  stepTime,
} from "./handles";

const MIN = 60_000;
const range = { from: 0, to: 100 * MIN };
const width = 1000; // 10 px a minute
const points: Array<[number, number]> = [
  [10 * MIN, 1],
  [20 * MIN, 2],
  [21 * MIN, 3],
  [40 * MIN, 4],
];

describe("edge handles", () => {
  it("moves one edge, never past the other", () => {
    const span = { start: 10 * MIN, end: 20 * MIN };
    expect(moveGrip(span, "start", 5 * MIN)).toEqual({
      start: 5 * MIN,
      end: 20 * MIN,
    });
    expect(moveGrip(span, "start", 30 * MIN)).toEqual({
      start: 20 * MIN - MIN_GAP,
      end: 20 * MIN,
    });
    expect(moveGrip(span, "end", 0)).toEqual({
      start: 10 * MIN,
      end: 10 * MIN + MIN_GAP,
    });
  });

  it("moves the whole span by its body", () => {
    expect(
      moveGrip({ start: 10 * MIN, end: 20 * MIN }, "body", 18 * MIN, 15 * MIN)
    ).toEqual({ start: 13 * MIN, end: 23 * MIN });
  });

  it("moves a moment, and pulls one out into a range", () => {
    expect(moveGrip({ start: 10 * MIN, end: null }, "at", 12 * MIN)).toEqual({
      start: 12 * MIN,
      end: null,
    });
    const at = { start: 10 * MIN, end: null };
    // Not yet a minute: still a moment.
    expect(moveGrip(at, "extend", 10 * MIN + 30_000).end).toBeNull();
    expect(moveGrip(at, "extend", 25 * MIN)).toEqual({
      start: 10 * MIN,
      end: 25 * MIN,
    });
    expect(moveGrip(at, "extend", 2 * MIN)).toEqual({
      start: 2 * MIN,
      end: 10 * MIN,
    });
  });

  it("snaps to a reading within 8 px, freely with Alt, to a change with Shift", () => {
    const opts = { points, range, width, edges: [30 * MIN] };
    // 20.5 min is 5 px from the 20 and 21 min readings: the nearer wins.
    expect(snapEdge(20.6 * MIN, { ...opts, mode: "reading" })).toBe(21 * MIN);
    // Far from any reading: where it was dropped.
    expect(snapEdge(30 * MIN, { ...opts, mode: "reading" })).toBe(30 * MIN);
    expect(snapEdge(20.6 * MIN, { ...opts, mode: "free" })).toBe(20.6 * MIN);
    // Shift: the change edge 30 px away.
    expect(snapEdge(27 * MIN, { ...opts, mode: "change" })).toBe(30 * MIN);
    expect(snapMode({ altKey: true, shiftKey: true })).toBe("free");
    expect(snapMode({ shiftKey: true })).toBe("change");
    expect(snapMode({})).toBe("reading");
  });

  it("steps by one reading, or ten with Shift, else by minutes", () => {
    expect(stepTime(10 * MIN, 1, false, points)).toBe(20 * MIN);
    expect(stepTime(21 * MIN, -1, false, points)).toBe(20 * MIN);
    expect(stepTime(40 * MIN, 1, false, points)).toBe(41 * MIN);
    expect(stepTime(10 * MIN, 1, true, points)).toBe(20 * MIN);
    expect(stepTime(0, 1, false, [])).toBe(MIN);
  });

  it("counts a small or quick movement as a click, so it makes a moment", () => {
    expect(isClick(2, 800)).toBe(true);
    expect(isClick(10, 150)).toBe(true);
    expect(isClick(10, 600)).toBe(false);
    expect(isClick(40, 150)).toBe(false);
  });
});

describe("gripHits", () => {
  it("centres each handle on its edge when they are apart", () => {
    expect(gripHits(100, 200, 44)).toEqual({
      start: [78, 122],
      end: [178, 222],
    });
  });

  it("puts close handles side by side, each as wide as before", () => {
    const { start, end } = gripHits(100, 110, 44);
    // They meet in the middle and don't overlap.
    expect(start[1]).toBe(105);
    expect(end[0]).toBe(105);
    expect(start[1] - start[0]).toBeGreaterThanOrEqual(44);
    expect(end[1] - end[0]).toBeGreaterThanOrEqual(44);
    // Each still covers its own edge.
    expect(start[0]).toBeLessThan(100);
    expect(end[1]).toBeGreaterThan(110);
  });
});
