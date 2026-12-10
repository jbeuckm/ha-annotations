import type { ActivityEvent, DatapointNote, HassLike } from "./types";

const DOMAIN = "household_activity";
export const EVENTS_CHANGED = `${DOMAIN}_events_changed`;

export async function fetchEvents(
  hass: HassLike,
  status: ActivityEvent["status"] | null = "new",
  limit = 50
): Promise<ActivityEvent[]> {
  const result = await hass.connection.sendMessagePromise<{
    events: ActivityEvent[];
  }>({ type: `${DOMAIN}/events`, status, limit });
  return result.events ?? [];
}

export async function fetchLabels(hass: HassLike): Promise<string[]> {
  const result = await hass.connection.sendMessagePromise<{
    labels: string[];
  }>({ type: `${DOMAIN}/labels` });
  return result.labels ?? [];
}

export function labelEvent(
  hass: HassLike,
  eventId: string,
  label: string
): Promise<unknown> {
  return hass.connection.sendMessagePromise({
    type: `${DOMAIN}/label`,
    event_id: eventId,
    label,
  });
}

export function ignoreEvent(hass: HassLike, eventId: string): Promise<unknown> {
  return hass.connection.sendMessagePromise({
    type: `${DOMAIN}/ignore`,
    event_id: eventId,
  });
}

/** Unlabelled events like this one: same meters, similar amount and length. */
export async function fetchSimilar(
  hass: HassLike,
  eventId: string
): Promise<ActivityEvent[]> {
  const result = await hass.connection.sendMessagePromise<{
    events: ActivityEvent[];
  }>({ type: `${DOMAIN}/similar`, event_id: eventId });
  return result.events ?? [];
}

export async function labelMany(
  hass: HassLike,
  eventIds: string[],
  label: string
): Promise<number> {
  const result = await hass.connection.sendMessagePromise<{
    labelled: number;
  }>({ type: `${DOMAIN}/label_many`, event_ids: eventIds, label });
  return result.labelled ?? 0;
}

export async function ignoreMany(
  hass: HassLike,
  eventIds: string[]
): Promise<number> {
  const result = await hass.connection.sendMessagePromise<{
    ignored: number;
  }>({ type: `${DOMAIN}/ignore_many`, event_ids: eventIds });
  return result.ignored ?? 0;
}

/** Data Points notes overlapping a range. Empty when Data Points is missing. */
export async function fetchNotes(
  hass: HassLike,
  start: Date,
  end: Date
): Promise<DatapointNote[]> {
  try {
    const result = await hass.connection.sendMessagePromise<{
      events: DatapointNote[];
    }>({
      type: "hass_datapoints/events",
      start_time: start.toISOString(),
      end_time: end.toISOString(),
    });
    return result.events ?? [];
  } catch {
    return [];
  }
}

export type HistoryPoint = [number, number];

/** Numeric history for one entity as [ms, value] points. */
export async function fetchHistory(
  hass: HassLike,
  entityId: string,
  start: Date,
  end: Date
): Promise<HistoryPoint[]> {
  const result = await hass.connection.sendMessagePromise<
    Record<string, Array<{ s: string; lu?: number; lc?: number }>>
  >({
    type: "history/history_during_period",
    start_time: start.toISOString(),
    end_time: end.toISOString(),
    entity_ids: [entityId],
    minimal_response: true,
    no_attributes: true,
    include_start_time_state: true,
  });
  const points: HistoryPoint[] = [];
  for (const row of result[entityId] ?? []) {
    const value = Number(row.s);
    const seconds = row.lu ?? row.lc;
    if (Number.isFinite(value) && typeof seconds === "number") {
      points.push([seconds * 1000, value]);
    }
  }
  return points;
}
