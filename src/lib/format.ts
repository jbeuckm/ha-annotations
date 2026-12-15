import { dayTimeShort, type TimeOpts } from "./axis";
import type { Cost, HassLike, NoCost, Suggestion } from "./types";

export function entityName(hass: HassLike, entityId: string): string {
  const name = hass.states[entityId]?.attributes.friendly_name;
  // Device-derived names such as "gas_meter Total" read better with spaces.
  return typeof name === "string" && name ? name.replace(/_/g, " ") : entityId;
}

export function entityUnit(hass: HassLike, entityId: string): string {
  const unit = hass.states[entityId]?.attributes.unit_of_measurement;
  return typeof unit === "string" ? unit : "";
}

export function isCumulative(hass: HassLike, entityId: string): boolean {
  const stateClass = hass.states[entityId]?.attributes.state_class;
  return stateClass === "total" || stateClass === "total_increasing";
}

/** Sensors with a numeric state, for the "add entity" picker. */
export function numericEntities(hass: HassLike): string[] {
  return Object.values(hass.states)
    .filter(
      (s) =>
        /^(sensor|number|input_number)\./.test(s.entity_id) &&
        s.state !== "" &&
        Number.isFinite(Number(s.state))
    )
    .map((s) => s.entity_id)
    .sort();
}

/** A number in `language`, thousands grouped: "3,288", "1.25". */
function grouped(value: number, digits: number, language?: string): string {
  return new Intl.NumberFormat(language, {
    maximumFractionDigits: digits,
  }).format(value);
}

/** "40 L", "1.25 kWh" or "3,288 ft³": at most two decimals, no trailing
 * zeros, thousands grouped as in `language`. */
export function formatAmount(
  amount: number,
  unit: string,
  language?: string
): string {
  const text = grouped(Math.round(amount * 100) / 100, 2, language);
  return unit ? `${text} ${unit}` : text;
}

function clock(ms: number, locale?: string, timeZone?: string): string {
  return new Date(ms).toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
}

/** "Thu 15 Jan, 15:00–15:12", or one time for a point. */
export function formatSpan(
  start: number,
  end: number | null,
  locale?: string,
  timeZone?: string
): string {
  const day = new Date(start).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone,
  });
  const from = clock(start, locale, timeZone);
  if (end === null || end <= start) return `${day}, ${from}`;
  const sameDay =
    new Date(start).toDateString() === new Date(end).toDateString();
  const to = sameDay
    ? clock(end, locale, timeZone)
    : formatSpan(end, null, locale, timeZone);
  return `${day}, ${from}–${to}`;
}

/** Value of a step series at a time (the last reading at or before it). */
export function valueAt(
  points: [number, number][],
  ms: number
): number | undefined {
  let value: number | undefined;
  for (const [t, v] of points) {
    if (t > ms) break;
    value = v;
  }
  return value;
}

/** For a cumulative meter, how much it used over a span. */
export function amountOver(
  points: [number, number][],
  start: number,
  end: number
): number | null {
  const a = valueAt(points, start);
  const b = valueAt(points, end);
  if (a === undefined || b === undefined || b < a) return null;
  return Math.round((b - a) * 1000) / 1000;
}

/** "a, b, c" text to clean tags. */
export function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(",")) {
    const tag = raw.trim().replace(/\s+/g, " ");
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      out.push(tag);
    }
  }
  return out;
}

