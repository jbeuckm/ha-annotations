import {
  GROUP_ORDER,
  GROUP_TITLES,
  compareIn,
  groupOf,
  isUsageMeter,
  type EntityGroup,
  type RankContext,
} from "./rank";
import type { HassEntityState, HassLike } from "./types";

/** Home Assistant's registries as the frontend holds them (hass.areas,
 * hass.devices, hass.entities), or as config/*_registry/list returns them. */
export interface Registries {
  areas: Record<string, { area_id: string; name: string }>;
  devices: Record<
    string,
    {
      id: string;
      name?: string | null;
      name_by_user?: string | null;
      area_id?: string | null;
    }
  >;
  entities: Record<
    string,
    {
      entity_id: string;
      device_id?: string | null;
      area_id?: string | null;
      labels?: string[];
      hidden?: boolean;
    }
  >;
  labels: Record<string, { label_id: string; name: string }>;
}

export const EMPTY_REGISTRIES: Registries = {
  areas: {},
  devices: {},
  entities: {},
  labels: {},
};

/** What else is known about entities, for sorting and presets. */
export interface PickContext {
  annotated: Set<string>;
  energy: Set<string>;
  watched: Set<string>;
  /** Most recently viewed first. */
  recent: string[];
  /** Starred entities, in the order starred. */
  favourites?: string[];
  /** The Energy dashboard's consumption meters, in its order. */
  consumers?: string[];
  /** Its export, solar and battery sensors. */
  producers?: Set<string>;
}

export interface PickItem {
  id: string;
  name: string;
  areaId: string | null;
  area: string | null;
  deviceId: string | null;
  device: string | null;
  labels: Array<{ id: string; name: string }>;
  /** Its device class (energy, gas, water, temperature …) or, without
   * one, what its unit says; "other" when neither tells. */
  kind: string;
  unit: string;
  /** A meter that only counts up (state_class total or total_increasing). */
  meter: boolean;
  available: boolean;
  annotated: boolean;
  energy: boolean;
  watched: boolean;
  /** Its place among recently viewed entities, or -1. */
  recent: number;
  favourite: boolean;
  /** A meter of what the household uses (energy, power, gas, water; not
   * export or production). */
  usage: boolean;
  /** Which group it is listed in: favourites, meters, with annotations,
   * recent, other. */
  group: EntityGroup;
}

const CHART_DOMAINS = /^(sensor|number|input_number|counter)\./;

const UNIT_KINDS: Array<[RegExp, string]> = [
  [/^(k|M|G)?Wh$/, "energy"],
  [/^(k|M|G)?W$/, "power"],
  [/^(gal|L|mL)$/, "water"],
  [/^(ft³|m³|CCF|MCF)$/, "gas"],
  [/^°[CF]$/, "temperature"],
  [/^(V|mV)$/, "voltage"],
  [/^(A|mA)$/, "current"],
];

/** Readable names for kinds (device classes). */
const KIND_NAMES: Record<string, string> = {
  energy: "Energy",
  power: "Power",
  gas: "Gas",
  water: "Water",
  temperature: "Temperature",
  humidity: "Humidity",
  voltage: "Voltage",
  current: "Current",
  monetary: "Cost",
  battery: "Battery",
  illuminance: "Light",
  pressure: "Pressure",
  other: "Other",
};

export function kindName(kind: string): string {
  return (
    KIND_NAMES[kind] ??
    kind.charAt(0).toUpperCase() + kind.slice(1).replace(/_/g, " ")
  );
}

export function kindOf(state: HassEntityState): string {
  const cls = state.attributes.device_class;
  if (typeof cls === "string" && cls) return cls;
  const unit = state.attributes.unit_of_measurement;
  if (typeof unit === "string") {
    for (const [re, kind] of UNIT_KINDS) if (re.test(unit)) return kind;
  }
  return "other";
}

const UNAVAILABLE = new Set(["unavailable", "unknown", ""]);

/** Whether a chart can draw it: a numeric domain with a number for a state
 * (or, while unavailable, a unit or state class that says it has one). */
export function chartable(state: HassEntityState): boolean {
  if (!CHART_DOMAINS.test(state.entity_id)) return false;
  if (UNAVAILABLE.has(state.state))
    return Boolean(
      state.attributes.unit_of_measurement || state.attributes.state_class
    );
  return Number.isFinite(Number(state.state));
}

