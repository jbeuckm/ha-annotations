import type {
  Annotation,
  AnnotationDraft,
  DatapointNote,
  HassLike,
  HistoryPoint,
  PendingChange,
  SpanProposal,
  Watched,
} from "./types";

const DOMAIN = "annotations";
export const CHANGED_EVENT = `${DOMAIN}_changed`;

function send<T>(hass: HassLike, message: Record<string, unknown>): Promise<T> {
  return hass.connection.sendMessagePromise<T>(message);
}

export interface ListFilters {
  start_ms?: number;
  end_ms?: number;
  entity_ids?: string[];
  label?: string;
  tag?: string;
  limit?: number;
}

export async function listAnnotations(
  hass: HassLike,
  filters: ListFilters = {}
): Promise<Annotation[]> {
  const clean = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== "")
  );
  const result = await send<{ annotations: Annotation[] }>(hass, {
    type: `${DOMAIN}/list`,
    ...clean,
  });
  return result.annotations ?? [];
}

function fields(draft: AnnotationDraft): Record<string, unknown> {
  const out: Record<string, unknown> = {
    start_ms: Math.round(draft.start),
    end_ms: draft.end === null ? null : Math.round(draft.end),
    label: draft.label.trim(),
    note: draft.note,
    tags: draft.tags,
    entity_ids: draft.entity_ids,
  };
  if (draft.amount !== undefined && draft.amount !== null) {
    out.amount = draft.amount;
  }
  return out;
}

export async function saveAnnotation(
  hass: HassLike,
  draft: AnnotationDraft
): Promise<Annotation> {
  const result = draft.id
    ? await send<{ annotation: Annotation }>(hass, {
        type: `${DOMAIN}/update`,
        annotation_id: draft.id,
        ...fields(draft),
      })
    : await send<{ annotation: Annotation }>(hass, {
        type: `${DOMAIN}/create`,
        ...fields(draft),
      });
  return result.annotation;
}

export function deleteAnnotation(hass: HassLike, id: string): Promise<unknown> {
  return send(hass, { type: `${DOMAIN}/delete`, annotation_id: id });
}

export async function fetchLabels(
  hass: HassLike
): Promise<{ labels: string[]; tags: string[] }> {
  const result = await send<{ labels: string[]; tags: string[] }>(hass, {
    type: `${DOMAIN}/labels`,
  });
  return { labels: result.labels ?? [], tags: result.tags ?? [] };
}

export async function proposeSpans(
  hass: HassLike,
  entityId: string,
  start: number,
  end: number
): Promise<SpanProposal[]> {
  const result = await send<{ spans: SpanProposal[] }>(hass, {
    type: `${DOMAIN}/propose`,
    entity_id: entityId,
    start_ms: Math.round(start),
    end_ms: Math.round(end),
  });
  return result.spans ?? [];
}

export async function fetchPending(hass: HassLike): Promise<PendingChange[]> {
  const result = await send<{ pending: PendingChange[] }>(hass, {
    type: `${DOMAIN}/pending`,
  });
  return result.pending ?? [];
}

export function answerPending(
  hass: HassLike,
  pendingId: string,
  label: string
): Promise<unknown> {
  return send(hass, {
    type: `${DOMAIN}/answer`,
    pending_id: pendingId,
    label: label.trim(),
  });
}

export function dismissPending(
  hass: HassLike,
  pendingId: string
): Promise<unknown> {
  return send(hass, { type: `${DOMAIN}/dismiss`, pending_id: pendingId });
}

export async function fetchWatched(hass: HassLike): Promise<Watched[]> {
  const result = await send<{ watched: Watched[] }>(hass, {
    type: `${DOMAIN}/watched`,
  });
  return result.watched ?? [];
}

export async function setWatched(
  hass: HassLike,
  entityId: string,
  changes: { enabled?: boolean; min_steps?: number | null }
): Promise<Watched[]> {
  const result = await send<{ watched: Watched[] }>(hass, {
    type: `${DOMAIN}/set_watched`,
    entity_id: entityId,
    ...changes,
  });
  return result.watched ?? [];
}

export async function importItems(
  hass: HassLike,
  items: Record<string, unknown>[]
): Promise<{ imported: number; skipped: number; invalid: number }> {
  const result = await send<{
    result: { imported: number; skipped: number; invalid: number };
  }>(hass, { type: `${DOMAIN}/import`, items });
  return result.result;
}

/** All Data Points notes in a range; empty when Data Points is missing. */
export async function fetchDatapointNotes(
  hass: HassLike,
  start: Date,
  end: Date
): Promise<DatapointNote[] | null> {
  try {
    const result = await send<{ events: DatapointNote[] }>(hass, {
      type: "hass_datapoints/events",
      start_time: start.toISOString(),
      end_time: end.toISOString(),
    });
    return result.events ?? [];
  } catch {
    return null;
  }
}

/** Numeric history as [ms, value] points, per entity. */
export async function fetchHistory(
  hass: HassLike,
  entityIds: string[],
  start: number,
  end: number
): Promise<Record<string, HistoryPoint[]>> {
  if (!entityIds.length) return {};
  const result = await send<
    Record<string, Array<{ s: string; lu?: number; lc?: number }>>
  >(hass, {
    type: "history/history_during_period",
    start_time: new Date(start).toISOString(),
    end_time: new Date(end).toISOString(),
    entity_ids: entityIds,
    minimal_response: true,
    no_attributes: true,
    include_start_time_state: true,
  });
  const out: Record<string, HistoryPoint[]> = {};
  for (const entityId of entityIds) {
    const points: HistoryPoint[] = [];
    for (const row of result[entityId] ?? []) {
      const value = Number(row.s);
      const seconds = row.lu ?? row.lc;
      if (
        row.s !== "" &&
        Number.isFinite(value) &&
        typeof seconds === "number"
      ) {
        points.push([seconds * 1000, value]);
      }
    }
    out[entityId] = points;
  }
  return out;
}
