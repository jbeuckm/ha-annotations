import type { DatapointNote } from "./types";

export interface Bar {
  id: string;
  start: number;
  end: number;
  title: string;
}

export interface Lane {
  label: string;
  bars: Bar[];
}

/** One lane per activity (a range note's first tag), bars clipped to the day.
 * Lanes are ordered by their first bar; bars by start time. */
export function buildLanes(
  notes: DatapointNote[],
  dayStart: number,
  dayEnd: number
): Lane[] {
  const lanes = new Map<string, Lane>();
  for (const note of notes) {
    const tag = note.tags?.[0]?.trim();
    if (!tag || !note.end_timestamp) continue;
    const start = Date.parse(note.timestamp);
    const end = Date.parse(note.end_timestamp);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (end < dayStart || start > dayEnd) continue;
    const key = tag.toLowerCase();
    let lane = lanes.get(key);
    if (!lane) {
      lane = { label: tag, bars: [] };
      lanes.set(key, lane);
    }
    lane.bars.push({
      id: note.id,
      start: Math.max(start, dayStart),
      end: Math.min(end, dayEnd),
      title: note.message || tag,
    });
  }
  const result = [...lanes.values()];
  for (const lane of result) lane.bars.sort((a, b) => a.start - b.start);
  result.sort((a, b) => a.bars[0].start - b.bars[0].start);
  return result;
}

/** Local midnight to midnight for the day containing `ms`. */
export function dayBounds(ms: number): [number, number] {
  const start = new Date(ms);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return [start.getTime(), end.getTime()];
}
