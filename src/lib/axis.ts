import { HOUR, shownPoints, xOf, type Range } from "./timeline";
import type { HassLike, HistoryPoint } from "./types";

/** Space on a chart's left for its value labels, in px. The time axis at the
 * top and the General lane leave the same space, so times line up. */
export const GUTTER = 44;

/** Room right of a chart's plot, so "now" (and a moment made now) is drawn
 * whole with its text, not cut at the edge. */
export const RIGHT = 28;

/** How times are written: HA's language, time zone and 12/24 h setting. */
export interface TimeOpts {
  language?: string;
  /** An IANA zone; undefined is the browser's. */
  timeZone?: string;
  /** undefined: what the language uses. */
  hour12?: boolean;
}

/** HA's own settings: its 12/24 h choice, and the server's time zone unless
 * the user chose their browser's ("local") in their profile. */
export function timeOpts(hass?: HassLike): TimeOpts {
  const locale = hass?.locale;
  const format = locale?.time_format;
  const hour12 =
    format === "12"
      ? true
      : format === "24"
        ? false
        : format === "system"
          ? new Intl.DateTimeFormat(undefined, {
              hour: "numeric",
            }).resolvedOptions().hour12
          : undefined;
  const timeZone =
    locale?.time_zone === "local" ? undefined : hass?.config?.time_zone;
  return { language: locale?.language, timeZone, hour12 };
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(
  opts: TimeOpts,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  const key = JSON.stringify([opts, options]);
  let f = formatters.get(key);
  if (!f) {
    // 24 h clocks as "06:00"; 12 h as "6:00 AM".
    const clock: Intl.DateTimeFormatOptions = !options.hour
      ? {}
      : options.hourCycle
        ? {}
        : uses12h(opts)
          ? { hour12: true }
          : { hourCycle: "h23", hour: "2-digit" };
    f = new Intl.DateTimeFormat(opts.language, {
      ...options,
      ...clock,
      timeZone: opts.timeZone,
    });
    formatters.set(key, f);
  }
  return f;
}

function uses12h(opts: TimeOpts): boolean {
  if (opts.hour12 !== undefined) return opts.hour12;
  return !!new Intl.DateTimeFormat(opts.language, {
    hour: "numeric",
  }).resolvedOptions().hour12;
}

/** The wall clock in a zone: year, month (1–12), day, hour, minute. */
export function zoned(
  ms: number,
  timeZone?: string
): { y: number; mo: number; d: number; h: number; mi: number } {
  const parts = formatter(
    { language: "en-US", timeZone },
    {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    }
  ).formatToParts(ms);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    y: get("year"),
    mo: get("month"),
    d: get("day"),
    h: get("hour") % 24,
    mi: get("minute"),
  };
}

function offset(ms: number, timeZone?: string): number {
  const z = zoned(ms, timeZone);
  return (
    Date.UTC(z.y, z.mo - 1, z.d, z.h, z.mi) - Math.floor(ms / 60_000) * 60_000
  );
}

/** The instant a wall-clock time happens in a zone. A time skipped by a
 * DST change comes out an hour off; callers check with zoned(). */
export function zonedTime(
  y: number,
  mo: number,
  d: number,
  h: number,
  timeZone?: string
): number {
  const guess = Date.UTC(y, mo - 1, d, h);
  const first = offset(guess, timeZone);
  const t = guess - first;
  const second = offset(t, timeZone);
  return second === first ? t : guess - second;
}

/** Local midnights from `from` to `to`, in a zone. */
export function midnights(range: Range, timeZone?: string): number[] {
  const out: number[] = [];
  const start = zoned(range.from, timeZone);
  // Walk calendar days in UTC (no DST there), finding each one's midnight.
  for (let day = Date.UTC(start.y, start.mo - 1, start.d); ; day += 24 * HOUR) {
    const date = new Date(day);
    const t = zonedTime(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
      0,
      timeZone
    );
    if (t > range.to) break;
    if (t >= range.from) out.push(t);
    if (out.length > 400) break;
  }
  return out;
}

export interface TimeTick {
  ms: number;
  /** Midnight: a new day starts here. */
  day: boolean;
  /** Its text, or "" where it was left out to keep labels apart. */
  label: string;
  x: number;
  anchor: "start" | "middle" | "end";
}

export interface TimeAxis {
  ticks: TimeTick[];
  /** Local midnights in view, for faint day lines. */
  days: number[];
  /** "now", when it is in view. */
  now: { x: number; label: string; anchor: "start" | "middle" | "end" } | null;
  /** The step chosen, in ms. */
  step: number;
}

/** About this many px per character of a 12 px axis label. */
export const AXIS_CHAR = 6.7;
const AXIS_GAP = 10;

const HOUR_STEPS = [1, 2, 3, 6, 12];
const DAY_STEPS = [1, 2, 7, 14];

