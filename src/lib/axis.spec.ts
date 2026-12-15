import { describe, expect, it } from "vitest";
import {
  clockSpan,
  duration,
  formatReading,
  midnights,
  niceTicks,
  timeOpts,
  timeTicks,
  valueAxis,
  zoned,
  zonedTime,
  type TimeAxis,
} from "./axis";
import type { HassLike, HistoryPoint } from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const UTC = { language: "en-GB", timeZone: "UTC", hour12: false };
const CHICAGO = { language: "en-US", timeZone: "America/Chicago" };
/** Wed 9 Dec 2026, 00:00 UTC. */
const DEC9 = Date.UTC(2026, 11, 9);

const labels = (axis: TimeAxis) =>
  axis.ticks.filter((t) => t.label).map((t) => t.label);

/** Labels as [left, right] px, as the chart draws them (10 px text). */
function spans(axis: TimeAxis): Array<[number, number]> {
  return axis.ticks
    .filter((t) => t.label)
    .map((t) => {
      const w = t.label.length * 5.6;
      const l =
        t.anchor === "start" ? t.x : t.anchor === "end" ? t.x - w : t.x - w / 2;
      return [l, l + w];
    });
}

function expectApart(axis: TimeAxis, width: number) {
  const s = spans(axis).sort((a, b) => a[0] - b[0]);
  for (const [l, r] of s) {
    expect(l).toBeGreaterThanOrEqual(0);
    expect(r).toBeLessThanOrEqual(width);
  }
  s.slice(1).forEach(([l], i) => expect(l).toBeGreaterThan(s[i][1]));
}

