import { niceTicks } from "./axis";
import { formatCost } from "./format";
import type { Change, Totals, TotalsFigures, TotalsRow } from "./types";

/** "120 gal · 45 ft³ · 10.2 kWh", units in a steady order. */
export function amountsText(
  amounts: Record<string, number>,
  locale?: string
): string {
  const order = ["gal", "L", "ft³", "m³", "CCF", "kWh"];
  return Object.entries(amounts)
    .filter(([, v]) => v > 0)
    .sort(
      ([a], [b]) =>
        (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99) ||
        a.localeCompare(b)
    )
    .map(
      ([unit, v]) =>
        `${v.toLocaleString(locale, { maximumFractionDigits: v >= 100 ? 0 : v >= 10 ? 1 : 2 })} ${unit}`
    )
    .join(" · ");
}

export function costText(f: TotalsFigures, locale?: string): string {
  return f.cost != null && f.currency
    ? formatCost(f.cost, f.currency, locale)
    : "";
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
  const units = new Set(
    rows.flatMap((r) => [
      ...Object.keys(r.amounts),
      ...Object.keys(r.previous.amounts),
    ])
  );
  if (units.size === 1) {
    const [unit] = [...units];
    return {
      kind: "amount",
      title: `Used (${unit})`,
      value: (f) => f.amounts[unit] ?? 0,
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