/** Every chartable entity, with its area, device, labels and kind. */
export function buildItems(
  hass: HassLike,
  registries: Registries,
  context: PickContext
): PickItem[] {
  const items: PickItem[] = [];
  const rank = toRank(context);
  for (const state of Object.values(hass.states)) {
    if (!chartable(state)) continue;
    const id = state.entity_id;
    const entry = registries.entities[id];
    if (entry?.hidden) continue;
    const deviceId = entry?.device_id ?? null;
    const device = deviceId ? registries.devices[deviceId] : undefined;
    const areaId = entry?.area_id ?? device?.area_id ?? null;
    const name = state.attributes.friendly_name;
    const unit = state.attributes.unit_of_measurement;
    const stateClass = state.attributes.state_class;
    items.push({
      id,
      name: typeof name === "string" && name ? name.replace(/_/g, " ") : id,
      areaId,
      area: areaId ? (registries.areas[areaId]?.name ?? null) : null,
      deviceId,
      device: device ? (device.name_by_user ?? device.name ?? null) : null,
      labels: (entry?.labels ?? []).map((l) => ({
        id: l,
        name: registries.labels[l]?.name ?? l,
      })),
      kind: kindOf(state),
      unit: typeof unit === "string" ? unit : "",
      meter: stateClass === "total" || stateClass === "total_increasing",
      available: !UNAVAILABLE.has(state.state),
      annotated: context.annotated.has(id),
      energy: context.energy.has(id),
      watched: context.watched.has(id),
      recent: context.recent.indexOf(id),
      favourite: rank.favourites.includes(id),
      usage: isUsageMeter(state, rank),
      group: groupOf(hass, id, rank),
    });
  }
  return sortItems(items, hass, rank);
}

function toRank(context: PickContext): RankContext {
  return {
    favourites: context.favourites ?? [],
    consumers: context.consumers ?? [],
    producers: context.producers ?? new Set(),
    annotated: [...context.annotated],
    recent: context.recent,
  };
}

/** In their groups: favourites, usage meters (energy, power, gas, water;
 * the Energy dashboard's first), entities with annotations, recently
 * viewed, the rest; by name inside each unless the group has its own
 * order. */
export function sortItems(
  items: PickItem[],
  hass?: HassLike,
  rank?: RankContext
): PickItem[] {
  const g = (i: PickItem) => GROUP_ORDER.indexOf(i.group);
  const recent = (i: PickItem) => (i.recent < 0 ? Infinity : i.recent);
  return [...items].sort(
    (a, b) =>
      g(a) - g(b) ||
      (hass && rank && a.group === b.group
        ? compareIn(hass, a.group, rank)(a.id, b.id)
        : 0) ||
      recent(a) - recent(b) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id)
  );
}

/** The heading for a group in a list. */
export function groupTitle(group: EntityGroup): string {
  return GROUP_TITLES[group];
}

export interface Filters {
  text?: string;
  area?: string | null;
  kind?: string | null;
  device?: string | null;
  label?: string | null;
  /** Show unavailable entities too (hidden by default). */
  unavailable?: boolean;
}

/** The items that match: every word of the search in its name, entity id,
 * area, device or labels, and each chosen filter. */
