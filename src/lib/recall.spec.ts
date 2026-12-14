import { describe, expect, it, vi } from "vitest";
import { isRecalled, recall, RECALLED, withRecalled } from "./recall";
import { isCumulative, numericEntities, entityUnit } from "./format";
import type { HassLike } from "./types";

const GAS = {
  state: "874330.0",
  attributes: {
    friendly_name: "gas_meter Reading",
    state_class: "total_increasing",
    unit_of_measurement: "ft³",
    device_class: "gas",
  },
  last_changed: Date.UTC(2026, 11, 13, 23, 43),
};

function hass(states: HassLike["states"] = {}) {
  const sendMessagePromise = vi.fn(async (msg: Record<string, unknown>) =>
    msg.type === "annotations/recall"
      ? { entities: { "sensor.gas_meter_reading": GAS } }
      : {}
  );
  return {
    hass: { states, connection: { sendMessagePromise } } as unknown as HassLike,
    sendMessagePromise,
  };
}

describe("an entity with no state yet", () => {
  it("is kept as last known, a meter with its unit and name", async () => {
    const { hass: h, sendMessagePromise } = hass();
    expect(await recall(h)).toBe(true);
    const seen = withRecalled(h);
    expect(seen.states["sensor.gas_meter_reading"].state).toBe("874330.0");
    expect(isCumulative(seen, "sensor.gas_meter_reading")).toBe(true);
    expect(entityUnit(seen, "sensor.gas_meter_reading")).toBe("ft³");
    expect(numericEntities(seen)).toContain("sensor.gas_meter_reading");
    expect(isRecalled(seen, "sensor.gas_meter_reading")).toBe(true);
    // Asked once per connection.
    await recall(h);
    expect(sendMessagePromise).toHaveBeenCalledTimes(1);
  });

  it("gives way to the live state when it comes back", async () => {
    const { hass: h } = hass();
    await recall(h);
    const live = {
      ...h,
      states: {
        "sensor.gas_meter_reading": {
          entity_id: "sensor.gas_meter_reading",
          state: "874332",
          attributes: { ...GAS.attributes },
        },
      },
    } as HassLike;
    const seen = withRecalled(live);
    expect(seen).toBe(live);
    expect(seen.states["sensor.gas_meter_reading"].attributes[RECALLED]).toBe(
      undefined
    );
  });

  it("asks for a chart's entity it doesn't know", async () => {
    const { hass: h, sendMessagePromise } = hass();
    await recall(h);
    await recall(h, ["sensor.other"]);
    expect(sendMessagePromise).toHaveBeenLastCalledWith({
      type: "annotations/recall",
      entity_ids: ["sensor.other"],
    });
  });
});
