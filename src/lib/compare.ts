import type { Against, CompareResult, CompareRow } from "./api";
import { formatCost, formatEnergy, isPowerUnit } from "./format";
import type { HistoryPoint } from "./types";

/** What "Compare with…" offers, by what the interval is. */
export function againstName(against: Against, length?: string): string {
  switch (against) {
    case "previous":
      return length ? `Previous ${length}` : "The interval before";
    case "week":
      return "Same time last week";
    case "month":
      return "Same time last month";
    case "year":
      return "Same time last year";
    default:
      return "A custom start";
  }
}

/** "vs before", "vs last week": before a row's difference. */
export function againstShort(against: Against): string {
  return {
    previous: "vs before",
    week: "vs last week",
    month: "vs last month",
    year: "vs last year",
    custom: "vs then",
  }[against];
}

export const AGAINST: Against[] = [
  "previous",
  "week",
  "month",
  "year",
  "custom",
];

/** "+12", "−4", or "±0" for what rounds to nothing. */
/** "12 ft³ more", "1.5 °F higher", "about the same": a difference in
 * words, never a bare sign that could be read either way. */
function signed(text: string, value: number, level = false): string {
  if (/^[^1-9]*$/.test(text) || !value) return "about the same";
  const [up, down] = level ? ["higher", "lower"] : ["more", "less"];
  return `${text} ${value > 0 ? up : down}`;
}

function pctWords(pct: number): string {
  const n = Math.abs(Math.round(pct));
  return n === 0 ? "" : ` (${pct > 0 ? "up" : "down"} ${n}%)`;
}

function amountText(value: number, row: CompareRow, locale?: string): string {
  const abs = Math.abs(value);
  if (row.kind === "power" || isPowerUnit(row.unit))
    return formatEnergy(abs, row.unit.replace(/h$/, ""), locale);
  const rounded = abs.toLocaleString(locale, {
    maximumFractionDigits: abs >= 100 ? 0 : abs >= 10 ? 1 : 2,
  });
  return row.unit ? `${rounded} ${row.unit}` : rounded;
}

/** "12 ft³ more (up 18%) · $0.13 more": a meter's change in amount and
 * cost, in words; a level's change in its mean ("avg 1.2 °F higher"); ""
 * when nothing to say. */
export function diffText(
  row: CompareRow,
  locale?: string,
  withCost = row.counted !== false
): string {
  const amount = row.change.amount;
  const parts: string[] = [];
  if (amount) {
    const level = row.kind === "level";
    const text = signed(amountText(amount.abs, row, locale), amount.abs, level);
    const pct =
      amount.pct === null || text === "about the same"
        ? ""
        : pctWords(amount.pct);
    parts.push(`${level ? "avg " : ""}${text}${pct}`);
  }
  const cost = row.change.cost;
  const currency = row.now.currency ?? row.then.currency;
  if (cost && currency && row.kind !== "money" && withCost) {
    const approx = row.now.approx || row.then.approx ? "≈" : "";
    parts.push(
      approx +
        signed(formatCost(Math.abs(cost.abs), currency, locale), cost.abs)
    );
    // "about the same · about the same" says it once.
    if (parts.length === 2 && parts[0] === parts[1]) parts.pop();
  }
  if (parts.length && (row.now.hourly || row.then.hourly))
    parts.push("≈ hourly");
  return parts.join(" · ");
}

/** Whether a side has nothing measured: no readings then, from history or
 * the hourly statistics. */
export function noReadings(side: CompareRow["now"], row: CompareRow): boolean {
  return row.kind === "level" ? side.mean == null : side.amount == null;
}

/** "No readings for last week": what a row says when the past interval had
 * nothing to compare. */
export function noReadingsText(against: Against): string {
  return {
    previous: "No readings for the interval before",
    week: "No readings for last week",
    month: "No readings for last month",
    year: "No readings for last year",
    custom: "No readings then",
  }[against];
}

/** What each side was, for a tooltip: "78 ft³ · $0.91 vs 66 ft³ · $0.78". */
export function sidesText(row: CompareRow, locale?: string): string {
  const side = (s: CompareRow["now"]) => {
    if (row.kind === "level")
      return s.mean == null
        ? "no readings"
        : `${s.hourly ? "≈" : ""}avg ${Math.round(s.mean * 10) / 10} ${row.unit}`;
    if (s.amount == null) return "no readings";
    const amount = (s.hourly ? "≈" : "") + amountText(s.amount, row, locale);
    return s.cost != null && s.currency
      ? `${amount} · ${formatCost(s.cost, s.currency, locale)}`
      : amount;
  };
  return `${side(row.now)} vs ${side(row.then)}`;
}

/** The value held at `ms`: the last reading at or before it. */
function heldAt(points: HistoryPoint[], ms: number): number | null {
  let found: number | null = null;
  for (const [t, v] of points) {
    if (t > ms) break;
    found = v;
  }
  return found ?? (points.length ? points[0][1] : null);
}

/** A past interval's readings moved `offset` ms later, into the interval
 * shown; on a meter, moved up or down onto the shown interval's reading at
 * `from`, so both lines start together and show how use built up. */
export function alignGhost(
  past: HistoryPoint[],
  offset: number,
  opts: { cumulative: boolean; current: HistoryPoint[]; from: number }
): HistoryPoint[] {
  const moved = past.map(([t, v]): HistoryPoint => [t + offset, v]);
  if (!opts.cumulative) return moved;
  const now = heldAt(opts.current, opts.from);
  const then = heldAt(moved, opts.from);
  if (now === null || then === null) return [];
  const delta = now - then;
  return moved.map(([t, v]): HistoryPoint => [t, v + delta]);
}

/** "$0.13 more (up 18%) · priced from: EV charger": the one price's change
 * where several meters measure one carrier; "" when nothing to say. */
export function totalDiffText(
  total: CompareResult["total"],
  names: (id: string) => string,
  locale?: string
): string {
  const change = total?.change;
  if (!total || !change) return "";
  const text = signed(
    formatCost(Math.abs(change.abs), total.currency, locale),
    change.abs
  );
  const pct =
    change.pct === null || text === "about the same"
      ? ""
      : pctWords(change.pct);
  return `${text}${pct} · priced from: ${total.priced_by.map(names).join(", ")}`;
}
