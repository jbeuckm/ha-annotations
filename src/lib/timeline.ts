import type { Annotation, HistoryPoint } from "./types";

export interface Range {
  from: number;
  to: number;
}

export const HOUR = 3_600_000;
export const PERIODS: Array<{ label: string; ms: number }> = [
  { label: "6 h", ms: 6 * HOUR },
  { label: "24 h", ms: 24 * HOUR },
  { label: "7 d", ms: 7 * 24 * HOUR },
  { label: "30 d", ms: 30 * 24 * HOUR },
];
export const MIN_SPAN = 10 * 60_000;
export const MAX_SPAN = 366 * 24 * HOUR;

/** Zoom by `factor` (<1 zooms in) keeping `center` in place. */
export function zoom(range: Range, factor: number, center?: number): Range {
  const span = range.to - range.from;
  const next = Math.min(MAX_SPAN, Math.max(MIN_SPAN, span * factor));
  const c = center ?? range.from + span / 2;
  const left = (c - range.from) / span;
  const from = c - next * left;
  return { from, to: from + next };
}

/** Move by a fraction of the visible span (negative is earlier). */
export function pan(range: Range, fraction: number): Range {
  const shift = (range.to - range.from) * fraction;
  return { from: range.from + shift, to: range.to + shift };
}

export function lastPeriod(ms: number, now: number): Range {
  return { from: now - ms, to: now };
}

export const xOf = (ms: number, range: Range, width: number): number =>
  ((ms - range.from) / Math.max(1, range.to - range.from)) * width;

/** Where to draw a marker `half` px wide either side of `x`, kept whole
 * inside a plot `width` wide: a moment made now sits at the right edge,
 * and would otherwise be cut in half there. */
export const markerX = (x: number, width: number, half: number): number =>
  width <= 2 * half ? width / 2 : Math.min(width - half, Math.max(half, x));

export const msOf = (x: number, range: Range, width: number): number =>
  range.from + (x / Math.max(1, width)) * (range.to - range.from);

/** A drag from x0 to x1 as a span; a click (under `clickPx`) is a point. */
export function selection(
  x0: number,
  x1: number,
  range: Range,
  width: number,
  clickPx = 4
): { start: number; end: number | null } {
  const a = Math.max(0, Math.min(width, Math.min(x0, x1)));
  const b = Math.max(0, Math.min(width, Math.max(x0, x1)));
  const start = Math.round(msOf(a, range, width));
  if (b - a < clickPx) return { start, end: null };
  return { start, end: Math.round(msOf(b, range, width)) };
}

/** A general annotation is on no entity: "on holiday", "guests staying". */
export const isGeneral = (a: Pick<Annotation, "entity_ids">): boolean =>
  a.entity_ids.length === 0;

/** Entities that have annotations in view, in first-seen order: the
 * timeline plots these automatically. */
export function entitiesWithAnnotations(annotations: Annotation[]): string[] {
  const seen: string[] = [];
  for (const a of [...annotations].sort((x, y) => x.start - y.start)) {
    for (const id of a.entity_ids) if (!seen.includes(id)) seen.push(id);
  }
  return seen;
}

/** Rows to plot: automatic ones plus added, minus removed. */
export function plottedEntities(
  auto: string[],
  added: string[],
  removed: string[]
): string[] {
  const out = [...auto, ...added.filter((id) => !auto.includes(id))];
  return out.filter((id) => !removed.includes(id));
}

/**
 * The label palette. No red or green: they mean "up" and "down" in Totals,
 * and they are the pair colour-blind eyes confuse most. These hues stay apart
 * under protanopia, deuteranopia and tritanopia by hue or by lightness. The
 * order keeps the old palette's blue, amber, violet and pink where they were,
 * so most labels keep their colour.
 */
export const PALETTE = [
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#06b6d4", // cyan (was green)
  "#a16207", // ochre (was red)
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#64748b", // slate (was teal)
  "#1e3a8a", // navy (was lime)
];

