import {
  fetchEnergyPrefs,
  fetchEntities,
  setFavourite,
  type EntityActivity,
} from "./api";
import {
  energyConsumers,
  energyEntities,
  energyProducers,
  recentViewed,
} from "./picker";
import { mergeRecent, type RankContext } from "./rank";
import type { HassLike } from "./types";

/** Fired on window when favourites or what has annotations change. */
export const CONTEXT_EVENT = "annotations-entity-context";

export interface EntityContext {
  favourites: string[];
  /** Entities with annotations, latest first. */
  activity: EntityActivity[];
  consumers: string[];
  /** Every entity the Energy dashboard uses. */
  energy: Set<string>;
  /** Its export, solar and battery sensors. */
  producers: Set<string>;
}

export const EMPTY_CONTEXT: EntityContext = {
  favourites: [],
  activity: [],
  consumers: [],
  energy: new Set(),
  producers: new Set(),
};

let loading: Promise<EntityContext> | null = null;
let loadedFor: unknown = null;
let current: EntityContext = EMPTY_CONTEXT;

/** What is known now (empty until loaded). */
export function currentContext(): EntityContext {
  return current;
}

function announce() {
  window.dispatchEvent(new CustomEvent(CONTEXT_EVENT, { detail: current }));
}

/** Favourites, entities with annotations and the Energy dashboard's
 * meters: read once per connection, again with `refresh`. */
export function loadContext(
  hass: HassLike,
  refresh = false
): Promise<EntityContext> {
  if (loading && !refresh && loadedFor === hass.connection) return loading;
  loadedFor = hass.connection;
  loading = (async () => {
    const [entities, prefs] = await Promise.all([
      fetchEntities(hass).catch(() => ({ entities: [], favourites: [] })),
      fetchEnergyPrefs(hass),
    ]);
    current = {
      favourites: entities.favourites,
      activity: entities.entities,
      consumers: energyConsumers(prefs),
      energy: energyEntities(prefs),
      producers: energyProducers(prefs),
    };
    announce();
    return current;
  })();
  return loading;
}

/** Star or unstar an entity, on the server; shown at once everywhere. */
export async function toggleFavourite(
  hass: HassLike,
  entityId: string,
  on: boolean
): Promise<string[]> {
  const before = current.favourites;
  current = {
    ...current,
    favourites: on
      ? [...before.filter((id) => id !== entityId), entityId]
      : before.filter((id) => id !== entityId),
  };
  announce();
  try {
    const favourites = await setFavourite(hass, entityId, on);
    current = { ...current, favourites };
  } catch (err) {
    current = { ...current, favourites: before };
    throw err;
  } finally {
    announce();
  }
  return current.favourites;
}

/** Recently viewed here or annotated anywhere, newest first. */
export function recentList(ctx: EntityContext = current, limit = 20) {
  return mergeRecent(recentViewed(), ctx.activity, limit);
}

/** The context the ranking needs, with the extra entities known to have
 * annotations (those loaded in view). */
export function rankContext(
  ctx: EntityContext = current,
  annotated: string[] = []
): RankContext {
  const withAnnotations = [
    ...ctx.activity.map((a) => a.entity_id),
    ...annotated.filter((id) => !ctx.activity.some((a) => a.entity_id === id)),
  ];
  return {
    favourites: ctx.favourites,
    consumers: ctx.consumers,
    producers: ctx.producers,
    annotated: withAnnotations,
    recent: recentList(ctx, 30).map((r) => r.id),
  };
}

/** For tests: forget what was loaded. */
export function resetContext(): void {
  loading = null;
  loadedFor = null;
  current = EMPTY_CONTEXT;
}

/** Whether this user may change favourites and views on the server. */
export function canEdit(hass?: HassLike): boolean {
  return Boolean(hass?.user?.is_admin);
}
