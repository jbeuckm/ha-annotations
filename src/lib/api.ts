import {
  energyConsumers,
  energyEntities,
  keyRegistries,
  type Registries,
} from "./picker";
import type {
  LabelUse,
  Annotation,
  Cost,
  CostTotal,
  NoCost,
  Totals,
  TotalsPeriod,
  AnnotationDraft,
  ChangeGroup,
  DatapointNote,
  DatapointsStatus,
  FoundPart,
  HassLike,
  HistoryPoint,
  Library,
  PendingChange,
  PendingGroup,
  SpanProposal,
  Suggestion,
  UnlabeledChange,
  Watched,
  WeatherCompare,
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
  /** With entity_ids: also general annotations (on no entity). */
  include_general?: boolean;
  /** Only general annotations. */
  general?: boolean;
  limit?: number;
  /** One annotation by id: a list of it, or empty. */
  annotation_id?: string;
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
  if (draft.one_off !== undefined) out.one_off = draft.one_off;
  if (draft.parts) {
    // Only the parts for entities still on the annotation.
    const parts = Object.fromEntries(
      Object.entries(draft.parts).filter(([id]) =>
        draft.entity_ids.includes(id)
      )
    );
    if (Object.keys(parts).length) out.parts = parts;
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
): Promise<{ labels: string[]; tags: string[]; uses: LabelUse[] }> {
  const result = await send<{
    labels: string[];
    tags: string[];
    uses?: LabelUse[];
  }>(hass, {
    type: `${DOMAIN}/labels`,
  });
  return {
    labels: result.labels ?? [],
    tags: result.tags ?? [],
    uses: result.uses ?? [],
  };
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

/** The queue: open prompts, and runs of similar ones as groups. */
export async function fetchQueue(
  hass: HassLike
): Promise<{ pending: PendingChange[]; groups: PendingGroup[] }> {
  const result = await send<{
    pending?: PendingChange[];
    groups?: PendingGroup[];
  }>(hass, { type: `${DOMAIN}/pending` });
  return { pending: result.pending ?? [], groups: result.groups ?? [] };
}

/** "Label all like this": one annotation per prompt. Returns them (each
 * with its `pending_id`) and every prompt that closed, for Undo. */
export async function answerMany(
  hass: HassLike,
  pendingIds: string[],
  label: string
): Promise<{
  annotations: (Annotation & { pending_id: string })[];
  closed: string[];
}> {
  const result = await send<{
    annotations?: (Annotation & { pending_id: string })[];
    closed?: string[];
  }>(hass, {
    type: `${DOMAIN}/answer_many`,
    pending_ids: pendingIds,
    label: label.trim(),
  });
  return { annotations: result.annotations ?? [], closed: result.closed ?? [] };
}

/** Undo "label all": delete those annotations and reopen those prompts. */
export async function undoAnswers(
  hass: HassLike,
  annotationIds: string[],
  pendingIds: string[]
): Promise<void> {
  await send(hass, {
    type: `${DOMAIN}/undo_answers`,
    annotation_ids: annotationIds,
    pending_ids: pendingIds,
  });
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
  changes: {
    enabled?: boolean;
    min_steps?: number | null;
    min_power?: number | null;
  }
): Promise<Watched[]> {
  const result = await send<{ watched: Watched[] }>(hass, {
    type: `${DOMAIN}/set_watched`,
    entity_id: entityId,
    ...changes,
  });
  return result.watched ?? [];
}

/** Whether Annotations is in sync with Data Points. */
export async function datapointsStatus(
  hass: HassLike
): Promise<DatapointsStatus> {
  return send<DatapointsStatus>(hass, {
    type: `${DOMAIN}/datapoints_status`,
  });
}

/** Sync with Data Points now; a no-op without it. */
export async function syncDatapoints(
  hass: HassLike
): Promise<DatapointsStatus> {
  const result = await send<{ status: DatapointsStatus }>(hass, {
    type: `${DOMAIN}/datapoints_sync`,
  });
  return result.status;
}

/** Every annotation as a Data Points event. */
export async function exportDatapoints(
  hass: HassLike
): Promise<DatapointNote[]> {
  const result = await send<{ events: DatapointNote[] }>(hass, {
    type: `${DOMAIN}/datapoints_export`,
  });
  return result.events ?? [];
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

/** Hourly long-term statistics as [ms, value] points, per entity, for
 * where state history doesn't reach: a meter's running sum (or state) at
 * the end of each hour, anything else's mean at its start. */
export async function fetchStatistics(
  hass: HassLike,
  entityIds: string[],
  start: number,
  end: number,
  cumulative: (entityId: string) => boolean
): Promise<Record<string, HistoryPoint[]>> {
  if (!entityIds.length) return {};
  const result = await send<
    Record<
      string,
      Array<{
        start: number | string;
        sum?: number | null;
        state?: number | null;
        mean?: number | null;
      }>
    >
  >(hass, {
    type: "recorder/statistics_during_period",
    start_time: new Date(start - HOUR_MS).toISOString(),
    end_time: new Date(end).toISOString(),
    statistic_ids: entityIds,
    period: "hour",
    types: ["sum", "state", "mean"],
  });
  const out: Record<string, HistoryPoint[]> = {};
  for (const entityId of entityIds) {
    const meter = cumulative(entityId);
    const points: HistoryPoint[] = [];
    for (const row of result[entityId] ?? []) {
      const begin =
        typeof row.start === "number" ? row.start : Date.parse(row.start);
      const value = meter ? (row.sum ?? row.state) : row.mean;
      if (typeof value === "number" && Number.isFinite(begin))
        points.push([meter ? begin + HOUR_MS : begin, value]);
    }
    out[entityId] = points;
  }
  return out;
}

const HOUR_MS = 3_600_000;

// ── library of known changes ─────────────────────────────────────────────

export async function fetchLibrary(hass: HassLike): Promise<Library> {
  const result = await send<{ library: Library }>(hass, {
    type: `${DOMAIN}/library`,
  });
  return result.library ?? { known: [], starters: [] };
}

export async function suggestLabels(
  hass: HassLike,
  entityId: string,
  start: number,
  end: number | null,
  amount?: number | null
): Promise<Suggestion[]> {
  const message: Record<string, unknown> = {
    type: `${DOMAIN}/suggest`,
    entity_id: entityId,
    start_ms: Math.round(start),
    end_ms: end === null ? null : Math.round(end),
  };
  if (amount !== undefined && amount !== null) message.amount = amount;
  const result = await send<{ suggestions: Suggestion[] }>(hass, message);
  return result.suggestions ?? [];
}

export async function fetchChanges(
  hass: HassLike,
  entityId: string,
  start: number,
  end: number,
  limit?: number
): Promise<UnlabeledChange[]> {
  const result = await send<{ changes: UnlabeledChange[] }>(hass, {
    type: `${DOMAIN}/changes`,
    entity_id: entityId,
    start_ms: Math.round(start),
    end_ms: Math.round(end),
    ...(limit ? { limit } : {}),
  });
  return result.changes ?? [];
}

/** Whether a known change prompts when seen; null goes back to the default. */
export function setPromptMode(
  hass: HassLike,
  entityId: string,
  label: string,
  mode: "ask" | "suggest" | null
): Promise<unknown> {
  return send(hass, {
    type: `${DOMAIN}/set_prompt`,
    entity_id: entityId,
    label,
    mode,
  });
}

export async function fetchChangesTogether(
  hass: HassLike,
  entityIds: string[],
  start: number,
  end: number
): Promise<ChangeGroup[]> {
  if (entityIds.length < 2) return [];
  const result = await send<{ groups: ChangeGroup[] }>(hass, {
    type: `${DOMAIN}/changes_together`,
    entity_ids: entityIds,
    start_ms: Math.round(start),
    end_ms: Math.round(end),
  });
  return result.groups ?? [];
}

/** Each entity's own change near a span, measured as Snap measures it (a
 * meter that didn't change has amount 0 and no span), with what it used
 * over the span itself (`span`) and whether its change runs past it
 * (`beyond`). Saves nothing. */
export async function findParts(
  hass: HassLike,
  entityIds: string[],
  start: number,
  end: number
): Promise<Record<string, FoundPart>> {
  if (!entityIds.length) return {};
  const result = await send<{ parts: Record<string, FoundPart> }>(hass, {
    type: `${DOMAIN}/parts`,
    entity_ids: entityIds,
    start_ms: Math.round(start),
    end_ms: Math.round(end),
  });
  return result.parts ?? {};
}

/** What a span across several entities looks like as one change. */
export async function suggestTogether(
  hass: HassLike,
  entityIds: string[],
  start: number,
  end: number
): Promise<Suggestion[]> {
  const result = await send<{ suggestions: Suggestion[] }>(hass, {
    type: `${DOMAIN}/suggest_together`,
    entity_ids: entityIds,
    start_ms: Math.round(start),
    end_ms: Math.round(end),
  });
  return result.suggestions ?? [];
}

export async function renameLabel(
  hass: HassLike,
  label: string,
  newLabel: string,
  entityId?: string
): Promise<number> {
  const result = await send<{ renamed: number }>(hass, {
    type: `${DOMAIN}/rename_label`,
    label,
    new_label: newLabel,
    ...(entityId ? { entity_id: entityId } : {}),
  });
  return result.renamed ?? 0;
}

export async function forgetLabel(
  hass: HassLike,
  entityId: string,
  label: string,
  forgotten: boolean
): Promise<void> {
  await send(hass, {
    type: `${DOMAIN}/forget`,
    entity_id: entityId,
    label,
    forgotten,
  });
}

/** The options Settings shows; both off unless turned on. */
export interface Options {
  suggest_starters: boolean;
  detect: boolean;
  /** "Looks like: Shower?" from your own labels, on a change you look at. */
  guesses?: boolean;
}

/** "No" to a guess for a change: not offered for it again. */
export async function rejectGuess(
  hass: HassLike,
  entityIds: string[],
  startMs: number,
  label: string
): Promise<void> {
  await send(hass, {
    type: `${DOMAIN}/reject_guess`,
    entity_ids: entityIds,
    start_ms: Math.round(startMs),
    label,
  });
}

export async function fetchOptions(hass: HassLike): Promise<Options> {
  const result = await send<{ options: Options }>(hass, {
    type: `${DOMAIN}/options`,
  });
  return result.options;
}

export async function setOptions(
  hass: HassLike,
  changes: Partial<Options>
): Promise<Options> {
  const result = await send<{ options: Options }>(hass, {
    type: `${DOMAIN}/set_options`,
    ...changes,
  });
  return result.options;
}

// ── registries and Energy preferences, for the entity picker ───────────

/** Areas, devices, entities and labels: from hass where the frontend has
 * them, else from the config/*_registry/list commands. Read-only. */
export async function fetchRegistries(hass: HassLike): Promise<Registries> {
  const list = async <T>(type: string): Promise<T[] | undefined> => {
    try {
      return await hass.connection.sendMessagePromise<T[]>({ type });
    } catch {
      return undefined;
    }
  };
  const [areas, devices, entities, labels] = await Promise.all([
    hass.areas
      ? undefined
      : list<{ area_id: string; name: string }>("config/area_registry/list"),
    hass.devices
      ? undefined
      : list<Registries["devices"][string]>("config/device_registry/list"),
    hass.entities
      ? undefined
      : list<Registries["entities"][string]>("config/entity_registry/list"),
    list<{ label_id: string; name: string }>("config/label_registry/list"),
  ]);
  const keyed = keyRegistries({ areas, devices, entities, labels });
  return {
    areas: hass.areas ?? keyed.areas,
    devices: hass.devices ?? keyed.devices,
    entities: hass.entities ?? keyed.entities,
    labels: keyed.labels,
  };
}

/** The entities in the Energy dashboard (energy/get_prefs, read only). */
export async function fetchEnergyEntities(
  hass: HassLike
): Promise<Set<string>> {
  try {
    return energyEntities(
      await hass.connection.sendMessagePromise({ type: "energy/get_prefs" })
    );
  } catch {
    // No Energy dashboard set up.
    return new Set();
  }
}

/** The Energy dashboard's consumption meters (see energyConsumers). */
export async function fetchEnergyConsumers(hass: HassLike): Promise<string[]> {
  try {
    return energyConsumers(
      await hass.connection.sendMessagePromise({ type: "energy/get_prefs" })
    );
  } catch {
    // No Energy dashboard set up.
    return [];
  }
}

/** What amounts not saved yet would cost at the Energy dashboard's prices
 * then (annotations/price): a cost, or null where no price applies. */
export async function priceItems(
  hass: HassLike,
  items: PriceItem[]
): Promise<(Cost | null)[]> {
  return (await priceWithReasons(hass, items)).costs;
}

export interface PriceItem {
  entity_id: string;
  amount: number | null;
  start_ms: number;
  end_ms?: number | null;
}

/** As priceItems, with why each one without a cost has none, and their
 * total by the one-price rule (the label's meter, else the most specific;
 * see `CostTotal`). */
export async function priceWithReasons(
  hass: HassLike,
  items: PriceItem[],
  label?: string
): Promise<{
  costs: (Cost | null)[];
  reasons: (NoCost | null)[];
  total: CostTotal | null;
}> {
  if (!items.length) return { costs: [], reasons: [], total: null };
  const result = await send<{
    costs: (Cost | null)[];
    reasons?: (NoCost | null)[];
    total?: CostTotal | null;
  }>(hass, {
    type: `${DOMAIN}/price`,
    items: items.map((i) => ({
      ...i,
      start_ms: Math.round(i.start_ms),
      end_ms: i.end_ms == null ? null : Math.round(i.end_ms),
    })),
    ...(label?.trim() ? { label: label.trim() } : {}),
  });
  const costs = result.costs ?? [];
  return {
    costs,
    reasons: result.reasons ?? costs.map(() => null),
    total: result.total ?? null,
  };
}

/** Price a label from one of its meters, or automatically (null). Admin. */
export async function setPriceMeter(
  hass: HassLike,
  label: string,
  entityId: string | null
): Promise<void> {
  await send(hass, {
    type: `${DOMAIN}/set_price_meter`,
    label,
    entity_id: entityId,
  });
}

export interface TotalsQuery {
  period: TotalsPeriod;
  anchor_ms?: number;
  start_ms?: number;
  end_ms?: number;
  include_one_offs?: boolean;
  label?: string;
  compare?: "previous" | "elapsed";
}

/** Totals per label over a period, beside the period before. */
export function fetchTotals(
  hass: HassLike,
  query: TotalsQuery
): Promise<Totals> {
  const clean = Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined && v !== "")
  );
  return send<Totals>(hass, { type: `${DOMAIN}/totals`, ...clean });
}

// ── entities with annotations, favourites and saved views ──────────────

export interface EntityActivity {
  entity_id: string;
  /** How many annotations it is on. */
  count: number;
  /** When one of them was last made or changed. */
  updated_ms: number;
}

/** Every entity with annotations (latest first) and the favourites. */
export async function fetchEntities(
  hass: HassLike
): Promise<{ entities: EntityActivity[]; favourites: string[] }> {
  const result = await send<{
    entities?: EntityActivity[];
    favourites?: string[];
  }>(hass, { type: `${DOMAIN}/entities` });
  return {
    entities: result.entities ?? [],
    favourites: result.favourites ?? [],
  };
}

/** Star or unstar an entity (admin); returns every favourite. */
export async function setFavourite(
  hass: HassLike,
  entityId: string,
  favourite: boolean
): Promise<string[]> {
  const result = await send<{ favourites?: string[] }>(hass, {
    type: `${DOMAIN}/set_favourites`,
    entity_id: entityId,
    favourite,
  });
  return result.favourites ?? [];
}

export interface StoredViews {
  views: Array<{ name: string; rows: string[] }>;
  /** False until a view was ever saved on the server. */
  stored: boolean;
}

export async function fetchViews(hass: HassLike): Promise<StoredViews> {
  const result = await send<Partial<StoredViews>>(hass, {
    type: `${DOMAIN}/views`,
  });
  return { views: result.views ?? [], stored: Boolean(result.stored) };
}

/** Replace the saved views on the server (admin). */
export async function storeViews(
  hass: HassLike,
  views: Array<{ name: string; rows: string[] }>
): Promise<StoredViews> {
  const result = await send<Partial<StoredViews>>(hass, {
    type: `${DOMAIN}/set_views`,
    views,
  });
  return { views: result.views ?? views, stored: true };
}

/** The Energy dashboard's settings (energy/get_prefs, read only), or null
 * without one. */
export async function fetchEnergyPrefs(hass: HassLike): Promise<unknown> {
  try {
    return await hass.connection.sendMessagePromise({
      type: "energy/get_prefs",
    });
  } catch {
    return null;
  }
}

// ── compare with the past ───────────────────────────────────────────────

export type Against = "previous" | "week" | "month" | "year" | "custom";

export interface CompareSide {
  amount?: number | null;
  cost?: number | null;
  currency?: string | null;
  /** A level's (temperature's) time-weighted mean. */
  mean?: number | null;
  /** Priced at a price from another time (the earliest known). */
  approx?: string;
  /** Measured from hourly statistics over an interval that isn't whole
   * hours (state history didn't reach back): ≈. */
  hourly?: boolean;
}

export interface CompareRow {
  entity_id: string;
  kind: "meter" | "power" | "money" | "level";
  unit: string;
  now: CompareSide;
  then: CompareSide;
  change: {
    amount: { abs: number; pct: number | null } | null;
    cost: { abs: number; pct: number | null } | null;
  };
  /** Where several meters measure one carrier: whether this one prices
   * it (the label's meter, else the most specific). */
  counted?: boolean;
}

export interface CompareResult {
  start: number;
  end: number;
  compare_start: number;
  compare_end: number;
  against: Against;
  so_far: boolean;
  currency: string;
  rows: CompareRow[];
  /** The cost now and then of the rows that count, one per carrier. */
  total?: {
    now: number | null;
    then: number | null;
    currency: string;
    change: { abs: number; pct: number | null } | null;
    priced_by: string[];
  } | null;
  /** Outdoor temperature over both: degree-days and use per degree-day. */
  weather?: WeatherCompare | null;
}

/** Each entity over [start, end) beside a past interval as long. */
export function fetchCompare(
  hass: HassLike,
  query: {
    entity_ids: string[];
    start_ms: number;
    end_ms: number;
    against?: Against;
    compare_start_ms?: number;
    elapsed?: boolean;
    label?: string;
  }
): Promise<CompareResult> {
  const clean = Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined)
  );
  return send<CompareResult>(hass, {
    type: `${DOMAIN}/compare`,
    ...clean,
    start_ms: Math.round(query.start_ms),
    end_ms: Math.round(query.end_ms),
  });
}