const hourFormat: Intl.DateTimeFormatOptions = {
  hour: "numeric",
  minute: "2-digit",
};
const dayFormats: Intl.DateTimeFormatOptions[] = [
  { weekday: "short", month: "short", day: "numeric" },
  { month: "short", day: "numeric" },
];

const textWidth = (text: string) => text.length * AXIS_CHAR;

/** Ticks along a chart `width` px wide, sized to the period: every 1, 2, 3,
 * 6 or 12 hours up to two days ("06:00", with the date at midnight), else
 * every 1, 2, 7 or 14 days ("Wed, Dec 9" or "Dec 9"). Spaced so labels
 * don't touch; any that still would are left out, keeping dates first. */
export function timeTicks(
  range: Range,
  width: number,
  opts: TimeOpts = {},
  now?: number,
  /** Room past the right edge "now" may be written into. */
  right = 0
): TimeAxis {
  const span = Math.max(1, range.to - range.from);
  const days = span <= 62 * 24 * HOUR ? midnights(range, opts.timeZone) : [];
  const px = (ms: number) => (ms / span) * width;
  const hourly = span <= 50 * HOUR;
  const sampleHour = formatter(opts, hourFormat).format(
    zonedTime(2026, 12, 9, 22, opts.timeZone)
  );
  const dateFormat = formatter(opts, dayFormats[1]);
  const sampleDate = dateFormat.format(Date.UTC(2026, 11, 29, 12));

  let step: number;
  let ticks: number[];
  let dayLabel = dateFormat;
  if (hourly) {
    const need = Math.max(textWidth(sampleHour), textWidth(sampleDate));
    const hours = HOUR_STEPS.find((h) => px(h * HOUR) >= need + AXIS_GAP) ?? 24;
    step = hours * HOUR;
    ticks = hourTicks(range, hours, opts.timeZone);
  } else {
    const n =
      DAY_STEPS.find(
        (d) => px(d * 24 * HOUR) >= textWidth(sampleDate) + AXIS_GAP
      ) ?? Math.ceil(span / (24 * HOUR) / Math.max(1, width / 80));
    step = n * 24 * HOUR;
    ticks = days.filter((ms) => dayNumber(ms, opts.timeZone) % n === 0);
    // The longer "Wed, Dec 9" when there is room for it.
    const long = formatter(opts, dayFormats[0]);
    const sample = long.format(Date.UTC(2026, 11, 30, 12));
    if (px(step) >= textWidth(sample) + AXIS_GAP) dayLabel = long;
  }

  const items: TimeTick[] = ticks.map((ms) => {
    const day = days.includes(ms);
    const label =
      day || !hourly
        ? dayLabel.format(ms)
        : formatter(opts, hourFormat).format(ms);
    return { ms, day, label, x: xOf(ms, range, width), anchor: "middle" };
  });

  let nowMark: TimeAxis["now"] = null;
  const placed: Array<[number, number]> = [];
  const fits = (l: number, r: number, room = 0) =>
    l >= 0 &&
    r <= width + room &&
    placed.every(([a, b]) => r + AXIS_GAP / 2 <= a || l >= b + AXIS_GAP / 2);
  // A live period ends when it was loaded: "now" a few minutes on is still
  // its end.
  const late = Math.max(10 * 60_000, span * 0.02);
  if (now !== undefined && now >= range.from && now <= range.to + late) {
    const x = xOf(Math.min(now, range.to), range, width);
    const w = textWidth("now");
    const anchor =
      x + w / 2 > width + right ? "end" : x - w / 2 < 0 ? "start" : "middle";
    const l = anchor === "end" ? x - w : anchor === "start" ? x : x - w / 2;
    placed.push([l, l + w]);
    nowMark = { x, label: "now", anchor };
  }
  // Dates first, then the rest left to right.
  const order = [...items.keys()].sort(
    (a, b) => Number(items[b].day) - Number(items[a].day) || a - b
  );
  for (const i of order) {
    const t = items[i];
    const w = textWidth(t.label);
    let l = t.x - w / 2;
    // At the edges, written inward from the tick instead of centred on it.
    if (l < 0 && t.x >= 0 && t.x < w / 2 + 2) {
      l = t.x;
      t.anchor = "start";
    } else if (l + w > width && t.x <= width && t.x > width - w / 2 - 2) {
      l = t.x - w;
      t.anchor = "end";
    }
    if (fits(l, l + w)) placed.push([l, l + w]);
    else t.label = "";
  }
  return { ticks: items, days, now: nowMark, step };
}

/** Days since 1970-01-01 of a local date; weeks are counted from Monday. */
function dayNumber(ms: number, timeZone?: string): number {
  const z = zoned(ms, timeZone);
  return Math.round(Date.UTC(z.y, z.mo - 1, z.d) / (24 * HOUR)) + 3;
}

