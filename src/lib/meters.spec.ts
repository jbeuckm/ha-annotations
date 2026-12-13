import { describe, expect, it } from "vitest";
import { meterColor, meterKind } from "./meters";
import type { HassLike } from "./types";

const hass = {
  states: {
    "sensor.gas": {
      attributes: { device_class: "gas", unit_of_measurement: "ft³" },
    },
    "sensor.water": {
      attributes: { device_class: "water", unit_of_measurement: "gal" },
    },
    "sensor.kwh": {
      attributes: { device_class: "energy", unit_of_measurement: "kWh" },
    },
    "sensor.watts": { attributes: { unit_of_measurement: "W" } },
    "sensor.temp": {
      attributes: { device_class: "temperature", unit_of_measurement: "°F" },
    },
  },
} as unknown as HassLike;

describe("meter colours", () => {
  it("knows a meter's type, as the Energy dashboard does", () => {
    expect(meterKind(hass, "sensor.gas")).toBe("gas");
    expect(meterKind(hass, "sensor.water")).toBe("water");
    expect(meterKind(hass, "sensor.kwh")).toBe("electricity");
    expect(meterKind(hass, "sensor.watts")).toBe("electricity");
    expect(meterKind(hass, "sensor.temp")).toBeNull();
    expect(meterKind(hass, "sensor.gone")).toBeNull();
  });

  it("uses the Energy dashboard's colours, kept readable on either theme", () => {
    expect(meterColor("electricity", false)).toContain(
      "--energy-grid-consumption-color"
    );
    expect(meterColor("gas", true)).toMatch(
      /color-mix.*energy-gas-color.*white/
    );
    expect(meterColor("gas", false)).toBe("var(--energy-gas-color, #8e021b)");
    expect(meterColor("water", false)).toMatch(/black/);
    expect(meterColor(null, true)).toContain("--primary-color");
  });
});