// ── weather context ─────────────────────────────────────────────────────

/** The outdoor temperature source and the degree-day base. */
export interface WeatherSettings {
  /** "auto", "none" or the entity picked. */
  source: string;
  /** What is used: the one picked, or the one found; null for none. */
  entity_id: string | null;
  /** What automatic finds (one outdoor sensor, or a single weather
   * entity); null when it isn't obvious. */
  detected: string | null;
  base: number;
  base_set: boolean;
  /** The home's unit, °F or °C. */
  unit: string;
  default_base: number;
  /** Temperature sensors and weather entities that could be the source. */
  candidates?: string[];
}

export async function fetchWeather(hass: HassLike): Promise<WeatherSettings> {
  const result = await send<{ weather: WeatherSettings }>(hass, {
    type: `${DOMAIN}/weather`,
  });
  return result.weather;
}

/** Set the source ("auto", "none" or an entity) or the base (null: the
 * default). Admin. */
export async function setWeather(
  hass: HassLike,
  changes: { source?: string; base?: number | null }
): Promise<WeatherSettings> {
  const result = await send<{ weather: WeatherSettings }>(hass, {
    type: `${DOMAIN}/set_weather`,
    ...changes,
  });
  return result.weather;
}

/** The outdoor temperature's readings over a span, for a chart's line. */
export async function fetchOutdoor(
  hass: HassLike,
  startMs: number,
  endMs: number
): Promise<{ entity_id: string | null; unit: string; points: HistoryPoint[] }> {
  const result = await send<{
    entity_id?: string | null;
    unit?: string;
    points?: HistoryPoint[];
  }>(hass, {
    type: `${DOMAIN}/outdoor_temperature`,
    start_ms: Math.round(startMs),
    end_ms: Math.round(endMs),
  });
  return {
    entity_id: result.entity_id ?? null,
    unit: result.unit ?? "",
    points: result.points ?? [],
  };
}
