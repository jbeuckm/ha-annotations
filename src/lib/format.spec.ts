import { describe, expect, it } from "vitest";
import { eventAmounts, formatAmount, formatSpan, meterName } from "./format";
import type { ActivityEvent, HassLike } from "./types";

const hass = {
  states: {
    "sensor.water": {
      entity_id: "sensor.water",
      state: "1",
      attributes: { friendly_name: "Water meter", unit_of_measurement: "L" },
    },
    "sensor.gas": {
      entity_id: "sensor.gas",
      state: "1",
      attributes: { friendly_name: "gas_meter Reading" },
    },
  },
  connection: { sendMessagePromise: async () => ({}) },
} as unknown as HassLike;

describe("formatAmount", () => {
  it("rounds to two decimals and adds the unit", () => {
    expect(formatAmount(1.256, "kWh")).toBe("1.26 kWh");
    expect(formatAmount(40, "")).toBe("40");
  });
});

describe("meterName", () => {
  it("replaces underscores in device-derived names", () => {
    expect(meterName(hass, "sensor.gas")).toBe("gas meter Reading");
    expect(meterName(hass, "sensor.none")).toBe("sensor.none");
  });
});

describe("formatSpan", () => {
  it("shows the day and both times in the given zone", () => {
    const start = Date.parse("2026-01-15T14:00:00Z");
    const text = formatSpan(
      start,
      start + 12 * 60_000,
      "en-GB",
      "Europe/Berlin"
    );
    expect(text).toBe("Thu 15 Jan, 15:00–15:12");
  });

  it("shows one time for an instant", () => {
    const start = Date.parse("2026-01-15T14:00:00Z");
    expect(formatSpan(start, start, "en-GB", "UTC")).toBe("Thu 15 Jan, 14:00");
  });
});

describe("eventAmounts", () => {
  it("names each meter, falling back to the entity id", () => {
    const event = {
      meters: {
        "sensor.water": { amount: 40, start: 0, end: 0 },
        "sensor.other": { amount: 2, start: 0, end: 0 },
      },
    } as unknown as ActivityEvent;
    expect(eventAmounts(hass, event)).toEqual([
      "sensor.other 2",
      "Water meter 40 L",
    ]);
  });
});