/** Each local hour divisible by `every` in range. Hours a DST change skips
 * are left out, and the repeated hour is marked once. */
function hourTicks(range: Range, every: number, timeZone?: string): number[] {
  const out: number[] = [];
  const start = zoned(range.from, timeZone);
  for (
    let day = Date.UTC(start.y, start.mo - 1, start.d);
    day <= range.to + 24 * HOUR;
    day += 24 * HOUR
  ) {
    const date = new Date(day);
    const [y, mo, d] = [
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
    ];
    for (let h = 0; h < 24; h += every) {
      const t = zonedTime(y, mo, d, h, timeZone);
      if (t < range.from || t > range.to) continue;
      const z = zoned(t, timeZone);
      if (z.h !== h || z.d !== d) continue;
      if (!out.includes(t)) out.push(t);
    }
  }
  return out.sort((a, b) => a - b);
}

/** Round steps for a value axis: 3–5 ticks covering lo..hi, each a multiple
 * of 1, 2, 2.5 or 5 × 10ⁿ. */
export function niceTicks(
  lo: number,
  hi: number,
  most = 5
): { ticks: number[]; step: number; decimals: number } {
  if (!(hi > lo)) {
    const pad = Math.abs(lo) * 0.05 || 1;
    lo -= pad;
    hi += pad;
  }
  const raw = (hi - lo) / Math.max(1, most - 1);
  let mag = 10 ** Math.floor(Math.log10(raw));
  for (let guard = 0; guard < 20; guard++) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = m * mag;
      if (step < raw * 0.999) continue;
      const first = Math.floor(lo / step + 1e-9);
      const last = Math.ceil(hi / step - 1e-9);
      if (last - first + 1 > most) continue;
      const decimals = decimalsOf(step);
      const ticks: number[] = [];
      for (let i = first; i <= last; i++)
        ticks.push(Number((i * step).toFixed(decimals)) || 0);
      return { ticks, step, decimals };
    }
    mag *= 10;
  }
  return { ticks: [lo, hi], step: hi - lo, decimals: 2 };
}

function decimalsOf(step: number): number {
  let d = 0;
  while (d < 8 && Math.abs(Math.round(step * 10 ** d) - step * 10 ** d) > 1e-6)
    d++;
  return d;
}

export interface ValueAxis {
  /** Value → y, for readings as they are (not offset). */
  y: (value: number) => number;
  ticks: Array<{ value: number; y: number; label: string }>;
  /** For a cumulative meter: its reading at the period's start, which the
   * axis counts from. 0 otherwise. */
  base: number;
}

/** The value axis for the readings in view, in a plot from `top` down
 * `height` px. A cumulative meter is labeled with how much it has gone up
 * since the period's start ("+20"): its readings (12,431) are big numbers
 * that differ only in the last digits, while the rise is what you read off
 * a meter's chart. Others are labeled with their values. */
export function valueAxis(
  points: HistoryPoint[],
  range: Range,
  top: number,
  height: number,
  opts: {
    cumulative?: boolean;
    /** A meter's use per bar: never below 0. */
    usage?: boolean;
    language?: string;
  } = {}
): ValueAxis | null {
  const shown = shownPoints(points, range);
  if (!shown.length) return null;
  const base = opts.cumulative ? shown[0][1] : 0;
  const values = shown.map(([, v]) => v - base);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  // 3–5 ticks on a short chart; a taller one gets one every ~30 px.
  const most = Math.max(
    3,
    Math.min(
      height > 100 ? Math.min(12, Math.floor(height / 30) + 1) : 5,
      Math.floor(height / 18) + 1
    )
  );
  // A meter's rise or use that is nothing all along counts up from 0, not
  // around it: a flat 0 would otherwise get a −1…1 axis.
  const fromZero = opts.cumulative || opts.usage;
  const { ticks, decimals } = niceTicks(
    fromZero ? Math.min(0, lo) : lo,
    fromZero && lo >= 0 && hi <= 0 ? 1 : hi,
    most
  );
  const d0 = ticks[0];
  const d1 = ticks[ticks.length - 1];
  const y = (value: number) =>
    Math.round((top + (1 - (value - base - d0) / (d1 - d0)) * height) * 10) /
    10;
  const number = new Intl.NumberFormat(opts.language, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return {
    y,
    base,
    ticks: ticks.map((value) => ({
      value,
      y: y(value + base),
      label:
        opts.cumulative && value > 0
          ? `+${number.format(value)}`
          : number.format(value),
    })),
  };
}

/** "07:22" (or "7:22 AM"), in HA's zone and 12/24 h. */
export function clockTime(ms: number, opts: TimeOpts = {}): string {
  return formatter(opts, hourFormat).format(ms);
}

/** "Wed, Dec 9, 07:22" for a readout. */
export function dayTime(ms: number, opts: TimeOpts = {}): string {
  return formatter(opts, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...hourFormat,
  }).format(ms);
}

