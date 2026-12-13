import { MAX_SPAN, MIN_SPAN, msOf, type Range } from "./timeline";

const MINUTE = 60_000;

/** A range of at least MIN_SPAN and at most MAX_SPAN, around its centre. */
export function clampSpan(range: Range): Range {
  const span = range.to - range.from;
  const next = Math.min(MAX_SPAN, Math.max(MIN_SPAN, span));
  if (next === span) return range;
  const centre = range.from + span / 2;
  return { from: centre - next / 2, to: centre + next / 2 };
}

/** How much one wheel event zooms: >1 zooms out (wheel down), <1 in. A
 * trackpad pinch arrives as small ctrl+wheel deltas, a mouse wheel as
 * ~100 px notches; both zoom smoothly. */
export function wheelFactor(deltaY: number, deltaMode = 0): number {
  const px = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1);
  return Math.exp(Math.max(-300, Math.min(300, px)) * 0.002);
}

/** The range after dragging the time axis `dx` px to the right (which
 * shows earlier times, as when dragging a map). */
export function panPixels(range: Range, dx: number, width: number): Range {
  const shift = (-dx / Math.max(1, width)) * (range.to - range.from);
  return { from: range.from + shift, to: range.to + shift };
}

/** Two fingers that started at a0 and b0 (px in the plot) on `start` and
 * are now at a1 and b1: the range that keeps the time under each finger
 * under it, so spreading zooms in, pinching zooms out, and moving both
 * pans. Fingers too close together just pan with their midpoint. */
export function pinchRange(
  start: Range,
  a0: number,
  b0: number,
  a1: number,
  b1: number,
  width: number
): Range {
  if (Math.abs(b0 - a0) < 12 || Math.abs(b1 - a1) < 12)
    return panPixels(start, (a1 + b1) / 2 - (a0 + b0) / 2, width);
  const ta = msOf(a0, start, width);
  const tb = msOf(b0, start, width);
  const perPx = (tb - ta) / (b1 - a1);
  if (!(perPx > 0))
    return panPixels(start, (a1 + b1) / 2 - (a0 + b0) / 2, width);
  const from = ta - a1 * perPx;
  return clampSpan({ from, to: from + width * perPx });
}

/** A span, or a moment, with room either side: what "Zoom to selection"
 * shows. Half the span each side (at least 10 min), so the change sits in
 * the middle half of the chart with its lead-in and tail visible. */
export function spanRange(
  start: number,
  end: number | null,
  padShare = 0.5,
  minPad = 10 * MINUTE
): Range {
  const last = end !== null && end > start ? end : start;
  const pad = Math.max(minPad, (last - start) * padShare);
  return clampSpan({ from: start - pad, to: last + pad });
}

/** The range when the shift-drag on the time axis went from x0 to x1 px. */
export function brushRange(
  range: Range,
  x0: number,
  x1: number,
  width: number
): Range | null {
  const a = Math.max(0, Math.min(width, Math.min(x0, x1)));
  const b = Math.max(0, Math.min(width, Math.max(x0, x1)));
  if (b - a < 6) return null;
  return clampSpan({ from: msOf(a, range, width), to: msOf(b, range, width) });
}

/** Whether `inner` lies within `outer`. */
export const within = (inner: Range, outer: Range): boolean =>
  inner.from >= outer.from && inner.to <= outer.to;

/** The range to fetch for `range`: half a span more either side, so small
 * pans and zooming in need no new fetch. Never past `now`. */
export function fetchRange(range: Range, now: number): Range {
  const span = range.to - range.from;
  return {
    from: Math.floor(range.from - span / 2),
    to: Math.ceil(Math.max(range.to, Math.min(range.to + span / 2, now))),
  };
}
