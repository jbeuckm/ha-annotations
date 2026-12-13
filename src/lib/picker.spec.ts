import { describe, expect, it } from "vitest";
import {
  buildItems,
  chartable,
  deleteView,
  energyConsumers,
  energyEntities,
  facets,
  filterItems,
  keyRegistries,
  labelGroups,
  lastView,
  loadViews,
  mergeViews,
  noteRecent,
  presets,
  recentEntities,
  recentViewed,
  saveView,
  setLastView,
} from "./picker";
import type { HassEntityState, HassLike } from "./types";

const state = (
  entity_id: string,
  s: string,
  attributes: Record<string, unknown> = {}
): HassEntityState => ({ entity_id, state: s, attributes });

const hass = {
  states: Object.fromEntries(
    [
      state("sensor.water_meter", "41200", {
        friendly_name: "Water meter",
        device_class: "water",
        state_class: "total_increasing",
        unit_of_measurement: "gal",
      }),
      state("sensor.gas_meter", "12431", {
        friendly_name: "Gas meter",
        device_class: "gas",
        state_class: "total_increasing",
        unit_of_measurement: "ft³",
      }),
      state("sensor.house_power", "620", {
        friendly_name: "House power",
        unit_of_measurement: "W",
      }),
      state("sensor.basement_temp", "61.2", {
        friendly_name: "Basement temperature",
        device_class: "temperature",
        unit_of_measurement: "°F",
      }),
      state("sensor.basement_humidity", "unavailable", {
        friendly_name: "Basement humidity",
        device_class: "humidity",
        unit_of_measurement: "%",
      }),
      state("sensor.sun_next_dawn", "2026-12-13T12:00:00+00:00", {
        device_class: "timestamp",
      }),
      state("light.kitchen", "on"),
      state("input_number.setpoint", "68"),
    ].map((s) => [s.entity_id, s])
  ),
  connection: { sendMessagePromise: async () => ({}) },
} as unknown as HassLike;

const registries = keyRegistries({
  areas: [
    { area_id: "basement", name: "Basement" },
    { area_id: "utility", name: "Utility room" },
  ],
  devices: [
    { id: "d1", name: "Flume", area_id: "utility" },
    {
      id: "d2",
      name: "Sensor pod",
      name_by_user: "Basement pod",
      area_id: "basement",
    },
  ],
  entities: [
    { entity_id: "sensor.water_meter", device_id: "d1" },
    { entity_id: "sensor.gas_meter", area_id: "utility", labels: ["meters"] },
    { entity_id: "sensor.basement_temp", device_id: "d2" },
    { entity_id: "sensor.basement_humidity", device_id: "d2" },
  ],
  labels: [{ label_id: "meters", name: "Meters" }],
});

const items = (recent: string[] = []) =>
  buildItems(hass, registries, {
    annotated: new Set(["sensor.gas_meter"]),
    energy: new Set(["sensor.house_power"]),
    watched: new Set(["sensor.gas_meter"]),
    recent,
  });

