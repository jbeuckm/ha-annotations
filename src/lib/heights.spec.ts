import { describe, expect, it } from "vitest";
import {
  DEFAULT_PLOT,
  HEIGHTS_KEY,
  focusPlot,
  loadHeights,
  parseHeight,
  saveHeight,
  sizeName,
} from "./heights";
import { valueAxis } from "./axis";

function memory() {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe("chart heights", () => {
  it("reads S–XL and px, as a card's chart_height", () => {
    expect(parseHeight("S")).toBe(DEFAULT_PLOT);
    expect(parseHeight("xl")).toBe(400);
    expect(parseHeight(" m ")).toBe(140);
    expect(parseHeight("220px")).toBe(220);
    expect(parseHeight(300)).toBe(300);
    // Kept within sane bounds.
    expect(parseHeight(5)).toBe(56);
    expect(parseHeight(99999)).toBe(1200);
    expect(parseHeight("huge")).toBeNull();
    expect(parseHeight(undefined)).toBeNull();
    expect(sizeName(240)).toBe("L");
    expect(sizeName(241)).toBeNull();
  });

  it("remembers each entity's height, and forgets one", () => {
    const store = memory();
    saveHeight("sensor.gas", 240, store);
    saveHeight("sensor.water", 999, store);
    expect(loadHeights(store)).toEqual({
      "sensor.gas": 240,
      "sensor.water": 999,
    });
    saveHeight("sensor.gas", null, store);
    expect(loadHeights(store)).toEqual({ "sensor.water": 999 });
  });

  it("ignores what isn't a height map", () => {
    const store = memory();
    store.setItem(HEIGHTS_KEY, "[1,2]");
    expect(loadHeights(store)).toEqual({});
    store.setItem(HEIGHTS_KEY, '{"sensor.x": "tall", "sensor.y": "L"}');
    expect(loadHeights(store)).toEqual({ "sensor.y": 240 });
    store.setItem(HEIGHTS_KEY, "{not json");
    expect(loadHeights(store)).toEqual({});
  });

  it("makes a focused chart about 60% of the screen", () => {
    expect(focusPlot(1000)).toBe(554);
    expect(focusPlot(300)).toBe(200);
  });

  it("gives a taller chart more value ticks", () => {
    const points: Array<[number, number]> = [
      [0, 0],
      [1, 1000],
    ];
    const range = { from: 0, to: 2 };
    const short = valueAxis(points, range, 0, 68)!.ticks.length;
    const tall = valueAxis(points, range, 0, 392)!.ticks.length;
    expect(short).toBeLessThanOrEqual(5);
    expect(tall).toBeGreaterThan(short + 3);
  });
});
