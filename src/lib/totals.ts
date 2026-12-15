import { niceTicks } from "./axis";
import { formatCost } from "./format";
import type {
  Change,
  Totals,
  TotalsFigures,
  TotalsMeter,
  TotalsMeterFigures,
  TotalsRow,
} from "./types";

/** "120 gal · 45 ft³ · 10.2 kWh": each meter's use, units in a steady
 * order. Never added across meters: two meters of one unit (a gateway's
 * power and the grid import) are each named, "House 1.5 kWh · Grid import
 * 1.52 kWh". */
export function amountsText(
  amounts: Record<string, number>,
  units: Record<string, string>,
  name: (entityId: string) => string,
  locale?: string
): string {
  const order = ["gal", "L", "ft³", "m³", "CCF", "kWh"];
  const unitOf = (id: string) => units[id] ?? "";
  const shown = Object.entries(amounts).filter(([, v]) => v > 0);
  const count = new Map<string, number>();
  for (const [id] of shown)
    count.set(unitOf(id), (count.get(unitOf(id)) ?? 0) + 1);
  return shown
    .sort(
      ([a], [b]) =>
        (order.indexOf(unitOf(a)) + 1 || 99) -
          (order.indexOf(unitOf(b)) + 1 || 99) ||
        unitOf(a).localeCompare(unitOf(b)) ||
        a.localeCompare(b)
    )
    .map(([id, v]) => {
      const text =
        `${v.toLocaleString(locale, { maximumFractionDigits: v >= 100 ? 0 : v >= 10 ? 1 : 2 })} ${unitOf(id)}`.trim();
      return (count.get(unitOf(id)) ?? 0) > 1 ? `${name(id)} ${text}` : text;
    })
    .join(" · ");
}

/** "$1.20", or "≥ $1.20" when use before a price's history is left out. */
export function costText(f: TotalsFigures, locale?: string): string {
  if (f.cost == null || !f.currency) return "";
  const money = formatCost(f.cost, f.currency, locale);
  return f.partial_since ? `≥ ${money}` : f.approx ? `≈ ${money}` : money;
}

/** "$0.20 more (up 50%)", "2 less (down 40%)", "new", or "" with nothing
 * to compare: in words, never a bare sign. */
export function changeText(
  change: Change | null,
  format: (n: number) => string,
  hadBefore: boolean
): string {
  if (!change) return "";
  if (!hadBefore) return change.abs ? "new" : "";
  if (change.abs === 0) return "no change";
  const sign = change.abs > 0 ? "+" : "−";
  const pct =
    change.pct != null
      ? ` (${change.pct > 0 ? "up" : "down"} ${Math.abs(change.pct).toLocaleString(undefined, { maximumFractionDigits: 0 })}%)`
      : "";
  return `${format(Math.abs(change.abs))} ${sign === "+" ? "more" : "less"}${pct}`;
}

/** What the bar chart shows: cost when anything is priced, else the
 * amount when every row uses one unit, else how many times. */
export interface ChartMetric {
  kind: "cost" | "amount" | "count";
  /** The x axis title with its unit: "Cost (USD)", "Used (gal)". */
  title: string;
  value: (f: TotalsFigures) => number;
  format: (n: number) => string;
  /** For axis ticks: whole units when the ticks are whole. */
  tick: (n: number, whole: boolean) => string;
}

export function chartMetric(totals: Totals, locale?: string): ChartMetric {
  const rows = totals.rows;
  const currency =
    rows.find((r) => r.cost != null)?.currency ?? totals.currency ?? "USD";
  if (rows.some((r) => r.cost != null || r.previous.cost != null))
    return {
      kind: "cost",
      title: `Cost (${currency})`,
      value: (f) => f.cost ?? 0,
      format: (n) => formatCost(n, currency, locale),
      tick: (n, whole) => formatCost(n, currency, locale, whole ? 0 : 2),
    };
  // An amount only for a single meter: different meters aren't added.
  const meters = new Set(
    rows.flatMap((r) => [
      ...Object.keys(r.amounts),
      ...Object.keys(r.previous.amounts),
    ])
  );
  if (meters.size === 1) {
    const [meter] = [...meters];
    const unit = totals.units?.[meter] ?? "";
    return {
      kind: "amount",
      title: `Used (${unit})`,
      value: (f) => f.amounts[meter] ?? 0,
      format: (n) =>
        `${n.toLocaleString(locale, { maximumFractionDigits: 1 })} ${unit}`,
      tick: (n) => n.toLocaleString(locale, { maximumFractionDigits: 1 }),
    };
  }
  return {
    kind: "count",
    title: "Times annotated",
    value: (f) => f.count,
    format: (n) => n.toLocaleString(locale),
    tick: (n) => n.toLocaleString(locale),
  };
}

