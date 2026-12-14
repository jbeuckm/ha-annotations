import type { HassEntityState, HassLike } from "./types";

/** Marks a state that isn't live: the entity has no state right now (its
 * integration hasn't loaded since a restart) and this is it as last known,
 * from the recorder. A chart for it says it is waiting for a reading. */
export const RECALLED = "annotations_recalled";
/** Fired on window when entities as last known arrive. */
export const RECALLED_EVENT = "annotations-recalled";

interface Recalled {
  state: string;
  attributes: Record<string, unknown>;
  last_changed?: number | null;
}

/** Entities with no state, as last known, per Home Assistant connection. */
const known = new WeakMap<object, Map<string, HassEntityState>>();
/** Entities asked for already, per connection (asked once each). */
const asked = new WeakMap<object, Set<string>>();
const wrapped = new WeakMap<object, { size: number; hass: HassLike }>();
const pending = new WeakMap<object, Promise<boolean>>();

function store(hass: HassLike): Map<string, HassEntityState> {
  let found = known.get(hass.connection);
  if (!found) known.set(hass.connection, (found = new Map()));
  return found;
}

/** Ask the backend once for the entities the panel may show that have no
 * state now (the Energy meters, those with annotations, favourites and
 * watched, and `entityIds`), as last known. Resolves true when it learned
 * of any new one. */
export function recall(
  hass: HassLike,
  entityIds: string[] = []
): Promise<boolean> {
  const seen = asked.get(hass.connection) ?? new Set<string>();
  asked.set(hass.connection, seen);
  const first = !seen.has("*");
  const wanted = entityIds.filter((id) => !seen.has(id) && !hass.states[id]);
  if (!first && !wanted.length) return Promise.resolve(false);
  seen.add("*");
  wanted.forEach((id) => seen.add(id));
  const before = pending.get(hass.connection) ?? Promise.resolve(false);
  const next = before.then(async () => {
    try {
      const found = await hass.connection.sendMessagePromise<{
        entities: Record<string, Recalled>;
      }>({
        type: "annotations/recall",
        ...(wanted.length ? { entity_ids: wanted } : {}),
      });
      const into = store(hass);
      let added = false;
      for (const [id, e] of Object.entries(found?.entities ?? {})) {
        if (into.has(id)) continue;
        into.set(id, {
          entity_id: id,
          state: e.state,
          attributes: { ...e.attributes, [RECALLED]: true },
          last_changed:
            e.last_changed != null
              ? new Date(e.last_changed).toISOString()
              : undefined,
        });
        added = true;
      }
      // The panel and cards draw again with them.
      if (added) window.dispatchEvent(new CustomEvent(RECALLED_EVENT));
      return added;
    } catch {
      return false;
    }
  });
  pending.set(hass.connection, next);
  return next;
}

/** `hass` with the entities that have no state now added as last known,
 * so every chart, picker and list keeps them; a live state always wins.
 * The same object back when there are none (or all are live again). */
export function withRecalled(hass: HassLike): HassLike;
export function withRecalled(hass: HassLike | undefined): HassLike | undefined;
export function withRecalled(hass: HassLike | undefined): HassLike | undefined {
  if (!hass?.connection) return hass;
  const found = known.get(hass.connection);
  if (!found?.size) return hass;
  const missing = [...found.values()].filter((s) => !hass.states[s.entity_id]);
  if (!missing.length) return hass;
  const cached = wrapped.get(hass);
  if (cached && cached.size === missing.length) return cached.hass;
  const states = { ...hass.states };
  for (const s of missing) states[s.entity_id] = s;
  const out = Object.assign(
    Object.create(Object.getPrototypeOf(hass)) as HassLike,
    hass,
    { states }
  );
  wrapped.set(hass, { size: missing.length, hass: out });
  return out;
}

/** Whether an entity is shown as last known, waiting for a live reading. */
export function isRecalled(hass: HassLike | undefined, id: string): boolean {
  return !!hass?.states[id]?.attributes?.[RECALLED];
}
