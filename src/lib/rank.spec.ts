import { describe, expect, it } from "vitest";
import { energyProducers } from "./picker";
import {
  EMPTY_RANK,
  isUsageMeter,
  mergeRecent,
  rankEntities,
  usageMeters,
} from "./rank";
import type { HassEntityState, HassLike } from "./types";

const st = (
  entity_id: string,
  state: string,
  attributes: Record<string, unknown>
): HassEntityState => ({ entity_id, state, attributes });

const meter = (unit: string, cls: string, name: string) => ({
  friendly_name: name,
  unit_of_measurement: unit,
  device_class: cls,
  state_class: "total_increasing",
});

const hass = {
  states: Object.fromEntries(
    [
      st("sensor.gas", "1010", meter("ft³", "gas", "Gas meter")),
      st("sensor.water", "500", meter("gal", "water", "Water meter")),
      st("sensor.grid_import", "9000", meter("kWh", "energy", "Grid import")),
      st("sensor.grid_export", "300", meter("kWh", "energy", "Grid export")),
      st(
        "sensor.envoy_lifetime_energy_production",
        "40",
        meter("MWh", "energy", "Envoy Lifetime energy production")
      ),
      st("sensor.solar_today", "0", meter("kWh", "energy", "Solar today")),
      st("sensor.gateway_power", "300", {
        friendly_name: "solar gateway Consumption",
        unit_of_measurement: "W",
        device_class: "power",
        state_class: "measurement",
      }),
      st("sensor.house_power", "620", {
        friendly_name: "House power",
        unit_of_measurement: "W",
        device_class: "power",
        state_class: "measurement",
      }),
      st("sensor.energy_cost", "3.1", {
        friendly_name: "Energy cost",
        unit_of_measurement: "USD",
        device_class: "monetary",
        state_class: "total",
      }),
      st("sensor.temp", "61", {
        friendly_name: "Basement temperature",
        unit_of_measurement: "°F",
        device_class: "temperature",
      }),
      st("sensor.humidity", "40", {
        friendly_name: "Humidity",
        unit_of_measurement: "%",
      }),
    ].map((s) => [s.entity_id, s])
  ),
} as unknown as HassLike;

describe("usage meters", () => {
  it("takes energy, power, gas and water, not export, production or money", () => {
    expect(usageMeters(hass, EMPTY_RANK)).toEqual([
      "sensor.gas",
      "sensor.grid_import",
      "sensor.water",
      "sensor.house_power",
      "sensor.gateway_power",
    ]);
  });

  it("never takes the Energy dashboard's export, solar or battery sensors", () => {
    const prefs = {
      energy_sources: [
        {
          type: "grid",
          stat_energy_from: "sensor.grid_in",
          stat_energy_to: "sensor.grid_out",
        },
        { type: "solar", stat_energy_from: "sensor.roof" },
        {
          type: "battery",
          stat_energy_from: "sensor.bat_out",
          stat_energy_to: "sensor.bat_in",
        },
      ],
    };
    const producers = energyProducers(prefs);
    expect([...producers].sort()).toEqual([
      "sensor.bat_in",
      "sensor.bat_out",
      "sensor.grid_out",
      "sensor.roof",
    ]);
    const roof = st("sensor.roof", "1", meter("kWh", "energy", "Roof"));
    expect(isUsageMeter(roof, { consumers: [], producers })).toBe(false);
    expect(isUsageMeter(roof, { consumers: [], producers: new Set() })).toBe(
      true
    );
  });

  it("puts the Energy dashboard's consumers first, in its order", () => {
    expect(
      usageMeters(hass, { ...EMPTY_RANK, consumers: ["sensor.water"] })[0]
    ).toBe("sensor.water");
  });
});

describe("rankEntities", () => {
  it("groups favourites, meters, annotated, recent, then the rest", () => {
    const groups = rankEntities(hass, Object.keys(hass.states), {
      ...EMPTY_RANK,
      favourites: ["sensor.temp"],
      annotated: ["sensor.humidity", "sensor.gas"],
      recent: ["sensor.energy_cost"],
    });
    expect(groups.map((g) => [g.title, g.ids])).toEqual([
      ["Favourites", ["sensor.temp"]],
      [
        "Meters: energy, power, gas, water",
        [
          "sensor.gas",
          "sensor.grid_import",
          "sensor.water",
          "sensor.house_power",
          "sensor.gateway_power",
        ],
      ],
      ["With annotations", ["sensor.humidity"]],
      ["Recent", ["sensor.energy_cost"]],
      [
        "Other entities",
        [
          "sensor.envoy_lifetime_energy_production",
          "sensor.grid_export",
          "sensor.solar_today",
        ],
      ],
    ]);
  });
});

describe("mergeRecent", () => {
  it("merges viewed and annotated, newest first, each once", () => {
    expect(
      mergeRecent(
        [
          { id: "sensor.a", at: 300 },
          { id: "sensor.b", at: 100 },
          { id: "sensor.old", at: 0 },
        ],
        [
          { entity_id: "sensor.b", updated_ms: 400 },
          { entity_id: "sensor.c", updated_ms: 200 },
        ]
      )
    ).toEqual([
      { id: "sensor.b", at: 400, why: "annotated" },
      { id: "sensor.a", at: 300, why: "viewed" },
      { id: "sensor.c", at: 200, why: "annotated" },
      { id: "sensor.old", at: 0, why: "viewed" },
    ]);
  });
});