export function filterItems(items: PickItem[], filters: Filters): PickItem[] {
  const words = (filters.text ?? "")
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w);
  return items.filter((i) => {
    if (!filters.unavailable && !i.available) return false;
    if (filters.area && i.areaId !== filters.area) return false;
    if (filters.kind && i.kind !== filters.kind) return false;
    if (filters.device && i.deviceId !== filters.device) return false;
    if (filters.label && !i.labels.some((l) => l.id === filters.label))
      return false;
    if (!words.length) return true;
    const text = [
      i.name,
      i.id,
      i.area ?? "",
      i.device ?? "",
      kindName(i.kind),
      ...i.labels.map((l) => l.name),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

export interface Facet {
  id: string;
  name: string;
  count: number;
}

/** The areas, kinds, devices and labels the items actually have, each
 * with how many, for the filter menus. */
export function facets(items: PickItem[]): {
  areas: Facet[];
  kinds: Facet[];
  devices: Facet[];
  labels: Facet[];
} {
  const count = (pairs: Array<[string | null, string | null]>): Facet[] => {
    const map = new Map<string, Facet>();
    for (const [id, name] of pairs) {
      if (!id) continue;
      const f = map.get(id) ?? { id, name: name ?? id, count: 0 };
      f.count += 1;
      map.set(id, f);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  };
  return {
    areas: count(items.map((i) => [i.areaId, i.area])),
    kinds: count(items.map((i) => [i.kind, kindName(i.kind)])),
    devices: count(items.map((i) => [i.deviceId, i.device])),
    labels: count(
      items.flatMap((i) =>
        i.labels.map((l): [string, string] => [l.id, l.name])
      )
    ),
  };
}

export interface Preset {
  id: string;
  name: string;
  ids: string[];
}

/** Ready-made sets: favourites, usage meters (energy, power, gas, water;
 * not export or production), everything with annotations, the Energy
 * dashboard's sensors, and the watched entities. Only those with something
 * in them. */
export function presets(items: PickItem[]): Preset[] {
  const ids = (pick: (i: PickItem) => boolean) =>
    items.filter((i) => i.available && pick(i)).map((i) => i.id);
  return [
    {
      id: "favourites",
      name: "★ Favourites",
      ids: ids((i) => i.favourite),
    },
    {
      id: "meters",
      name: "Meters (energy, power, gas, water)",
      ids: ids((i) => i.usage),
    },
    {
      id: "annotated",
      name: "Everything with annotations",
      ids: ids((i) => i.annotated),
    },
    {
      id: "energy",
      name: "Energy dashboard sensors",
      ids: ids((i) => i.energy),
    },
    { id: "watched", name: "Watched entities", ids: ids((i) => i.watched) },
  ].filter((p) => p.ids.length);
}

/** Home Assistant's own labels on these entities, each with the entities
 * that carry it (available ones), for "Open all". Read only. */
export function labelGroups(
  items: PickItem[]
): Array<{ id: string; name: string; ids: string[] }> {
  const map = new Map<string, { id: string; name: string; ids: string[] }>();
  for (const item of items) {
    if (!item.available) continue;
    for (const l of item.labels) {
      const g = map.get(l.id) ?? { id: l.id, name: l.name, ids: [] };
      g.ids.push(item.id);
      map.set(l.id, g);
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const ENTITY_ID = /^[a-z_]+\.[a-z0-9_]+$/;

/** Every entity the Energy dashboard uses, from energy/get_prefs: any
 * `stat_*` field holding an entity id (grid, solar, battery, gas, water,
 * device consumption, power), whatever the shape around it. External
 * statistics ("domain:name") are not entities and are left out. */
export function energyEntities(prefs: unknown): Set<string> {
  const out = new Set<string>();
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node)) {
        if (
          key.startsWith("stat_") &&
          typeof value === "string" &&
          ENTITY_ID.test(value)
        )
          out.add(value);
        else walk(value);
      }
    }
  };
  walk(prefs);
  return out;
}

/** What the household uses, from energy/get_prefs: the grid's import, gas
 * and water meters and the individual devices, in the dashboard's order.
 * Not export or solar production, which no one annotates "that was the
 * shower" on, and not external statistics. */
export function energyConsumers(prefs: unknown): string[] {
  const out: string[] = [];
  const add = (id: unknown) => {
    if (typeof id === "string" && ENTITY_ID.test(id) && !out.includes(id))
      out.push(id);
  };
  const p = (prefs ?? {}) as {
    energy_sources?: Array<{
      type?: string;
      stat_energy_from?: unknown;
      flow_from?: Array<{ stat_energy_from?: unknown }>;
    }>;
    device_consumption?: Array<{ stat_consumption?: unknown }>;
  };
  for (const source of p.energy_sources ?? []) {
    if (!["grid", "gas", "water"].includes(source.type ?? "")) continue;
    add(source.stat_energy_from);
    // Older grid sources list their import meters under flow_from.
    for (const flow of source.flow_from ?? []) add(flow.stat_energy_from);
  }
  for (const device of p.device_consumption ?? []) add(device.stat_consumption);
  return out;
}

/** What the Energy dashboard counts as given back or made, not used: grid
 * export (any `stat_energy_to`), and every sensor of a solar or battery
 * source. Never offered as a meter to annotate by default. */
export function energyProducers(prefs: unknown): Set<string> {
  const out = new Set<string>();
  const all = (node: unknown) =>
    energyEntities(node).forEach((id) => out.add(id));
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node)) {
        if (
          key === "stat_energy_to" &&
          typeof value === "string" &&
          ENTITY_ID.test(value)
        )
          out.add(value);
        else walk(value);
      }
    }
  };
  const p = (prefs ?? {}) as { energy_sources?: Array<{ type?: string }> };
  for (const source of p.energy_sources ?? []) {
    if (["solar", "battery"].includes(source.type ?? "")) all(source);
    else walk(source);
  }
  return out;
}

/** Registries from websocket lists (config/*_registry/list), keyed. */
export function keyRegistries(lists: {
  areas?: Array<{ area_id: string; name: string }>;
  devices?: Array<Registries["devices"][string]>;
  entities?: Array<Registries["entities"][string]>;
  labels?: Array<{ label_id: string; name: string }>;
}): Registries {
  const by = <T>(list: T[] | undefined, key: (t: T) => string) =>
    Object.fromEntries((list ?? []).map((t) => [key(t), t]));
  return {
    areas: by(lists.areas, (a) => a.area_id),
    devices: by(lists.devices, (d) => d.id),
    entities: by(lists.entities, (e) => e.entity_id),
    labels: by(lists.labels, (l) => l.label_id),
  };
}

