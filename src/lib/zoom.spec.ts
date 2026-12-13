import { describe, expect, it } from "vitest";
import {
  brushRange,
  clampSpan,
  fetchRange,
  panPixels,
  pinchRange,
  spanRange,
  wheelFactor,
  within,
} from "./zoom";
import { HOUR, MIN_SPAN, msOf, zoom } from "./timeline";

const MIN = 60_000;

describe("zoom maths", () => {
  it("zooms around the pointer: the time under it stays put", () => {
    const range = { from: 0, to: 10 * HOUR };
    const at = 2 * HOUR; // a fifth of the way across
    const next = zoom(range, 0.5, at);
    expect(next.to - next.from).toBe(5 * HOUR);
    expect((at - next.from) / (next.to - next.from)).toBeCloseTo(0.2);
  });

  it("turns wheel deltas into a smooth factor, in for up and out for down", () => {
    expect(wheelFactor(-100)).toBeLessThan(1);
    expect(wheelFactor(100)).toBeGreaterThan(1);
    expect(wheelFactor(100) * wheelFactor(-100)).toBeCloseTo(1);
    // Lines (Firefox) count as about 16 px each.
    expect(wheelFactor(3, 1)).toBeCloseTo(wheelFactor(48));
    // A huge delta is capped.
    expect(wheelFactor(10_000)).toBeCloseTo(wheelFactor(300));
  });

  it("pans by pixels the way dragging a map does", () => {
    const range = { from: 0, to: 10 * HOUR };
    // Dragging right shows earlier times.
    expect(panPixels(range, 100, 1000)).toEqual({ from: -HOUR, to: 9 * HOUR });
    expect(panPixels(range, -100, 1000)).toEqual({ from: HOUR, to: 11 * HOUR });
  });

  it("keeps the time under each finger when pinching", () => {
    const start = { from: 0, to: 10 * HOUR };
    const width = 1000;
    const next = pinchRange(start, 400, 600, 300, 700, width);
    // The times first under the fingers are now under them again.
    expect(msOf(300, next, width)).toBeCloseTo(msOf(400, start, width));
    expect(msOf(700, next, width)).toBeCloseTo(msOf(600, start, width));
    expect(next.to - next.from).toBeCloseTo(5 * HOUR);
  });

  it("pans with two fingers moving together, and with fingers too close", () => {
    const start = { from: 0, to: 10 * HOUR };
    const moved = pinchRange(start, 400, 600, 500, 700, 1000);
    expect(moved.to - moved.from).toBeCloseTo(10 * HOUR);
    expect(moved.from).toBeCloseTo(-HOUR);
    const close = pinchRange(start, 500, 505, 600, 604, 1000);
    expect(close.to - close.from).toBeCloseTo(10 * HOUR);
  });

  it("never zooms past the smallest span", () => {
    const tiny = pinchRange({ from: 0, to: 20 * MIN }, 100, 200, 0, 1000, 1000);
    expect(tiny.to - tiny.from).toBe(MIN_SPAN);
    expect(clampSpan({ from: 0, to: 1 })).toEqual({
      from: 0.5 - MIN_SPAN / 2,
      to: 0.5 + MIN_SPAN / 2,
    });
  });

  it("zooms to a selection with room either side", () => {
    // A 12 min shower: 6 min (half) either side, but at least 10 min.
    expect(spanRange(60 * MIN, 72 * MIN)).toEqual({
      from: 50 * MIN,
      to: 82 * MIN,
    });
    // A 2 h dryer run: an hour either side.
    expect(spanRange(0, 2 * HOUR)).toEqual({ from: -HOUR, to: 3 * HOUR });
    // A moment: centred, at least the smallest span.
    const moment = spanRange(HOUR, null);
    expect((moment.from + moment.to) / 2).toBe(HOUR);
  });

  it("zooms to a Shift-dragged span of the time axis", () => {
    const range = { from: 0, to: 10 * HOUR };
    expect(brushRange(range, 600, 200, 1000)).toEqual({
      from: 2 * HOUR,
      to: 6 * HOUR,
    });
    expect(brushRange(range, 200, 203, 1000)).toBeNull();
  });

  it("fetches half a span more either side, never past now", () => {
    const now = 100 * HOUR;
    const range = { from: 90 * HOUR, to: 100 * HOUR };
    const fetched = fetchRange(range, now);
    expect(fetched).toEqual({ from: 85 * HOUR, to: 100 * HOUR });
    expect(within(range, fetched)).toBe(true);
    expect(within({ from: 84 * HOUR, to: 90 * HOUR }, fetched)).toBe(false);
  });
});
