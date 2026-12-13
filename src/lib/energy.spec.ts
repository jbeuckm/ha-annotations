import { describe, expect, it } from "vitest";
import { energyReadout, formatEnergy, isPowerUnit } from "./format";
import { keepSelection } from "../components/annotation-editor";
import { meterText } from "../components/annotations-list";
import type { Annotation, HassLike } from "./types";

const H = 3_600_000;

describe("power annotations as energy", () => {
  it("shows a power sensor's amount in kWh", () => {
    // The sauna: 6.8 kW for 90 min, stored in W·h.
    expect(formatEnergy(10_200, "W")).toBe("10.2 kWh");
    expect(formatEnergy(350, "W")).toBe("0.35 kWh");
    expect(formatEnergy(6.75, "kW")).toBe("6.75 kWh");
    expect(isPowerUnit("W") && isPowerUnit("kW") && !isPowerUnit("kWh")).toBe(
      true
    );
  });

  it("gives the energy, average and peak in a readout", () => {
    expect(energyReadout(10_200, 0, 1.5 * H, "W", 6800)).toBe(
      "10.2 kWh · avg 6.8 kW · peak 6.8 kW"
    );
    // The heater: 1.5 kW for 4.5 h is not "115 W".
    expect(energyReadout(6750, 0, 4.5 * H, "W")).toBe("6.75 kWh · avg 1.5 kW");
  });

  it("lists a power meter by its energy", () => {
    const hass = {
      states: {
        "sensor.power": {
          entity_id: "sensor.power",
          state: "800",
          attributes: { unit_of_measurement: "W", friendly_name: "Power" },
        },
      },
    } as unknown as HassLike;
    const a = {
      id: "1",
      label: "Sauna",
      start: 0,
      end: 1.5 * H,
      entity_ids: ["sensor.power"],
      amount: 10_200,
      parts: { "sensor.power": { amount: 10_200, start: null, end: null } },
    } as unknown as Annotation;
    expect(meterText(hass, a, "sensor.power")).toBe("Power 10.2 kWh");
  });
});

describe("snap on a long selection", () => {
  it("keeps a long selection no single change covers", () => {
    const blip = {
      start_ms: 0,
      end_ms: 8 * 60_000,
      kind: "on_off",
      cover: 0.03,
    };
    expect(keepSelection(blip, 4.5 * H)).toBe(true);
    const heater = { ...blip, cover: 0.95 };
    expect(keepSelection(heater, 4.5 * H)).toBe(false);
    // A short selection snaps as before.
    expect(keepSelection(blip, 30 * 60_000)).toBe(false);
  });
});
