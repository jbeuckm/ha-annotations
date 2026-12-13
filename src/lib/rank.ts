import { chartable, kindOf } from "./picker";
import type { HassEntityState, HassLike } from "./types";

/** How entities are grouped wherever one is chosen: the user's favourites,
 * then utility meters (what is likely to get annotations), then those with
 * annotations, then the recently viewed or annotated, then the rest. */
export type EntityGroup =
  | "favourite"
  | "meter"
  | "annotated"
  | "recent"
  | "other";

export const GROUP_ORDER: EntityGroup[] = [
  "favourite",
  "meter",
  "annotated",
  "recent",
  "other",
];

export const GROUP_TITLES: Record<EntityGroup, string> = {
  favourite: "Favourites",
  meter: "Meters: energy, power, gas, water",
  annotated: "With annotations",
  recent: "Recent",
  other: "Other entities",
};

/** What is known about entities beyond their states. */
export interface RankContext {
  favourites: string[];
  /** The Energy dashboard's consumption meters (grid import, gas, water,
   * devices), in its order. */
  consumers: string[];
  /** The Energy dashboard's export, solar and battery sensors. */
  producers: Set<string>;
  /** Entities with annotations, latest first. */
  annotated: string[];
  /** Recently viewed or annotated, latest first. */
  recent: string[];
}

export const EMPTY_RANK: RankContext = {
  favourites: [],
  consumers: [],
  producers: new Set(),
  annotated: [],
  recent: [],
};

/** Names that say a sensor counts what the house gives back or makes, not
 * what it uses: no one annotates "that was the shower" on them. */
const NOT_USE =
  /export|return|feed[\s_-]?in|production|produced|generat|yield|sold|surplus/i;
/** Solar and inverter sensors are production unless they say they measure
 * use ("solar gateway consumption"). */
const SOLAR = /solar|(^|[\s_.])pv([\s_]|$)|inverter/i;
const USE = /consum|import|usage|load/i;

function namesProduction(text: string): boolean {
  return NOT_USE.test(text) || (SOLAR.test(text) && !USE.test(text));
}

const UTILITY_KINDS = new Set(["energy", "power", "gas", "water"]);

/** A meter of what the household uses: energy, power, gas or water that
 * isn't money, export or production. The Energy dashboard's consumption
 * meters always count; its export, solar and battery sensors never do. */
export function isUsageMeter(
  state: HassEntityState | undefined,
  ctx: Pick<RankContext, "consumers" | "producers">
): boolean {
  if (!state) return false;
  const id = state.entity_id;
  if (ctx.consumers.includes(id)) return true;
  if (ctx.producers.has(id)) return false;
  if (!chartable(state)) return false;
  if (!UTILITY_KINDS.has(kindOf(state))) return false;
  const name = state.attributes.friendly_name;
  if (namesProduction(`${id} ${typeof name === "string" ? name : ""}`))
    return false;
  return true;
}

export function groupOf(
  hass: HassLike,
  id: string,
  ctx: RankContext
): EntityGroup {
  if (ctx.favourites.includes(id)) return "favourite";
  if (isUsageMeter(hass.states[id], ctx)) return "meter";
  if (ctx.annotated.includes(id)) return "annotated";
  if (ctx.recent.includes(id)) return "recent";
  return "other";
}

function name(hass: HassLike, id: string): string {
  const n = hass.states[id]?.attributes.friendly_name;
  return typeof n === "string" && n ? n : id;
}

/** A sort key inside a group: favourites as starred; meters with the
 * Energy dashboard's first, gas, water and energy before power; the
 * annotated and the recent latest first; then by name. */
export function compareIn(
  hass: HassLike,
  group: EntityGroup,
  ctx: RankContext
): (a: string, b: string) => number {
  const pos = (list: string[], id: string) => {
    const i = list.indexOf(id);
    return i < 0 ? Infinity : i;
  };
  const byName = (a: string, b: string) =>
    name(hass, a).localeCompare(name(hass, b)) || a.localeCompare(b);
  const meterRank = (id: string) => {
    const state = hass.states[id];
    if (!state) return 3;
    if (kindOf(state) === "power") return 2;
    const sc = state.attributes.state_class;
    return sc === "total" || sc === "total_increasing" ? 0 : 1;
  };
  switch (group) {
    case "favourite":
      return (a, b) => pos(ctx.favourites, a) - pos(ctx.favourites, b);
    case "meter":
      return (a, b) =>
        pos(ctx.consumers, a) - pos(ctx.consumers, b) ||
        meterRank(a) - meterRank(b) ||
        byName(a, b);
    case "annotated":
      return (a, b) =>
        pos(ctx.annotated, a) - pos(ctx.annotated, b) || byName(a, b);
    case "recent":
      return (a, b) => pos(ctx.recent, a) - pos(ctx.recent, b) || byName(a, b);
    default:
      return byName;
  }
}

export interface RankedGroup {
  group: EntityGroup;
  title: string;
  ids: string[];
}

/** `ids` in their groups, in order, leaving out empty groups. */
export function rankEntities(
  hass: HassLike,
  ids: Iterable<string>,
  ctx: RankContext
): RankedGroup[] {
  const groups = new Map<EntityGroup, string[]>();
  for (const id of new Set(ids)) {
    const g = groupOf(hass, id, ctx);
    groups.set(g, [...(groups.get(g) ?? []), id]);
  }
  return GROUP_ORDER.filter((g) => groups.get(g)?.length).map((g) => ({
    group: g,
    title: GROUP_TITLES[g],
    ids: [...groups.get(g)!].sort(compareIn(hass, g, ctx)),
  }));
}

/** Every usage meter among the states, ranked as in the Meters group. */
export function usageMeters(hass: HassLike, ctx: RankContext): string[] {
  const ids = Object.keys(hass.states).filter((id) =>
    isUsageMeter(hass.states[id], ctx)
  );
  return ids.sort(compareIn(hass, "meter", ctx));
}

/** Recently viewed (this browser) and annotated (any browser, from the
 * annotations' updated times), newest first, each once. */
export function mergeRecent(
  viewed: Array<{ id: string; at: number }>,
  annotated: Array<{ entity_id: string; updated_ms: number }>,
  limit = 20
): Array<{ id: string; at: number; why: "viewed" | "annotated" }> {
  const best = new Map<
    string,
    { id: string; at: number; why: "viewed" | "annotated" }
  >();
  for (const v of viewed) {
    const old = best.get(v.id);
    if (!old || v.at > old.at) best.set(v.id, { ...v, why: "viewed" });
  }
  for (const a of annotated) {
    const old = best.get(a.entity_id);
    if (!old || a.updated_ms > old.at)
      best.set(a.entity_id, {
        id: a.entity_id,
        at: a.updated_ms,
        why: "annotated",
      });
  }
  return [...best.values()].sort((a, b) => b.at - a.at).slice(0, limit);
}