describe("timeTicks", () => {
  it("marks every hour over 6 hours", () => {
    const axis = timeTicks(
      { from: DEC9 + 6 * HOUR, to: DEC9 + 12 * HOUR },
      860,
      UTC
    );
    expect(axis.step).toBe(HOUR);
    expect(labels(axis)).toEqual([
      "06:00",
      "07:00",
      "08:00",
      "09:00",
      "10:00",
      "11:00",
      "12:00",
    ]);
  });

  it("marks every 2 hours over a day on a desktop, the date at midnight", () => {
    const range = { from: DEC9 + 10 * HOUR, to: DEC9 + 34 * HOUR };
    const axis = timeTicks(range, 860, UTC);
    expect(axis.step).toBe(2 * HOUR);
    expect(labels(axis)).toContain("10 Dec");
    expect(axis.ticks.find((t) => t.label === "10 Dec")!.day).toBe(true);
    expect(axis.days).toEqual([DEC9 + DAY]);
    expectApart(axis, 860);
  });

  it("marks every few hours over a day on a phone", () => {
    const range = { from: DEC9 + 10 * HOUR, to: DEC9 + 34 * HOUR };
    const axis = timeTicks(range, 314, UTC);
    expect([3 * HOUR, 6 * HOUR]).toContain(axis.step);
    expectApart(axis, 314);
  });

  it("marks days with their dates over 7 and 30 days", () => {
    const week = { from: DEC9 - 7 * DAY + 10 * HOUR, to: DEC9 + 10 * HOUR };
    const desktop = timeTicks(week, 860, UTC);
    expect(desktop.step).toBe(DAY);
    expect(labels(desktop)).toContain("Wed 9 Dec");
    expect(desktop.days).toHaveLength(7);
    expectApart(desktop, 860);
    // 12 px text on a phone: every other day, still with its date.
    const phone = timeTicks(week, 314, UTC);
    expect(labels(phone).filter((l) => /Dec/.test(l)).length).toBeGreaterThan(
      1
    );
    expectApart(phone, 314);
    const month = timeTicks({ from: DEC9 - 30 * DAY, to: DEC9 }, 314, UTC);
    expect(month.step).toBeGreaterThanOrEqual(2 * DAY);
    expectApart(month, 314);
  });

  it("writes times in 12 h when HA is set to", () => {
    const axis = timeTicks(
      { from: DEC9 + 6 * HOUR, to: DEC9 + 12 * HOUR },
      860,
      { ...UTC, language: "en-US", hour12: true }
    );
    expect(labels(axis)[0]).toBe("6:00 AM");
  });

  it("follows HA's time zone, not the browser's", () => {
    // 06:00 UTC is midnight in Chicago in December.
    const axis = timeTicks({ from: DEC9, to: DEC9 + 12 * HOUR }, 860, CHICAGO);
    expect(axis.days).toEqual([DEC9 + 6 * HOUR]);
    expect(labels(axis)).toContain("Dec 9");
  });

  it("marks now, and keeps other times clear of it", () => {
    const range = { from: DEC9, to: DEC9 + 6 * HOUR };
    const axis = timeTicks(range, 600, UTC, range.to);
    expect(axis.now).toMatchObject({ x: 600, anchor: "end", label: "now" });
    // 06:00 would sit on top of "now".
    expect(labels(axis)).not.toContain("06:00");
    expect(timeTicks(range, 600, UTC, range.to + HOUR).now).toBeNull();
  });

  describe("across DST changes", () => {
    it("skips the hour that doesn't exist in spring", () => {
      // 8 Mar 2026, Chicago: 02:00 CST jumps to 03:00 CDT (08:00 UTC).
      const from = Date.UTC(2026, 2, 8, 6); // 00:00 CST
      const axis = timeTicks({ from, to: from + 6 * HOUR }, 860, CHICAGO);
      const hours = axis.ticks.map((t) => zoned(t.ms, CHICAGO.timeZone).h);
      expect(hours).toEqual([0, 1, 3, 4, 5, 6, 7]);
      expect(new Set(axis.ticks.map((t) => t.ms)).size).toBe(hours.length);
    });

    it("marks the repeated hour once in autumn", () => {
      // 1 Nov 2026, Chicago: 02:00 CDT falls back to 01:00 CST.
      const from = Date.UTC(2026, 10, 1, 5); // 00:00 CDT
      const axis = timeTicks({ from, to: from + 6 * HOUR }, 860, CHICAGO);
      const hours = axis.ticks.map((t) => zoned(t.ms, CHICAGO.timeZone).h);
      expect(hours).toEqual([0, 1, 2, 3, 4, 5]);
    });

    it("finds midnight on days 23 and 25 hours long", () => {
      const march = midnights(
        { from: Date.UTC(2026, 2, 7), to: Date.UTC(2026, 2, 10) },
        CHICAGO.timeZone
      );
      expect(march.map((ms) => zoned(ms, CHICAGO.timeZone).h)).toEqual([
        0, 0, 0,
      ]);
      expect(march[1] - march[0]).toBe(DAY);
      expect(march[2] - march[1]).toBe(23 * HOUR);
      const nov = midnights(
        { from: Date.UTC(2026, 9, 31), to: Date.UTC(2026, 10, 3) },
        CHICAGO.timeZone
      );
      expect(nov[2] - nov[1]).toBe(25 * HOUR);
    });

    it("lines up a week of day ticks across the change", () => {
      const to = Date.UTC(2026, 2, 12, 12);
      const axis = timeTicks({ from: to - 7 * DAY, to }, 860, CHICAGO);
      expect(
        axis.ticks.every((t) => zoned(t.ms, CHICAGO.timeZone).h === 0)
      ).toBe(true);
    });
  });

  it("turns a wall-clock time into an instant", () => {
    expect(zonedTime(2026, 12, 9, 0, "America/Chicago")).toBe(DEC9 + 6 * HOUR);
    expect(zonedTime(2026, 12, 9, 0, "Asia/Kolkata")).toBe(DEC9 - 5.5 * HOUR);
  });
});

describe("niceTicks", () => {
  it("picks 3 to 5 round steps covering the values", () => {
    expect(niceTicks(0, 37).ticks).toEqual([0, 10, 20, 30, 40]);
    expect(niceTicks(12_403, 12_431).ticks).toEqual([
      12_400, 12_410, 12_420, 12_430, 12_440,
    ]);
    expect(niceTicks(19.6, 21.3).ticks).toEqual([19.5, 20, 20.5, 21, 21.5]);
    for (const [lo, hi] of [
      [0, 1],
      [0.1, 0.9],
      [-3, 7],
      [300, 5300],
      [0, 0.04],
    ]) {
      const { ticks } = niceTicks(lo, hi);
      expect(ticks.length).toBeGreaterThanOrEqual(3);
      expect(ticks.length).toBeLessThanOrEqual(5);
      expect(ticks[0]).toBeLessThanOrEqual(lo);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(hi);
    }
  });

  it("gives a flat line some room", () => {
    const { ticks } = niceTicks(21, 21);
    expect(ticks[0]).toBeLessThan(21);
    expect(ticks.at(-1)).toBeGreaterThan(21);
  });
});