/** Local "YYYY-MM-DDTHH:MM" for datetime-local inputs, and back. */
export function toLocalInput(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string): number | null {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/** A power unit (W, kW, MW): its amounts are energy, unit·h. */
export function isPowerUnit(unit: string): boolean {
  return /^(k|M)?W$/.test(unit);
}

/** A power sensor's amount (W·h on a W sensor, kW·h on a kW one) as
 * energy: "9.2 kWh", "0.35 kWh". */
export function formatEnergy(
  amount: number,
  unit: string,
  language?: string
): string {
  const kwh =
    unit === "W" ? amount / 1000 : unit === "MW" ? amount * 1000 : amount;
  const abs = Math.abs(kwh);
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  return `${grouped(Number(kwh.toFixed(digits)), digits, language)} kWh`;
}

/** "9.2 kWh · avg 6.1 kW · peak 6.8 kW" for a span on a power sensor;
 * `peak` when known. */
export function energyReadout(
  amount: number,
  start: number,
  end: number,
  unit: string,
  peak?: number | null,
  language?: string
): string {
  const hours = (end - start) / 3_600_000;
  const parts = [formatEnergy(amount, unit, language)];
  if (hours > 0)
    parts.push(`avg ${formatDraw(amount / hours, unit, language)}`);
  if (peak != null && Number.isFinite(peak))
    parts.push(`peak ${formatDraw(peak, unit, language)}`);
  return parts.join(" · ");
}

/** Power draw, in kW from 1000 W: "1.8 kW", "450 W", "1,350 kW". */
export function formatDraw(
  value: number,
  unit: string,
  language?: string
): string {
  if (unit === "W" && Math.abs(value) >= 1000)
    return `${new Intl.NumberFormat(language, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value / 1000)} kW`;
  return `${grouped(Math.round(value), 0, language)} ${unit}`.trim();
}

/** Why the guesses are what they are: the best one's reason, and for any
 * of your own labels made less likely because a meter it goes with did not
 * change, that reason too ("shower: … but water didn't change"), which would
 * otherwise only be in a tooltip. */
export function guessReasons(guesses: Suggestion[]): string[] {
  const [best, ...rest] = guesses;
  if (!best) return [];
  return [
    ...(best.why ? [best.why] : []),
    ...rest
      .filter((g) => g.missing?.length && g.why)
      .map((g) => `${g.label}: ${g.why}`),
  ];
}

/** Native controls (date pickers, checkboxes, selects) drawn for the
 * theme's light or dark mode, not the browser's. */
export function colorScheme(hass?: HassLike): "light" | "dark" {
  return hass?.themes?.darkMode ? "dark" : "light";
}

/** "$0.21" in the currency, as the browser formats it for `locale`. */
export function formatCost(
  value: number,
  currency: string,
  locale?: string,
  digits = 2
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    return `${value.toFixed(digits)} ${currency}`;
  }
}

/** "$0.21", "$0.18 at grid price" (a power sensor priced at the grid
 * import price) or "≈$0.22 (earliest known price)" (before the price's
 * history). */
export function costLabel(
  cost: Pick<Cost, "cost" | "currency" | "grid_price" | "approx">,
  locale?: string
): string {
  const money = formatCost(cost.cost, cost.currency, locale);
  return [
    cost.approx ? `≈${money}` : money,
    cost.grid_price ? " at grid price" : "",
    cost.approx === "earliest" ? " (earliest known price)" : "",
  ].join("");
}

/** " · $0.21" after an amount, or "" when no price applies. */
export function costSuffix(
  cost:
    | Pick<Cost, "cost" | "currency" | "grid_price" | "approx">
    | null
    | undefined,
  locale?: string
): string {
  return cost ? ` · ${costLabel(cost, locale)}` : "";
}

/** Why there is no cost: "no price configured", "no price before Dec 10,
 * 00:38" or "not matched to an Energy source". */
export function noCostText(
  why: NoCost | null | undefined,
  opts: TimeOpts = {}
): string {
  switch (why?.reason) {
    case "unmatched":
      return "not matched to an Energy source";
    case "no_price":
      return "no price configured";
    case "no_price_before":
      return why.since != null
        ? `no price before ${dayTimeShort(why.since, opts)}`
        : "no price then";
    case "no_price_then":
      return "no price recorded then";
    default:
      return "no price";
  }
}

/** "just now", "5 min ago", "3 h ago", "2 d ago"; "earlier" without a time. */
export function agoText(at: number, now = Date.now()): string {
  if (!at) return "earlier";
  const s = Math.max(0, now - at) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86_400)} d ago`;
}
