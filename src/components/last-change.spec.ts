import { afterEach, describe, expect, it } from "vitest";
import { changeFromHistory, lastChange } from "./quick-annotate";
import "./quick-annotate";
import type { QuickAnnotate } from "./quick-annotate";
import { fakeHass } from "./test-hass";
import type { HassLike, HistoryPoint } from "../lib/types";

const M = 60_000;
const NOW = Date.UTC(2026, 11, 12, 20, 0);

afterEach(() => document.body.replaceChildren());

/** A lifetime meter at about 53,513 kWh, a reading every 4 min, still
 * ticking, with nothing the change finder calls a change. */
function lifetime(): HistoryPoint[] {
  const out: HistoryPoint[] = [];
  let v = 53_513.3;
  for (let t = NOW - 6 * 60 * M; t <= NOW - 2 * M; t += 4 * M) {
    out.push([t, Math.round(v * 10) / 10]);
    v += 0.06;
  }
  return out;
}

function hassWith(history: HistoryPoint[]) {
  const { hass } = fakeHass({
    "annotations/changes": () => ({ changes: [] }),
    "history/history_during_period": () => ({
      "sensor.lifetime": history.map(([t, v]) => ({
        s: String(v),
        lu: t / 1000,
      })),
    }),
  });
  (hass.states as Record<string, unknown>)["sensor.lifetime"] = {
    entity_id: "sensor.lifetime",
    state: "53518.6",
    last_changed: new Date(NOW - 20 * 60 * M).toISOString(),
    attributes: {
      friendly_name: "Lifetime energy",
      state_class: "total_increasing",
      unit_of_measurement: "kWh",
    },
  };
  return hass as HassLike;
}

describe("its last change", () => {
  it("is a meter's last run of increases, not its raw reading", async () => {
    const found = await lastChange(
      hassWith(lifetime()),
      "sensor.lifetime",
      NOW
    );
    expect(found).not.toBeNull();
    expect(found!.text).not.toContain("53513");
    expect(found!.text).not.toContain("since");
    expect(found!.text).toMatch(/kWh · /);
    expect(found!.amount).toBeGreaterThan(0.5);
    expect(found!.end).toBeGreaterThan(NOW - 10 * M);
    expect(found!.end! - found!.start).toBeLessThanOrEqual(64 * M);
  });

  it("is a level's last step, with its sign", () => {
    const points: HistoryPoint[] = [
      [0, 20],
      [10 * M, 20],
      [20 * M, 22.5],
      [30 * M, 22.5],
    ];
    expect(changeFromHistory(points, false)).toEqual({
      start: 20 * M,
      end: null,
      amount: 2.5,
    });
  });

  it("is nothing, not a raw reading, when a number never moved", async () => {
    const flat: HistoryPoint[] = [
      [NOW - 60 * M, 5],
      [NOW - 30 * M, 5],
    ];
    expect(await lastChange(hassWith(flat), "sensor.lifetime", NOW)).toBeNull();
  });

  it("is found further back when the meter has been idle for hours", async () => {
    // An EV charged 00:00–03:00 and looked at 14 hours later: nothing in
    // the last 6 hours, the charge before that.
    const charge = {
      start_ms: NOW - 17 * 60 * M,
      end_ms: NOW - 14 * 60 * M,
      amount: 21.6,
      change: null,
      suggestions: [],
    };
    const windows: number[] = [];
    const { hass } = fakeHass({
      "annotations/changes": (msg) => {
        const from = msg.start_ms as number;
        windows.push(from);
        return {
          changes: from <= charge.start_ms ? [charge] : [],
        };
      },
      "history/history_during_period": () => ({}),
      "annotations/price": () => ({ items: [] }),
    });
    (hass.states as Record<string, unknown>)["sensor.ev"] = {
      entity_id: "sensor.ev",
      state: "3248.4",
      attributes: {
        state_class: "total_increasing",
        unit_of_measurement: "kWh",
      },
    };
    const found = await lastChange(hass as HassLike, "sensor.ev", NOW);
    expect(found).not.toBeNull();
    expect(found!.start).toBe(charge.start_ms);
    expect(found!.amount).toBe(21.6);
    expect(windows[0]).toBe(NOW - 6 * 60 * M);
  });

  it("saves now to the minute", () => {
    const el = document.createElement(
      "annotations-quick-annotate"
    ) as QuickAnnotate;
    const span = el.span(Date.UTC(2026, 11, 12, 0, 0, 34));
    expect(span.start).toBe(Date.UTC(2026, 11, 12, 0, 0, 0));
  });
});