/** "Dec 10, 00:38": a date and time without the weekday. */
export function dayTimeShort(ms: number, opts: TimeOpts = {}): string {
  return formatter(opts, {
    month: "short",
    day: "numeric",
    ...hourFormat,
  }).format(ms);
}

/** "07:22–07:35", with the day on the end time if it is another day. */
export function clockSpan(
  start: number,
  end: number | null,
  opts: TimeOpts = {}
): string {
  if (end === null || end <= start) return clockTime(start, opts);
  const a = zoned(start, opts.timeZone);
  const b = zoned(end, opts.timeZone);
  const sameDay = a.y === b.y && a.mo === b.mo && a.d === b.d;
  if (!sameDay) return `${clockTime(start, opts)}–${dayTime(end, opts)}`;
  // "7:56–8:05 PM": on a 12-hour clock, AM or PM once when both share it.
  const f = formatter(opts, hourFormat);
  const period = (ms: number) =>
    f.formatToParts(ms).find((p) => p.type === "dayPeriod")?.value;
  const from =
    period(start) && period(start) === period(end)
      ? f
          .formatToParts(start)
          .filter(
            (p) =>
              p.type === "hour" || p.type === "minute" || p.type === "literal"
          )
          .map((p) => p.value)
          .join("")
          .trim()
      : clockTime(start, opts);
  return `${from}–${clockTime(end, opts)}`;
}

/** "13 min", "2 h 5 min", "3 d 4 h". */
export function duration(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest ? `${hours} h ${rest} min` : `${hours} h`;
  }
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest ? `${days} d ${rest} h` : `${days} d`;
}

/** "12,431 ft³": a reading with grouping and up to two decimals; one
 * below 1 to two significant digits ("0.0036 USD/gal"), not rounded to 0. */
export function formatReading(
  value: number,
  unit: string,
  language?: string
): string {
  const abs = Math.abs(value);
  const text = new Intl.NumberFormat(
    language,
    abs > 0 && abs < 1
      ? { maximumSignificantDigits: 2 }
      : { maximumFractionDigits: abs >= 100 ? 1 : 2 }
  ).format(value);
  return unit ? `${text} ${unit}` : text;
}

/** "Tue" in HA's language and zone. */
export function weekday(ms: number, opts: TimeOpts = {}): string {
  return formatter(opts, { weekday: "short" }).format(ms);
}

/** Over a period of more than a day a time alone is ambiguous, so it gets
 * its day: "Tue 7:56–8:05 PM"; within a day, "7:56–8:05 PM". */
export function whenText(
  start: number,
  end: number | null,
  opts: TimeOpts,
  withDay: boolean
): string {
  const span = clockSpan(start, end, opts);
  return withDay ? `${weekday(start, opts)} ${span}` : span;
}

/** Whether a period is long enough that times need their day. */
export function multiDay(range: { from: number; to: number }): boolean {
  return range.to - range.from > 26 * HOUR;
}

/** "Wed, Dec 9" (with the year if it isn't this year), in HA's language
 * and zone. */
export function dateText(ms: number, opts: TimeOpts = {}): string {
  const thisYear =
    zoned(ms, opts.timeZone).y === zoned(Date.now(), opts.timeZone).y;
  return formatter(opts, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(thisYear ? {} : { year: "numeric" }),
  }).format(ms);
}

/** The midnight that starts the day `days` after the day of `ms`, in a
 * zone (a day across a change of clocks is 23 or 25 hours). */
export function dayStart(ms: number, timeZone?: string, days = 0): number {
  const z = zoned(ms, timeZone);
  const d = new Date(Date.UTC(z.y, z.mo - 1, z.d + days));
  return zonedTime(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    0,
    timeZone
  );
}

/** Today so far, or all of yesterday, in a zone. */
export function dayRange(
  which: "today" | "yesterday",
  now: number,
  timeZone?: string
): Range {
  const midnight = dayStart(now, timeZone);
  return which === "today"
    ? { from: midnight, to: now }
    : { from: dayStart(now, timeZone, -1), to: midnight };
}

/** Whether a range is today so far (ending now) or all of yesterday. */
export function whichDay(
  range: Range,
  now: number,
  timeZone?: string
): "today" | "yesterday" | null {
  const near = (a: number, b: number) => Math.abs(a - b) < 90_000;
  const today = dayRange("today", now, timeZone);
  if (near(range.from, today.from) && near(range.to, now)) return "today";
  const yesterday = dayRange("yesterday", now, timeZone);
  if (near(range.from, yesterday.from) && near(range.to, yesterday.to))
    return "yesterday";
  return null;
}