/** The x axis: ticks from 0 to past the largest bar (this period's or
 * the last), and the scale to put a value at a % of the width. */
export function chartScale(
  rows: TotalsRow[],
  metric: ChartMetric
): { ticks: number[]; max: number } {
  const top = Math.max(
    0,
    ...rows.flatMap((r) => [metric.value(r), metric.value(r.previous)])
  );
  const { ticks } = niceTicks(0, top || 1, 5);
  const clean = ticks.filter((t) => t >= 0);
  return { ticks: clean, max: clean[clean.length - 1] || 1 };
}

/** A meter type's name in the headline. */
export const KIND_NAMES: Record<string, string> = {
  electricity: "Electricity",
  gas: "Gas",
  water: "Water",
};

export interface HeadlineLine {
  kind: string | null;
  /** "Electricity", or the meter's name when a kind has several. */
  name: string;
  entity_id: string;
  now: string;
  before: string;
  /** This period against the one before, in words: "6% less", "12%
   * more", "about the same"; "" when not compared. */
  change: string;
  /** What `change` compares: the cost, or (unpriced) the amount. */
  basis: "cost" | "amount" | "";
  /** With a cost compared, the use too ("71% more") when it isn't the
   * same percent: the Weather box speaks of use. "" otherwise. */
  use: string;
  /** Why it isn't compared ("readings begin Dec 9, 3 PM"); "" when it is
   * or when there is nothing before. */
  why: string;
  /** 1 up, −1 down, 0 the same or unknown. */
  direction: number;
}

export interface Headline {
  /** All meters' cost this period and the one before, when priced:
   * "$12.30", "≥ $4.10"; "" when not. */
  now: string;
  before: string;
  /** In words, "46% less"; "" when the sums aren't like for like. */
  change: string;
  /** Why the sums aren't compared; "" when they are or with none before. */
  why: string;
  direction: number;
  lines: HeadlineLine[];
  /** Why there is no figure before: "no readings" (nothing recorded
   * then) or "no price" (use, but nothing to price it); "" with one. */
  beforeReason: "" | "no readings" | "no price";
  /** How the figure before was had: from hourly statistics, at the
   * earliest known price, from a date in the period. */
  beforeNote: { hourly: boolean; approx: boolean; from: number | null };
}

/** This against before, in words: "46% less", "12% more", "about the
 * same"; "" without a figure before. Never a bare sign, which reads
 * backwards beside the earlier figure. */
export function pctText(now: number, before: number | null): string {
  if (before == null || before <= 0) return "";
  const exact = ((now - before) / before) * 100;
  // Half away from zero, as the Weather box (Python) rounds: the same
  // change reads the same percent in both.
  const pct = Math.round(Math.abs(exact));
  if (pct === 0) return "about the same";
  return `${pct}% ${exact > 0 ? "more" : "less"}`;
}

/** A figure that is only a lower bound: readings that begin inside the
 * period, or hours in it with none. */
function short(f: TotalsMeterFigures | null | undefined): boolean {
  return !!(f && (f.from_ms != null || (f.gap && f.gap.length === 2)));
}

/** Why a figure is a lower bound, for "not compared: …". */
function shortWhy(f: TotalsMeterFigures, when: (ms: number) => string): string {
  if (f.from_ms != null) return `readings begin ${when(f.from_ms)}`;
  if (f.gap) {
    const hours = Math.round((f.gap[1] - f.gap[0]) / 3_600_000);
    return `${hours} h from ${when(f.gap[0])} not recorded`;
  }
  return "";
}

function amountOf(f: TotalsMeterFigures | null, unit: string, locale?: string) {
  if (!f) return "";
  const v = f.amount;
  return `${v.toLocaleString(locale, {
    maximumFractionDigits: v >= 100 ? 0 : v >= 10 ? 1 : 2,
  })} ${unit}`.trim();
}

function moneyOf(f: TotalsMeterFigures | null, locale?: string): string {
  if (!f || f.cost == null || !f.currency) return "";
  const money = formatCost(f.cost, f.currency, locale);
  return f.partial_since || short(f)
    ? `≥ ${money}`
    : f.approx
      ? `≈ ${money}`
      : money;
}

/** The Totals headline: what all the meters cost this period beside the
 * period before, then a line per meter type ("Gas 412 ft³ · $4.94"), its
 * labeled and unlabeled use together. A kind with several meters lists
 * each by name; amounts are never added across meters. */
