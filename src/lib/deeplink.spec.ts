import { describe, expect, it } from "vitest";
import {
  deepLinkRange,
  deepLinkUrl,
  parseDeepLink,
  parseTime,
  parseViewHash,
  viewHash,
} from "./deeplink";

const NOW = Date.parse("2026-12-12T15:00:00Z");
const MIN = 60_000;

describe("deep links", () => {
  it("reads times as ISO, epoch, now or relative to now", () => {
    expect(parseTime("2026-12-12T14:30:00Z", NOW)).toBe(NOW - 30 * MIN);
    expect(parseTime("1797087600", NOW)).toBe(1797087600000);
    expect(parseTime("1797087600000", NOW)).toBe(1797087600000);
    expect(parseTime("now", NOW)).toBe(NOW);
    expect(parseTime("-30m", NOW)).toBe(NOW - 30 * MIN);
    expect(parseTime("-2h", NOW)).toBe(NOW - 120 * MIN);
    expect(parseTime("-1d", NOW)).toBe(NOW - 24 * 60 * MIN);
    expect(parseTime("tomorrowish", NOW)).toBeNull();
    expect(parseTime(null, NOW)).toBeNull();
  });

  it("parses entity, span, new and a label", () => {
    expect(
      parseDeepLink(
        "?entity=sensor.gas_meter&start=-1h&end=now&new=1&label=Shower",
        NOW
      )
    ).toEqual({
      annotation: null,
      entity: "sensor.gas_meter",
      entities: ["sensor.gas_meter"],
      start: NOW - 60 * MIN,
      end: NOW,
      create: true,
      label: "Shower",
      note: "",
    });
  });

  it("ticks every entity of a comma-separated entity=", () => {
    const link = parseDeepLink(
      "?entity=sensor.gas_meter_reading,%20sensor.grid_import,bad!&new=1",
      NOW
    )!;
    expect(link.entities).toEqual([
      "sensor.gas_meter_reading",
      "sensor.grid_import",
    ]);
    expect(link.entity).toBe("sensor.gas_meter_reading");
  });

  it("puts a reversed span right and treats an equal end as a moment", () => {
    const link = parseDeepLink("?start=now&end=-1h", NOW)!;
    expect([link.start, link.end]).toEqual([NOW - 60 * MIN, NOW]);
    expect(parseDeepLink("?start=now&end=now", NOW)!.end).toBeNull();
    expect(parseDeepLink("?end=-5m", NOW)).toMatchObject({
      start: NOW - 5 * MIN,
      end: null,
    });
  });

  it("ignores a bad entity id and an empty query", () => {
    expect(parseDeepLink("?entity=<script>", NOW)).toBeNull();
    expect(parseDeepLink("", NOW)).toBeNull();
    expect(parseDeepLink("?foo=bar", NOW)).toBeNull();
  });

  it("opens on the span with room either side, or an hour round a moment", () => {
    expect(deepLinkRange(parseDeepLink("?start=-1h&end=now", NOW)!)).toEqual({
      from: NOW - 90 * MIN,
      to: NOW + 30 * MIN,
    });
    expect(deepLinkRange(parseDeepLink("?start=now", NOW)!)).toEqual({
      from: NOW - 60 * MIN,
      to: NOW + 60 * MIN,
    });
    expect(deepLinkRange(parseDeepLink("?entity=sensor.x", NOW)!)).toBeNull();
  });

  it("writes a link it can read back", () => {
    const url = deepLinkUrl({
      entity: "sensor.gas_meter",
      start: NOW - 30 * MIN,
      end: NOW,
      create: true,
      label: "Shower & bath",
    });
    expect(url).toBe(
      "/annotations?entity=sensor.gas_meter&start=2026-12-12T14%3A30Z&end=2026-12-12T15%3A00Z&new=1&label=Shower+%26+bath"
    );
    expect(parseDeepLink(url.split("?")[1], NOW)).toMatchObject({
      start: NOW - 30 * MIN,
      end: NOW,
      label: "Shower & bath",
    });
  });

  it("keeps the period and focus in the hash", () => {
    const hash = viewHash({
      range: { from: 1000, to: 5000 },
      focus: "sensor.gas_meter",
    });
    expect(hash).toBe("#from=1000&to=5000&focus=sensor.gas_meter");
    expect(parseViewHash(hash)).toEqual({
      range: { from: 1000, to: 5000 },
      focus: "sensor.gas_meter",
    });
    expect(parseViewHash("#from=5&to=1")).toEqual({ range: null, focus: null });
    expect(viewHash({ range: null, focus: null })).toBe("");
  });

  it("keeps Today as today, not as hours ending now", () => {
    const hash = viewHash({
      range: { from: 1000, to: 5000 },
      focus: null,
      last: 4000,
      day: "today",
    });
    expect(hash).toBe("#day=today");
    expect(parseViewHash(hash)).toEqual({
      range: null,
      focus: null,
      day: "today",
    });
  });
});
