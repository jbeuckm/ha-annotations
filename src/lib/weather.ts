import type { DegreeDays, PerDegreeDay, WeatherCompare } from "./types";

/** The words for one season's degree-days. */
const SEASON = {
  hdd: { name: "heating degree-days", up: "colder", down: "milder" },
  cdd: { name: "cooling degree-days", up: "hotter", down: "cooler" },
} as const;

function num(value: number, locale?: string, digits = 0): string {
  return value.toLocaleString(locale, { maximumFractionDigits: digits });
}

function pct(now: number, then: number): number | null {
  return then ? ((now - then) / then) * 100 : null;
}

/** "(readings for 80% of it)" where the temperature has gaps. */
function coverage(d: DegreeDays | null): string {
  if (!d || !d.of_hours || d.hours >= d.of_hours * 0.95) return "";
  return ` (readings for ${Math.round((d.hours / d.of_hours) * 100)}% of it)`;
}

function side(
  d: DegreeDays | null,
  which: "hdd" | "cdd",
  unit: string,
  locale?: string
): string {
  if (!d || !d.hours) return "no readings";
  const mean = d.mean == null ? "" : ` (avg ${num(d.mean, locale)} ${unit})`;
  return `${num(d[which], locale)}${mean}${coverage(d)}`;
}

export interface WeatherLines {
  /** "Heating degree-days: 152 (avg 21 °F) vs 120 (avg 28 °F) last week ·
   * 27% colder", one per season shown. */
  seasons: string[];
  /** "Gas meter: 9.4 ft³ per degree-day vs 10 (7% less)". */
  meters: string[];
  /** "12% more gas, but 20% colder: 7% less per degree-day." */
  sentences: string[];
  /** Said instead when there is no temperature. */
  missing: string;
}

/** What Totals and Compare say about the weather. `last` names the other
 * period ("last week", "the interval before"). */
export function weatherLines(
  w: WeatherCompare | null | undefined,
  name: (id: string) => string,
  last: string,
  locale?: string
): WeatherLines | null {
  if (!w) return null;
  const out: WeatherLines = {
    seasons: [],
    meters: [],
    sentences: w.sentences ?? [],
    missing: "",
  };
  if (w.missing === "no_source") {
    out.missing =
      "No outdoor temperature: pick one in Settings to see degree-days.";
    return out;
  }
  if (w.missing === "no_data" || (!w.now?.hours && !w.then?.hours)) {
    out.missing = `No outdoor temperature readings (${w.entity_id ? name(w.entity_id) : "none"}) for these periods.`;
    return out;
  }
  const shown: ("hdd" | "cdd")[] =
    w.season === "heating"
      ? ["hdd"]
      : w.season === "cooling"
        ? ["cdd"]
        : w.season === "both"
          ? ["hdd", "cdd"]
          : [];
  if (!shown.length) {
    const mean = w.now?.mean;
    out.missing = `Mild weather: few degree-days against the ${num(w.base, locale, 1)} ${w.unit} base${mean == null ? "" : ` (avg ${num(mean, locale)} ${w.unit})`}.`;
    return out;
  }
  for (const which of shown) {
    const words = SEASON[which];
    // Per hour with a reading: a week so far against a whole week, or a
    // gap in the readings, compares fairly.
    const change =
      w.now?.hours && w.then?.hours
        ? pct(w.now[which] / w.now.hours, w.then[which] / w.then.hours)
        : null;
    const trend =
      change === null || Math.round(Math.abs(change)) === 0
        ? ""
        : ` · ${Math.round(Math.abs(change))}% ${change > 0 ? words.up : words.down}`;
    out.seasons.push(
      `${words.name[0].toUpperCase()}${words.name.slice(1)}: ${side(w.now, which, w.unit, locale)} vs ${side(w.then, which, w.unit, locale)} ${last}${trend}`
    );
  }
  for (const row of w.per_degree_day ?? [])
    out.meters.push(meterLine(row, name, locale));
  return out;
}

function meterLine(
  row: PerDegreeDay,
  name: (id: string) => string,
  locale?: string
): string {
  const unit = row.unit.replace(/^Wh$/, "kWh");
  const scale = row.unit === "Wh" ? 1 / 1000 : 1;
  const fmt = (v: number | null) =>
    v == null ? "—" : num(v * scale, locale, v * scale >= 10 ? 1 : 2);
  const per =
    row.per === "hdd"
      ? "heating degree-day"
      : row.per === "cdd"
        ? "cooling degree-day"
        : "degree-day";
  const change = row.change?.pct;
  const trend =
    change == null
      ? ""
      : Math.round(Math.abs(change)) === 0
        ? " (about the same)"
        : ` (${Math.round(Math.abs(change))}% ${change > 0 ? "more" : "less"})`;
  return `${name(row.entity_id)}: ${fmt(row.now)} ${unit} per ${per} vs ${fmt(row.then)}${trend}`;
}
