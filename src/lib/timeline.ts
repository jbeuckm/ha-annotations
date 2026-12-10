import type { Annotation, DatapointNote, HistoryPoint } from "./types";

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
const MIN_SPAN = 10 * 60_000;
const MAX_SPAN = 366 * 24 * HOUR;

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

/** A label's colour: its own, else a stable pick from the palette. */
const PALETTE = [
  "#3b82f6",
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#84cc16",
];
export function colorFor(annotation: Pick<Annotation, "label" | "color">) {
  if (annotation.color) return annotation.color;
  let hash = 0;
  for (const ch of annotation.label.toLowerCase())
    hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

/** Step-line path of a series in a width × height box. */
function shownPoints(points: HistoryPoint[], range: Range): HistoryPoint[] {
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

export function linePath(
  points: HistoryPoint[],
  range: Range,
  width: number,
  height: number,
  pad = 4
): string {
  const shown = shownPoints(points, range);
  const y = valueScale(points, range, height, pad);
  if (!shown.length || !y) return "";
  let path = "";
  for (const [t, v] of shown) {
    const px = Math.round(Math.max(0, xOf(t, range, width)) * 10) / 10;
    path += path ? `H${px}V${y(v)}` : `M${px} ${y(v)}`;
  }
  return `${path}H${width}`;
}

/** Data Points notes as import items for annotations/import. Notes without
 * entities cannot be annotations here and are left out. */
export function datapointsToItems(notes: DatapointNote[]): {
  items: Record<string, unknown>[];
  without_entities: number;
} {
  const items: Record<string, unknown>[] = [];
  let withoutEntities = 0;
  for (const note of notes) {
    const start = Date.parse(note.timestamp);
    if (!Number.isFinite(start)) continue;
    if (!note.entity_ids?.length) {
      withoutEntities += 1;
      continue;
    }
    const end = note.end_timestamp ? Date.parse(note.end_timestamp) : NaN;
    const message = (note.message ?? "").trim();
    const label = (message || note.tags?.[0] || "Note").slice(0, 64);
    const extra = message.length > 64 ? message : "";
    items.push({
      source_id: `datapoints:${note.id}`,
      start_ms: start,
      end_ms: Number.isFinite(end) && end > start ? end : null,
      label,
      note: [extra, note.annotation ?? ""].filter(Boolean).join("\n\n"),
      tags: note.tags ?? [],
      entity_ids: note.entity_ids,
      color: /^#[0-9a-fA-F]{6}$/.test(note.color ?? "") ? note.color : null,
    });
  }
  return { items, without_entities: withoutEntities };
}

/** Line (0, 1, …) for each change label, so labels that would overlap on a
 * chart go on the next line down. Labels are [left, right] in px, in the
 * order they are drawn; at most `lines` lines, the last one shared. */
export function labelLines(
  spans: Array<[number, number]>,
  lines = 4,
  gap = 4
): number[] {
  const ends: number[] = [];
  return spans.map(([left, right]) => {
    let line = ends.findIndex((end) => left >= end + gap);
    if (line < 0) line = Math.min(ends.length, lines - 1);
    ends[line] = Math.max(ends[line] ?? -Infinity, right);
    return line;
  });
}
