import { xOf, type Range } from "./timeline";
import type { HistoryPoint } from "./types";

/** A selection's span; a moment has no end. */
export interface Span {
  start: number;
  end: number | null;
}

/** Which part of a selection is being moved: an edge, the whole of it,
 * a moment's one handle, or a moment being pulled out into a range. */
export type Grip = "start" | "end" | "body" | "at" | "extend";

/** The two edges never come closer than this. */
export const MIN_GAP = 60_000;
/** A press that moves less than this, or lasts under CLICK_MS and moves
 * less than CLICK_PX_QUICK, is a click: it makes a moment, never a tiny
 * range from a shaky hand. */
export const CLICK_PX = 4;
export const CLICK_MS = 300;
export const CLICK_PX_QUICK = 12;
/** On touch, a press that moves less than this is a tap, however long or
 * quick; more is a drag that selects. An hour is about 17 px on a phone,
 * so a drag across one bar must count. */
export const CLICK_PX_TOUCH = 8;

/** Each edge handle's hit area, [left, right] in px, `width` wide. Apart,
 * each is centred on its edge; closer than `width` (a short span, a
 * finger's 44 px), they meet in the middle and reach outwards instead of
 * overlapping, so both can still be grabbed. */
export function gripHits(
  x0: number,
  x1: number,
  width: number
): { start: [number, number]; end: [number, number] } {
  const half = width / 2;
  if (x1 - x0 >= width)
    return { start: [x0 - half, x0 + half], end: [x1 - half, x1 + half] };
  const mid = (x0 + x1) / 2;
  return {
    start: [Math.min(x0 - half, mid - width), mid],
    end: [mid, Math.max(x1 + half, mid + width)],
  };
}

export function isClick(dx: number, ms: number, touch = false): boolean {
  const moved = Math.abs(dx);
  // A finger wobbles more than a mouse: a tap on a phone is a moment (a
  // line), not a range a few px wide (a box).
  if (touch) return moved < CLICK_PX_TOUCH;
  return moved < CLICK_PX || (ms < CLICK_MS && moved < CLICK_PX_QUICK);
}

/** How an edge lands: on the nearest reading (default), anywhere (Alt),
 * or on the nearest detected change's edge (Shift). */
export type SnapMode = "reading" | "free" | "change";

export function snapMode(ev: {
  altKey?: boolean;
  shiftKey?: boolean;
}): SnapMode {
  if (ev.altKey) return "free";
  if (ev.shiftKey) return "change";
  return "reading";
}

/** The time in `times` nearest `ms`, if within `px` pixels on the chart. */
export function nearest(
  times: number[],
  ms: number,
  range: Range,
  width: number,
  px: number
): number | null {
  const x = xOf(ms, range, width);
  let best: number | null = null;
  let bestD = Infinity;
  for (const t of times) {
    const d = Math.abs(xOf(t, range, width) - x);
    if (d <= px && d < bestD) {
      best = t;
      bestD = d;
    }
  }
  return best;
}

/** Where an edge dragged to `ms` lands. Readings snap within 8 px;
 * change edges (Shift) within 40 px, else readings. */
export function snapEdge(
  ms: number,
  opts: {
    mode: SnapMode;
    points: HistoryPoint[];
    edges?: number[];
    range: Range;
    width: number;
  }
): number {
  if (opts.mode === "free") return Math.round(ms);
  const readings = opts.points.map(([t]) => t);
  if (opts.mode === "change") {
    const edge = nearest(opts.edges ?? [], ms, opts.range, opts.width, 40);
    if (edge !== null) return edge;
  }
  return nearest(readings, ms, opts.range, opts.width, 8) ?? Math.round(ms);
}

/** The span after moving `grip` to `ms` (for "body", by `ms - from`). The
 * edges never cross: they stay MIN_GAP apart. */
export function moveGrip(
  span: Span,
  grip: Grip,
  ms: number,
  from = span.start
): Span {
  const { start, end } = span;
  switch (grip) {
    case "start":
      return {
        start: end === null ? ms : Math.min(ms, end - MIN_GAP),
        end,
      };
    case "end":
      return { start, end: Math.max(ms, start + MIN_GAP) };
    case "at":
      return { start: ms, end: null };
    case "extend": {
      // Pulled out from a moment: the moment is one edge, the pointer the
      // other. Still a moment until it is at least MIN_GAP long.
      if (Math.abs(ms - start) < MIN_GAP) return { start, end: null };
      return ms > start ? { start, end: ms } : { start: ms, end: start };
    }
    case "body": {
      const shift = ms - from;
      return { start: start + shift, end: end === null ? null : end + shift };
    }
  }
}

/** One keyboard step for an edge at `at`: to the next (or previous)
 * reading, or a minute without readings; `big` goes 10 times as far. */
export function stepTime(
  at: number,
  direction: 1 | -1,
  big: boolean,
  points: HistoryPoint[]
): number {
  const count = big ? 10 : 1;
  const times = points.map(([t]) => t).sort((a, b) => a - b);
  const later = times.filter((t) => (direction > 0 ? t > at : t < at));
  if (later.length >= count) {
    return direction > 0 ? later[count - 1] : later[later.length - count];
  }
  return at + direction * count * 60_000;
}