describe("valueAxis", () => {
  const range = { from: 0, to: 10 * HOUR };
  const gas: HistoryPoint[] = [
    [-HOUR, 12_403],
    [2 * HOUR, 12_417],
    [8 * HOUR, 12_431],
  ];

  it("counts a meter up from the period's start", () => {
    const axis = valueAxis(gas, range, 30, 70, {
      cumulative: true,
      language: "en-US",
    })!;
    expect(axis.base).toBe(12_403);
    expect(axis.ticks.map((t) => t.label)).toEqual(["0", "+10", "+20", "+30"]);
    // The first reading sits on the bottom line, the last under the top.
    expect(axis.y(12_403)).toBe(100);
    expect(axis.y(12_431)).toBeGreaterThan(30);
  });

  it("labels other sensors with their values, grouped", () => {
    const power: HistoryPoint[] = [
      [0, 300],
      [HOUR, 5300],
    ];
    const axis = valueAxis(power, range, 0, 80, { language: "en-US" })!;
    expect(axis.ticks.map((t) => t.label)).toEqual([
      "0",
      "2,000",
      "4,000",
      "6,000",
    ]);
  });

  it("counts a meter that used nothing up from 0, not around it", () => {
    const flat: HistoryPoint[] = [
      [-HOUR, 512],
      [4 * HOUR, 512],
    ];
    const rise = valueAxis(flat, range, 0, 80, { cumulative: true })!;
    expect(Math.min(...rise.ticks.map((t) => t.value))).toBe(0);
    expect(Math.max(...rise.ticks.map((t) => t.value))).toBeGreaterThan(0);
    const bars: HistoryPoint[] = [
      [0, 0],
      [HOUR, 0],
      [2 * HOUR, 0],
    ];
    const used = valueAxis(bars, range, 0, 80, { usage: true })!;
    expect(Math.min(...used.ticks.map((t) => t.value))).toBe(0);
    expect(Math.max(...used.ticks.map((t) => t.value))).toBeGreaterThan(0);
  });

  it("has nothing to show without history", () => {
    expect(valueAxis([], range, 0, 80)).toBeNull();
  });
});

describe("formatReading", () => {
  it("groups thousands and keeps a small reading's digits", () => {
    expect(formatReading(12_431.27, "ft³", "en-US")).toBe("12,431.3 ft³");
    expect(formatReading(21.456, "°C", "en-US")).toBe("21.46 °C");
    expect(formatReading(0.0036, "USD/gal", "en-US")).toBe("0.0036 USD/gal");
    expect(formatReading(0.45678, "USD/kWh", "en-US")).toBe("0.46 USD/kWh");
    expect(formatReading(0, "W", "en-US")).toBe("0 W");
  });
});

describe("timeOpts", () => {
  const hass = (locale: Record<string, string>) =>
    ({
      locale: { language: "en-US", ...locale },
      config: { time_zone: "America/Chicago" },
    }) as unknown as HassLike;

  it("uses HA's 12/24 h and its server time zone", () => {
    expect(timeOpts(hass({ time_format: "24" }))).toEqual({
      language: "en-US",
      timeZone: "America/Chicago",
      hour12: false,
    });
    expect(timeOpts(hass({ time_format: "12" })).hour12).toBe(true);
    expect(timeOpts(hass({ time_format: "language" })).hour12).toBeUndefined();
  });

  it("uses the browser's zone when the profile says local", () => {
    expect(timeOpts(hass({ time_zone: "local" })).timeZone).toBeUndefined();
  });
});

describe("clockSpan and duration", () => {
  it("writes a span and how long it took", () => {
    const start = DEC9 + 10 * HOUR + 6 * 60_000;
    expect(clockSpan(start, start + 12 * 60_000, UTC)).toBe("10:06–10:18");
    expect(clockSpan(start, null, UTC)).toBe("10:06");
    expect(duration(12 * 60_000)).toBe("12 min");
    expect(duration(125 * 60_000)).toBe("2 h 5 min");
    expect(duration(DAY + 4 * HOUR)).toBe("1 d 4 h");
  });
});