describe("entity picker", () => {
  it("offers only entities a chart can draw", () => {
    expect(items().map((i) => i.id)).not.toContain("light.kitchen");
    expect(items().map((i) => i.id)).not.toContain("sensor.sun_next_dawn");
    expect(chartable(hass.states["input_number.setpoint"])).toBe(true);
    // Unavailable but numeric by its unit: offered when asked for.
    expect(chartable(hass.states["sensor.basement_humidity"])).toBe(true);
  });

  it("finds each one's area (its own or its device's), device and kind", () => {
    const by = Object.fromEntries(items().map((i) => [i.id, i]));
    expect(by["sensor.water_meter"]).toMatchObject({
      area: "Utility room",
      device: "Flume",
      kind: "water",
      meter: true,
    });
    expect(by["sensor.gas_meter"].area).toBe("Utility room");
    expect(by["sensor.basement_temp"].device).toBe("Basement pod");
    // No device class: the unit says power.
    expect(by["sensor.house_power"].kind).toBe("power");
  });

  it("sorts meters first (counting meters before power), then annotated, then recent", () => {
    const list = items(["sensor.basement_temp"]);
    expect(list.slice(0, 4).map((i) => [i.id, i.group])).toEqual([
      ["sensor.gas_meter", "meter"],
      ["sensor.water_meter", "meter"],
      ["sensor.house_power", "meter"],
      ["sensor.basement_temp", "recent"],
    ]);
  });

  it("puts favourites above everything, in the order starred", () => {
    const list = buildItems(hass, registries, {
      annotated: new Set(["sensor.gas_meter"]),
      energy: new Set(),
      watched: new Set(),
      recent: [],
      favourites: ["input_number.setpoint", "sensor.basement_temp"],
    });
    expect(list.slice(0, 3).map((i) => i.id)).toEqual([
      "input_number.setpoint",
      "sensor.basement_temp",
      "sensor.gas_meter",
    ]);
    expect(list[0]).toMatchObject({ favourite: true, group: "favourite" });
    expect(presets(list)[0]).toMatchObject({
      id: "favourites",
      ids: ["input_number.setpoint", "sensor.basement_temp"],
    });
  });

  it("lists Home Assistant's labels with their entities, to open all", () => {
    expect(labelGroups(items())).toEqual([
      { id: "meters", name: "Meters", ids: ["sensor.gas_meter"] },
    ]);
  });

  it("searches name, id, area, device and label, all words", () => {
    const find = (text: string) =>
      filterItems(items(), { text }).map((i) => i.id);
    expect(find("utility")).toEqual(["sensor.gas_meter", "sensor.water_meter"]);
    expect(find("basement pod")).toEqual(["sensor.basement_temp"]);
    expect(find("meters gas")).toEqual(["sensor.gas_meter"]);
    expect(find("setpoint")).toEqual(["input_number.setpoint"]);
  });

  it("filters by area, kind, device and label, and hides unavailable", () => {
    const all = items();
    expect(filterItems(all, { area: "basement" }).map((i) => i.id)).toEqual([
      "sensor.basement_temp",
    ]);
    expect(
      filterItems(all, { area: "basement", unavailable: true }).map((i) => i.id)
    ).toContain("sensor.basement_humidity");
    expect(filterItems(all, { kind: "gas" })).toHaveLength(1);
    expect(filterItems(all, { device: "d1" })[0].id).toBe("sensor.water_meter");
    expect(filterItems(all, { label: "meters" })[0].id).toBe(
      "sensor.gas_meter"
    );
  });

  it("lists only the areas and kinds there are, with counts", () => {
    const f = facets(filterItems(items(), {}));
    expect(f.areas).toEqual([
      { id: "basement", name: "Basement", count: 1 },
      { id: "utility", name: "Utility room", count: 2 },
    ]);
    expect(f.kinds.map((k) => k.name)).toEqual([
      "Gas",
      "Other",
      "Power",
      "Temperature",
      "Water",
    ]);
    expect(f.labels).toEqual([{ id: "meters", name: "Meters", count: 1 }]);
  });

  it("makes presets for meters, annotated, energy and watched", () => {
    const list = presets(items());
    expect(list.map((p) => p.id)).toEqual([
      "meters",
      "annotated",
      "energy",
      "watched",
    ]);
    expect(Object.fromEntries(list.map((p) => [p.id, p.ids]))).toEqual({
      meters: ["sensor.gas_meter", "sensor.water_meter", "sensor.house_power"],
      annotated: ["sensor.gas_meter"],
      energy: ["sensor.house_power"],
      watched: ["sensor.gas_meter"],
    });
  });

  it("reads the Energy dashboard's entities from its preferences", () => {
    const prefs = {
      energy_sources: [
        {
          type: "grid",
          flow_from: [{ stat_energy_from: "sensor.grid_in", stat_cost: null }],
          flow_to: [{ stat_energy_to: "sensor.grid_out" }],
          stat_rate: "sensor.house_power",
        },
        { type: "gas", stat_energy_from: "sensor.gas_meter" },
        { type: "solar", stat_energy_from: "tibber:energy_x" },
      ],
      device_consumption: [{ stat_consumption: "sensor.dryer_energy" }],
    };
    expect([...energyEntities(prefs)].sort()).toEqual([
      "sensor.dryer_energy",
      "sensor.gas_meter",
      "sensor.grid_in",
      "sensor.grid_out",
      "sensor.house_power",
    ]);
    expect(energyEntities(null).size).toBe(0);
  });
});