export function headline(
  meters: TotalsMeter[],
  name: (entityId: string) => string,
  locale?: string,
  /** "Dec 9, 3 PM", for why a figure isn't compared. */
  when: (ms: number) => string = (ms) => new Date(ms).toLocaleString(locale)
): Headline | null {
  const shown = meters.filter((m) => m.now || m.previous);
  if (!shown.length) return null;
  const perKind = new Map<string, number>();
  for (const m of shown)
    perKind.set(
      m.kind ?? m.entity_id,
      (perKind.get(m.kind ?? m.entity_id) ?? 0) + 1
    );
  const lines = shown.map((m): HeadlineLine => {
    const several = (perKind.get(m.kind ?? m.entity_id) ?? 0) > 1;
    const kindName = m.kind ? KIND_NAMES[m.kind] : undefined;
    const label = !kindName || several ? name(m.entity_id) : kindName;
    const join = (f: TotalsMeterFigures | null) =>
      [
        short(f)
          ? `≥ ${amountOf(f, m.unit, locale)}`
          : f?.hourly
            ? `≈ ${amountOf(f, m.unit, locale)}`
            : amountOf(f, m.unit, locale),
        moneyOf(f, locale),
      ]
        .filter((p) => p)
        .join(" · ");
    const { now: a, previous: b } = m;
    // Like for like only: both sides measured over the whole of the same
    // stretch. By cost when both are wholly priced (≈ counts: both sides
    // are priced by the same rule), else by amount, saying why.
    const whole = !!a && !!b && !short(a) && !short(b);
    const priced =
      whole &&
      a.cost != null &&
      b.cost != null &&
      a.currency === b.currency &&
      !a.partial_since &&
      !b.partial_since;
    const basis: HeadlineLine["basis"] = priced
      ? "cost"
      : whole
        ? "amount"
        : "";
    const why =
      !a || !b
        ? ""
        : !whole
          ? [
              short(a) ? shortWhy(a, when) : "",
              short(b) ? `then, ${shortWhy(b, when)}` : "",
            ]
              .filter((p) => p)
              .join("; ")
          : "";
    const now = priced ? a!.cost! : (a?.amount ?? 0);
    const before = basis ? (priced ? b!.cost! : b!.amount) : null;
    return {
      kind: m.kind,
      name: label,
      entity_id: m.entity_id,
      now: join(a) || "—",
      before: join(b),
      change: pctText(now, before),
      basis,
      use:
        priced && pctText(a!.amount, b!.amount) !== pctText(now, before)
          ? pctText(a!.amount, b!.amount)
          : "",
      why,
      direction: before == null ? 0 : Math.sign(now - before),
    };
  });
  const sum = (key: "now" | "previous") => {
    const priced = shown.filter((m) => m[key]?.cost != null);
    if (!priced.length) return null;
    const currency = priced[0][key]!.currency;
    if (!currency || priced.some((m) => m[key]!.currency !== currency))
      return null;
    return {
      cost: priced.reduce((a, m) => a + (m[key]!.cost ?? 0), 0),
      currency,
      partial: priced.some((m) => m[key]!.partial_since || short(m[key])),
      approx: priced.some((m) => m[key]!.approx || m[key]!.hourly),
    };
  };
  const a = sum("now");
  const b = sum("previous");
  const text = (s: typeof a) =>
    s
      ? `${s.partial ? "≥ " : s.approx ? "≈ " : ""}${formatCost(s.cost, s.currency, locale)}`
      : "";
  const had = shown.filter((m) => m.previous);
  const froms = had
    .map((m) => m.previous!.from_ms ?? null)
    .filter((t): t is number => t != null);
  // The sums compare only when every meter does, by cost: the same
  // meters, over the same stretch, priced by the same rule. Never a lower
  // bound ("≥") against a whole figure.
  // A meter priced on neither side isn't in either sum.
  const inSum = (i: number) =>
    shown[i].now?.cost != null || shown[i].previous?.cost != null;
  const like = lines.every((l, i) => l.basis === "cost" || !inSum(i));
  const missing = lines.filter(
    (_l, i) => inSum(i) && shown[i].now && !shown[i].previous
  );
  const why = !b
    ? ""
    : like
      ? ""
      : missing.length
        ? `${missing.map((l) => l.name).join(" and ")} had no readings then`
        : (lines.filter((l) => l.why).map((l) => `${l.name}: ${l.why}`)[0] ??
          (lines.some((l) => l.basis === "amount")
            ? "part of it has no price"
            : ""));
  return {
    now: text(a),
    before: text(b),
    change: like && a && b ? pctText(a.cost, b.cost) : "",
    why,
    direction: like && a && b ? Math.sign(a.cost - b.cost) : 0,
    lines,
    beforeReason: b ? "" : had.length ? "no price" : "no readings",
    beforeNote: {
      hourly: had.some((m) => m.previous!.hourly),
      approx: had.some((m) => !!m.previous!.approx),
      from: froms.length ? Math.max(...froms) : null,
    },
  };
}
