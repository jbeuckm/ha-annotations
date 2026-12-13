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

/** "+$0.20 (+50%)", "−2 (−40%)", "new", or "" with nothing to compare. */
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
      ? ` (${change.pct > 0 ? "+" : "−"}${Math.abs(change.pct).toLocaleString(undefined, { maximumFractionDigits: 0 })}%)`
      : "";
  return `${sign}${format(Math.abs(change.abs))}${pct}`;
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
  /** "+12%", "−3%", or "" with nothing to compare. */
  change: string;
  /** 1 up, −1 down, 0 the same or unknown. */
  direction: number;
}

export interface Headline {
  /** All meters' cost this period and the one before, when priced:
   * "$12.30", "≥ $4.10"; "" when not. */
  now: string;
  before: string;
  change: string;
  direction: number;
  lines: HeadlineLine[];
  /** Why there is no figure before: "no readings" (nothing recorded
   * then) or "no price" (use, but nothing to price it); "" with one. */
  beforeReason: "" | "no readings" | "no price";
  /** How the figure before was had: from hourly statistics, at the
   * earliest known price, from a date in the period. */
  beforeNote: { hourly: boolean; approx: boolean; from: number | null };
}

/** "+12%" from two figures; "" without a figure before. */
export function pctText(now: number, before: number | null): string {
  if (before == null || before <= 0) return "";
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return "±0%";
  return `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`;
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
  return f.partial_since ? `≥ ${money}` : f.approx ? `≈ ${money}` : money;
}

/** The Totals headline: what all the meters cost this period beside the
 * period before, then a line per meter type ("Gas 412 ft³ · $4.94"), its
 * labelled and unlabeled use together. A kind with several meters lists
 * each by name; amounts are never added across meters. */
export function headline(
  meters: TotalsMeter[],
  name: (entityId: string) => string,
  locale?: string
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
        f?.hourly
          ? `≈ ${amountOf(f, m.unit, locale)}`
          : amountOf(f, m.unit, locale),
        moneyOf(f, locale),
      ]
        .filter((p) => p)
        .join(" · ");
    // By cost when both sides are wholly priced, else by amount.
    const priced =
      m.now?.cost != null &&
      m.previous?.cost != null &&
      !m.now.partial_since &&
      !m.previous.partial_since;
    const now = priced ? m.now!.cost! : (m.now?.amount ?? 0);
    const before = priced ? m.previous!.cost! : (m.previous?.amount ?? null);
    return {
      kind: m.kind,
      name: label,
      entity_id: m.entity_id,
      now: join(m.now) || "—",
      before: join(m.previous),
      change: pctText(now, before),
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
      partial: priced.some((m) => m[key]!.partial_since),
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
  return {
    now: text(a),
    before: text(b),
    // A sum with a meter unpriced for part of it ("≥ $24.69") is not
    // compared by percent: the difference would be the missing price.
    change: a && b && !a.partial && !b.partial ? pctText(a.cost, b.cost) : "",
    direction:
      a && b && !a.partial && !b.partial ? Math.sign(a.cost - b.cost) : 0,
    lines,
    beforeReason: b ? "" : had.length ? "no price" : "no readings",
    beforeNote: {
      hourly: had.some((m) => m.previous!.hourly),
      approx: had.some((m) => !!m.previous!.approx),
      from: froms.length ? Math.max(...froms) : null,
    },
  };
}