// ── recently viewed and saved views (this browser) ─────────────────────

const RECENT_KEY = "annotations.picker.recent";
const VIEWS_KEY = "annotations.views";
const LAST_VIEW_KEY = "annotations.views.last";

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

const store = (s?: StorageLike): StorageLike => s ?? window.localStorage;

function read<T>(key: string, fallback: T, s?: StorageLike): T {
  try {
    const value = JSON.parse(store(s).getItem(key) ?? "null") as T | null;
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown, s?: StorageLike) {
  try {
    store(s).setItem(key, JSON.stringify(value));
  } catch {
    // Not remembered.
  }
}

/** Recently viewed entities in this browser, latest first, with when (0
 * for those noted before times were kept). */
export function recentViewed(
  s?: StorageLike
): Array<{ id: string; at: number }> {
  const list = read<unknown>(RECENT_KEY, [], s);
  if (!Array.isArray(list)) return [];
  const out: Array<{ id: string; at: number }> = [];
  for (const item of list) {
    if (typeof item === "string") out.push({ id: item, at: 0 });
    else if (
      item &&
      typeof (item as { id?: unknown }).id === "string" &&
      typeof (item as { at?: unknown }).at === "number"
    )
      out.push(item as { id: string; at: number });
  }
  return out;
}

export function recentEntities(s?: StorageLike): string[] {
  return recentViewed(s).map((r) => r.id);
}

/** Note entities as just viewed (or annotated): latest first, at most 30. */
export function noteRecent(
  ids: string[],
  s?: StorageLike,
  now = Date.now()
): string[] {
  const list = [
    ...ids.map((id) => ({ id, at: now })),
    ...recentViewed(s).filter((r) => !ids.includes(r.id)),
  ];
  const kept = list.slice(0, 30);
  write(RECENT_KEY, kept, s);
  return kept.map((r) => r.id);
}

/** A named set of charts ("Utilities", "Basement"). */
export interface SavedView {
  name: string;
  rows: string[];
}

export function loadViews(s?: StorageLike): SavedView[] {
  const list = read<unknown>(VIEWS_KEY, [], s);
  if (!Array.isArray(list)) return [];
  return list.filter(
    (v): v is SavedView =>
      !!v &&
      typeof (v as SavedView).name === "string" &&
      Array.isArray((v as SavedView).rows)
  );
}

/** Save (or replace, by name, any case) a view; returns them all. */
export function saveView(view: SavedView, s?: StorageLike): SavedView[] {
  const name = view.name.trim();
  if (!name) return loadViews(s);
  const views = loadViews(s).filter(
    (v) => v.name.toLowerCase() !== name.toLowerCase()
  );
  views.push({ name, rows: [...view.rows] });
  views.sort((a, b) => a.name.localeCompare(b.name));
  write(VIEWS_KEY, views, s);
  return views;
}

/** Keep a copy of the server's views in this browser, as a fallback. */
export function replaceViews(views: SavedView[], s?: StorageLike): void {
  write(VIEWS_KEY, views, s);
}

const VIEWS_IMPORTED_KEY = "annotations.views.imported";

/** Whether this browser's views were already brought to the server. */
export function viewsImported(s?: StorageLike): boolean {
  return read<unknown>(VIEWS_IMPORTED_KEY, false, s) === true;
}

export function setViewsImported(s?: StorageLike): void {
  write(VIEWS_IMPORTED_KEY, true, s);
}

/** Views from the server with this browser's added (the server's win on a
 * name, any case). */
export function mergeViews(
  server: SavedView[],
  local: SavedView[]
): SavedView[] {
  const names = new Set(server.map((v) => v.name.toLowerCase()));
  return [
    ...server,
    ...local.filter((v) => !names.has(v.name.toLowerCase())),
  ].sort((a, b) => a.name.localeCompare(b.name));
}

export function deleteView(name: string, s?: StorageLike): SavedView[] {
  const views = loadViews(s).filter((v) => v.name !== name);
  write(VIEWS_KEY, views, s);
  if (lastView(s) === name) setLastView(null, s);
  return views;
}

export function lastView(s?: StorageLike): string | null {
  const name = read<unknown>(LAST_VIEW_KEY, null, s);
  return typeof name === "string" ? name : null;
}

export function setLastView(name: string | null, s?: StorageLike): void {
  write(LAST_VIEW_KEY, name, s);
}