function rgbOf(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Hue (0–360), saturation and lightness (0–1) of an RGB colour. */
function hsl([r, g, b]: [number, number, number]): [number, number, number] {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rr) h = ((gg - bb) / d) % 6;
  else if (max === gg) h = (bb - rr) / d + 2;
  else h = (rr - gg) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

/** Whether a colour reads as red (rose and crimson included) or green
 * (lime to emerald), saturated enough to tell. */
function redOrGreen(hex: string): "red" | "green" | null {
  const rgb = rgbOf(hex);
  if (!rgb) return null;
  const [h, s, l] = hsl(rgb);
  if (s < 0.25 || l < 0.12 || l > 0.9) return null;
  if (h < 15 || h >= 335) return "red";
  if (h >= 70 && h < 165) return "green";
  return null;
}

export function isRedOrGreen(hex: string): boolean {
  return redOrGreen(hex) !== null;
}

/** What a stored red or green shows as: violet for a red, blue for a
 * green. Clearly neither, where the nearest palette colour would be a
 * reddish pink or a greenish cyan. */
const INSTEAD = { red: "#8b5cf6", green: "#3b82f6" } as const;

/** The palette colour nearest to `hex` (a weighted RGB distance); for a
 * red or a green, the one shown instead. */
export function nearestPaletteColor(hex: string): string {
  const kind = redOrGreen(hex);
  if (kind) return INSTEAD[kind];
  const rgb = rgbOf(hex);
  if (!rgb) return PALETTE[0];
  let best = PALETTE[0];
  let bestD = Infinity;
  for (const c of PALETTE) {
    const [r, g, b] = rgbOf(c)!;
    const rm = (rgb[0] + r) / 2;
    const d =
      (2 + rm / 256) * (rgb[0] - r) ** 2 +
      4 * (rgb[1] - g) ** 2 +
      (2 + (255 - rm) / 256) * (rgb[2] - b) ** 2;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

/**
 * A label's colour: its own, else a stable pick from the palette. A stored
 * red or green is shown as the nearest palette colour instead; the stored
 * value is never changed.
 */
export function colorFor(annotation: Pick<Annotation, "label" | "color">) {
  if (annotation.color)
    return isRedOrGreen(annotation.color)
      ? nearestPaletteColor(annotation.color)
      : annotation.color;
  let hash = 0;
  for (const ch of annotation.label.toLowerCase())
    hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

/** The readings drawn for a range: those in it, and the last before it. */
export function shownPoints(
  points: HistoryPoint[],
  range: Range
): HistoryPoint[] {
  const visible: HistoryPoint[] = [];
  for (const point of points) {
    if (point[0] <= range.to) visible.push(point);
  }
  const inView = visible.filter(([t]) => t >= range.from);
  const before = visible.filter(([t]) => t < range.from).pop();
  return before ? [before, ...inView] : inView;
}

/** The value → y mapping linePath uses, or null with no history. */
export function valueScale(
  points: HistoryPoint[],
  range: Range,
  height: number,
  pad = 4
): ((v: number) => number) | null {
  const shown = shownPoints(points, range);
  if (!shown.length) return null;
  const values = shown.map(([, v]) => v);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return (v: number) =>
    hi === lo
      ? height / 2
      : Math.round(
          (pad + (1 - (v - lo) / (hi - lo)) * (height - 2 * pad)) * 10
        ) / 10;
}

/** Step-line path of a series in a width × height box, or on `scale`. */
export function linePath(
  points: HistoryPoint[],
  range: Range,
  width: number,
  height: number,
  pad = 4,
  scale?: (v: number) => number
): string {
  const shown = shownPoints(points, range);
  const y = scale ?? valueScale(points, range, height, pad);
  if (!shown.length || !y) return "";
  let path = "";
  for (const [t, v] of shown) {
    const px = Math.round(Math.max(0, xOf(t, range, width)) * 10) / 10;
    path += path ? `H${px}V${y(v)}` : `M${px} ${y(v)}`;
  }
  return `${path}H${width}`;
}

/** A cumulative meter's usage per bucket, each from one of `starts` to the
 * next (the last lasting `size`): increases only, so a meter reset is not
 * counted as usage. */
export function usageBuckets(
  points: HistoryPoint[],
  range: Range,
  starts: number[],
  size: number
): Array<{ start: number; end: number; amount: number }> {
  const out = starts.map((start, i) => ({
    start,
    end: starts[i + 1] ?? start + size,
    amount: 0,
  }));
  const shown = shownPoints(points, range);
  for (let i = 1; i < shown.length; i++) {
    const [t, v] = shown[i];
    const rise = v - shown[i - 1][1];
    if (rise <= 0) continue;
    const bucket = out.find((b) => t >= b.start && t < b.end);
    if (bucket) bucket.amount += rise;
  }
  for (const b of out) b.amount = Math.round(b.amount * 1000) / 1000;
  return out;
}

/** A period this long or longer is shown per day, not per hour (an
 * hour is too thin a bar on a week). */
export const DAILY_FROM = 7 * 24 * HOUR - 60_000;

/** Whether a period's bars are per day (7 days or more) or per hour. */
export const perDay = (range: Range): boolean =>
  range.to - range.from >= DAILY_FROM;

/** Hours (or, from a week, days) for a meter's usage bars. */
export function bucketStarts(
  range: Range,
  days: (range: Range) => number[]
): { starts: number[]; size: number } {
  if (perDay(range)) {
    const midnights = days(range);
    const before = (midnights[0] ?? range.from) - 24 * HOUR;
    return {
      starts: [before, ...midnights].filter((t) => t + 24 * HOUR > range.from),
      size: 24 * HOUR,
    };
  }
  const starts: number[] = [];
  for (let t = Math.floor(range.from / HOUR) * HOUR; t < range.to; t += HOUR)
    starts.push(t);
  return { starts, size: HOUR };
}

/** A span dragged across a meter's bars, its edges moved to readings: the
 * start to the last reading at or before it, the end to the last reading
 * inside the span (its last change), so the span is what the meter
 * counted, not where an hour's bar (about 20 px on a phone) begins or
 * ends; its amount is unchanged. Readings are often only written when the
 * meter changes, so the first reading after the end can be hours later.
 * A start with no reading within the span's own length is left as is. */
export function snapToReadings(
  start: number,
  end: number,
  points: HistoryPoint[]
): { start: number; end: number } {
  const length = Math.max(1, end - start);
  let a = start;
  let b = end;
  for (const [t] of points) {
    if (t <= start && start - t <= length) a = t;
    else if (t > start && t <= end) b = t;
    else if (t > end) break;
  }
  return b > a ? { start: a, end: b } : { start, end };
}