function memory() {
  const data: Record<string, string> = {};
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe("recent entities and saved views", () => {
  it("keeps the most recently viewed first, at most 30", () => {
    const s = memory();
    noteRecent(["sensor.a"], s);
    noteRecent(["sensor.b", "sensor.a"], s);
    expect(recentEntities(s)).toEqual(["sensor.b", "sensor.a"]);
    noteRecent(
      Array.from({ length: 40 }, (_, i) => `sensor.x${i}`),
      s
    );
    expect(recentEntities(s)).toHaveLength(30);
  });

  it("keeps when each was viewed, and reads the older list without times", () => {
    const s = memory();
    s.setItem("annotations.picker.recent", JSON.stringify(["sensor.old"]));
    noteRecent(["sensor.new"], s, 5000);
    expect(recentViewed(s)).toEqual([
      { id: "sensor.new", at: 5000 },
      { id: "sensor.old", at: 0 },
    ]);
  });

  it("merges this browser's views into the server's, the server's winning", () => {
    expect(
      mergeViews(
        [{ name: "Utilities", rows: ["sensor.gas"] }],
        [
          { name: "utilities", rows: ["sensor.x"] },
          { name: "Basement", rows: ["sensor.t"] },
        ]
      )
    ).toEqual([
      { name: "Basement", rows: ["sensor.t"] },
      { name: "Utilities", rows: ["sensor.gas"] },
    ]);
  });

  it("saves, replaces (any case), lists and deletes views", () => {
    const s = memory();
    saveView({ name: "Utilities", rows: ["sensor.gas_meter"] }, s);
    saveView({ name: "Basement", rows: ["sensor.basement_temp"] }, s);
    saveView({ name: "utilities ", rows: ["sensor.water_meter"] }, s);
    expect(loadViews(s)).toEqual([
      { name: "Basement", rows: ["sensor.basement_temp"] },
      { name: "utilities", rows: ["sensor.water_meter"] },
    ]);
    setLastView("Basement", s);
    expect(lastView(s)).toBe("Basement");
    deleteView("Basement", s);
    expect(loadViews(s).map((v) => v.name)).toEqual(["utilities"]);
    expect(lastView(s)).toBeNull();
  });
});

describe("energyConsumers", () => {
  it("takes grid import, gas, water and devices, not export, solar or external statistics", () => {
    const prefs = {
      energy_sources: [
        { type: "gas", stat_energy_from: "sensor.gas_meter_reading" },
        {
          type: "grid",
          stat_energy_from: "sensor.grid_import_energy",
          stat_energy_to: "sensor.grid_export_energy",
        },
        {
          type: "solar",
          stat_energy_from: "sensor.envoy_lifetime_energy_production",
        },
        { type: "grid", stat_energy_from: "xcel:electric_import" },
        {
          type: "grid",
          flow_from: [{ stat_energy_from: "sensor.old_import" }],
          flow_to: [{ stat_energy_to: "sensor.old_export" }],
        },
        { type: "water", stat_energy_from: "sensor.water" },
      ],
      device_consumption: [{ stat_consumption: "sensor.dryer_energy" }],
    };
    expect(energyConsumers(prefs)).toEqual([
      "sensor.gas_meter_reading",
      "sensor.grid_import_energy",
      "sensor.old_import",
      "sensor.water",
      "sensor.dryer_energy",
    ]);
    expect(energyConsumers(null)).toEqual([]);
  });
});
