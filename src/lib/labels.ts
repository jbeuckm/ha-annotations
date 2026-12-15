import { formatAmount, formatDraw } from "./format";
import type { LabelUse, Suggestion, UnlabeledChange } from "./types";

const isPower = (unit: string) => /^(m|k|M)?W$/.test(unit);

/** How much a change was, in the entity's unit: "14 ft³", "+2.5 °C", or a
 * power sensor's draw ("1.8 kW", from its energy over its span). */
export function amountText(
  c: Pick<UnlabeledChange, "kind" | "amount" | "change" | "step"> & {
    start_ms: number;
    end_ms: number | null;
  },
  unit: string,
  language?: string
): string | null {
  if (isPower(unit)) {
    if (c.step !== undefined) return formatDraw(c.step, unit, language);
    const hours = c.end_ms !== null ? (c.end_ms - c.start_ms) / 3_600_000 : 0;
    if (c.amount == null || hours <= 0) return null;
    return formatDraw(c.amount / hours, unit, language);
  }
  if (c.kind === "rise" || c.kind === "drop") {
    const change = c.change ?? c.amount;
    if (change == null) return null;
    return `${change > 0 ? "+" : change < 0 ? "−" : ""}${formatAmount(Math.abs(change), unit, language)}`;
  }
  const amount = c.amount ?? c.change;
  return amount == null ? null : formatAmount(amount, unit, language);
}

/** About this wide per character, for 12 px chart labels. */
export const LABEL_CHAR = 6.8;

export interface LabelItem {
  /** The band or change it labels, in px. */
  x0: number;
  x1: number;
  /** Its texts, longest first; the shortest is used when crowded. */
  variants: string[];
  /** Drawn with a leader line down from its text to the plot at x0 + 1,
   * through the rows under it: no label below may be written across it. */
  leader?: boolean;
}

export interface PlacedLabel {
  /** The text drawn, or null for only a marker (full text on hover). */
  text: string | null;
  /** Row in the label strip above the plot; -1 for a marker. */
  row: number;
  /** Left edge of the text, in px. */
  x: number;
  width: number;
}

/** Lays labels out in a strip of `rows` rows above a plot `width` px wide,
 * so none overlap and none leave the chart. Each is written from its band's
 * start, or ending at its band's end. First as many as fit get their
 * shortest text ("furnace?"), in the order given, so put the ones that
 * matter most (your annotations) first; those with no room left are only a
 * marker, with the full text on hover. Then each placed label gets the
 * longest of its texts that still fits ("Shower? · 14 ft³ · 07:22").
 * A label with a leader keeps the rows under it clear at its x0, and is
 * never written across a leader coming down from a row above. */
export function layoutLabels(
  items: LabelItem[],
  width: number,
  {
    rows = 2,
    char = LABEL_CHAR,
    gap = 6,
    anchor = "either",
  }: {
    rows?: number;
    char?: number;
    gap?: number;
    /** "start": each label begins at its band's start (moved left only to
     * stay inside the chart), never ends at its end. */
    anchor?: "start" | "either";
  } = {}
): PlacedLabel[] {
  const w = (text: string) => text.length * char;
  const placed: PlacedLabel[] = items.map((item) => ({
    text: null,
    row: -1,
    x: Math.max(0, Math.min(width, item.x0)),
    width: 0,
  }));
  /** Where item j's leader comes down (a 1 px line at x0 + 1), or null
   * without one. */
  const leaderAt = (j: number) =>
    items[j].leader ? Math.max(0, Math.min(width, items[j].x0)) + 1 : null;
  // A thin line needs less room than the gap between two texts: 1 px.
  const across = (x: number | null, l: number, r: number) =>
    x !== null && x > l - 1 && x < r + 1;
  const free = (row: number, l: number, r: number, self: number) =>
    placed.every((p, j) => {
      if (j === self || !p.text) return true;
      if (p.row === row) return r + gap <= p.x || l >= p.x + p.width + gap;
      // A leader runs from its label's row down to the plot.
      if (p.row < row) return !across(leaderAt(j), l, r);
      return !across(leaderAt(self), p.x, p.x + p.width);
    });
  /** Where `text` can go for item i, on `rows`, or null. */
  const spot = (i: number, text: string, onRows: number[]) => {
    const item = items[i];
    const tw = w(text);
    if (tw > width) return null;
    const start = Math.max(0, Math.min(width, item.x0));
    const end = Math.min(width, Math.max(item.x1, start));
    const starts = (anchor === "start" ? [start] : [start, end - tw])
      .map((l) => Math.max(0, Math.min(width - tw, l)))
      // Still over or next to its band, not pushed away from it.
      .filter((l) => l <= end + gap && l + tw >= start - gap);
    for (const row of onRows)
      for (const l of starts)
        if (free(row, l, l + tw, i)) return { row, x: l, width: tw };
    return null;
  };
  const all = [...Array(rows).keys()];
  items.forEach((item, i) => {
    const shortest = item.variants[item.variants.length - 1];
    const at = shortest ? spot(i, shortest, all) : null;
    if (at) placed[i] = { text: shortest, ...at };
  });
  items.forEach((item, i) => {
    if (!placed[i].text) return;
    for (const text of item.variants) {
      if (text === placed[i].text) break;
      const own = placed[i].row;
      const at = spot(i, text, [own, ...all.filter((r) => r !== own)]);
      if (at) {
        placed[i] = { text, ...at };
        break;
      }
    }
  });
  return placed;
}

/** "Shower" cut to `n` characters with "…". */
export function cut(text: string, n: number): string {
  return text.length > n ? `${text.slice(0, Math.max(1, n - 1))}…` : text;
}

/** Texts for an annotation's label on a chart, longest first; its cost
 * stays in the short ones ("Shower · $0.24", "Show… $0.24"), as the cost
 * is what people look for, and a phone has no hover:
 * "Shower · 20 ft³ · $0.24 · 17 min" … "Sho… $0.24". */
export function bandVariants(
  label: string,
  amount: string | null,
  cost: string | null,
  time: string | null = null
): string[] {
  // Cut from the end, with "…": "Furnace c… $0.01" and "Furnace f…
  // $0.10" stay told apart, where the first word alone ("Furnace") would
  // read the same, and as if it were the whole label.
  const plain =
    label
      .replace(/\(.*?\)/g, "")
      .replace(/\s+/g, " ")
      .trim() || label;
  const join = (...parts: Array<string | null>) =>
    parts.filter((p) => p).join(" · ");
  const tail = (t: string) => (cost ? `${t} ${cost}` : t);
  const out = [
    join(label, amount, cost, time),
    join(label, amount, cost),
    join(label, cost),
    tail(plain),
    tail(cut(plain, 14)),
    tail(cut(plain, 10)),
    tail(cut(plain, 7)),
    tail(cut(plain, 4)),
  ];
  return out.filter((t, i) => t && out.indexOf(t) === i);
}

/** Texts for a label with an amount and time, longest first:
 * "Shower? · 14 ft³ · 07:22", "Shower? · 14 ft³", "Shower?", "14 ft³". */
export function labelVariants(
  label: string,
  amount: string | null,
  time: string | null,
  extra = ""
): string[] {
  // Cut from the end with "…" ("maybe furn…?"), not to the first word
  // ("maybe?"), which says nothing and hides that it was cut.
  const shorten = (t: string) =>
    cut(
      t
        .replace(/\(.*?\)/g, "")
        .replace(/\s+/g, " ")
        .trim() || t,
      11
    );
  const short = label.endsWith("?")
    ? `${shorten(label.slice(0, -1))}?`
    : shorten(label);
  const join = (...parts: Array<string | null>) =>
    parts.filter((p) => p).join(" · ");
  const out = [
    extra ? join(`${label} ${extra}`, amount, time) : "",
    join(label, amount, time),
    join(label, amount),
    join(short, amount),
    label,
    short,
  ];
  return out.filter((t, i) => t && out.indexOf(t) === i);
}

/** A guess is put on the chart only when it is one of your own labels,
 * learned from at least `examples` of your annotations, and a good match.
 * Starter guesses ("maybe furnace cycle?") are never drawn on a chart. */
export function chartGuess(
  suggestions: Suggestion[],
  { examples = 3, confidence = 0.6 } = {}
): Suggestion | null {
  const best = suggestions[0];
  if (!best || best.source !== "yours") return null;
  if (best.confidence < confidence) return null;
  if ((best.count ?? best.examples.length) < examples) return null;
  return best;
}

/** How big a change is, whatever its kind. */
export function sizeOf(c: UnlabeledChange): number {
  return Math.abs(c.amount ?? c.change ?? 0);
}

export interface CalmChanges {
  /** Drawn, each as its own quiet dashed mark. */
  shown: UnlabeledChange[];
  /** Many similar small ones (furnace cycling), drawn as one strip. */
  background: {
    count: number;
    start: number;
    end: number;
    /** Their typical size. */
    typical: number;
    items: UnlabeledChange[];
    /** Runs of them (a night's heating), each drawn as one quiet band. */
    stretches: Array<{ start: number; end: number; count: number }>;
  } | null;
  /** Left out over the cap; "show N more". */
  hidden: number;
}

/** Background changes less than this apart are one stretch. */
const STRETCH_GAP_MS = 60 * 60_000;

function stretches(items: UnlabeledChange[]) {
  const out: Array<{ start: number; end: number; count: number }> = [];
  for (const c of [...items].sort((a, b) => a.start_ms - b.start_ms)) {
    const last = out[out.length - 1];
    if (last && c.start_ms - last.end <= STRETCH_GAP_MS) {
      last.end = Math.max(last.end, c.end_ms);
      last.count++;
    } else out.push({ start: c.start_ms, end: c.end_ms, count: 1 });
  }
  return out;
}

function summarise(items: UnlabeledChange[]): CalmChanges["background"] {
  if (!items.length) return null;
  return {
    count: items.length,
    start: Math.min(...items.map((c) => c.start_ms)),
    end: Math.max(...items.map((c) => c.end_ms)),
    typical: median(items.map(sizeOf)),
    items,
    stretches: stretches(items),
  };
}

/** Which unlabeled changes a chart draws, so your own annotations stay what
 * you see. Changes the integration marks as background (a furnace's
 * bursts, appliances under the minimum power) are summarised as quiet
 * bands. Without those marks, many similar small changes (at least `background` of them, all
 * within 2.5× of their median, which is at most half the biggest change in
 * view, or at least twice `background` of them) are summarised as one
 * strip. Of the rest at most `cap` are drawn, the biggest, counting those
 * that carry one of your labels (always drawn) and changes together. */
export function calmChanges(
  changes: UnlabeledChange[],
  {
    cap = 8,
    all = false,
    background = 6,
    labeled = (c: UnlabeledChange) => !!chartGuess(c.suggestions),
  }: {
    cap?: number;
    all?: boolean;
    background?: number;
    labeled?: (c: UnlabeledChange) => boolean;
  } = {}
): CalmChanges {
  // Your own guesses are drawn first, but no more than `cap` of them: a
  // week of guesses would cover the chart.
  const keep = changes
    .filter((c) => labeled(c))
    .sort((a, b) => sizeOf(b) - sizeOf(a))
    .slice(0, all ? undefined : cap);
  const rest = changes.filter((c) => !keep.includes(c));
  const loose = rest.filter((c) => !c.group && sizeOf(c) > 0);
  let summary: CalmChanges["background"] = null;
  if (changes.some((c) => c.background !== undefined)) {
    summary = summarise(rest.filter((c) => c.background && !c.group));
  } else if (loose.length >= background) {
    const m = median(loose.map(sizeOf));
    const similar = loose.filter(
      (c) => sizeOf(c) <= m * 2.5 && sizeOf(c) >= m / 2.5
    );
    const biggest = Math.max(...changes.map(sizeOf));
    const small = median(similar.map(sizeOf)) <= biggest / 2;
    if (
      similar.length >= background &&
      (small || similar.length >= 2 * background)
    ) {
      summary = summarise(similar);
    }
  }
  const inSummary = new Set(summary?.items ?? []);
  const others = rest
    .filter((c) => !inSummary.has(c))
    .sort((a, b) => sizeOf(b) - sizeOf(a));
  const room = all ? others.length : Math.max(0, cap - keep.length);
  const shown = [...keep, ...others.slice(0, room)].sort(
    (a, b) => a.start_ms - b.start_ms
  );
  return {
    shown,
    background: summary,
    hidden: Math.max(0, others.length - room),
  };
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Labels to offer for an entity: the ones used on it first, most used
 * first, then the rest (`all`, most recent first). Case doesn't count.
 * A one-off ("don't learn from it") is never offered. */
export function labelsForEntity(
  all: string[],
  onEntity: { label: string; one_off?: boolean }[]
): string[] {
  const counts = new Map<string, { label: string; n: number }>();
  for (const a of onEntity) {
    if (a.one_off) continue;
    const key = a.label.trim().toLowerCase();
    if (!key) continue;
    const seen = counts.get(key);
    if (seen) seen.n++;
    else counts.set(key, { label: a.label.trim(), n: 1 });
  }
  const own = [...counts.values()]
    .sort((a, b) => b.n - a.n)
    .map(
      (c) =>
        all.find((l) => l.toLowerCase() === c.label.toLowerCase()) ?? c.label
    );
  const ownKeys = new Set(own.map((l) => l.toLowerCase()));
  return [...own, ...all.filter((l) => !ownKeys.has(l.toLowerCase()))];
}

/** Labels longer than this are not offered as chips (a sentence is a note). */
export const CHIP_LABEL_MAX = 30;

/** The few labels offered as chips in the editor (at most `max`): short
 * ones used on these entities, or on a meter of the same type (no "Sauna"
 * on the gas chart), the most used first and, of those used alike, the
 * most recent. With no entities: labels of general annotations. */
export function labelChips(
  uses: LabelUse[],
  entities: string[],
  kindOf: (entityId: string) => string | null,
  max = 6
): string[] {
  const kinds = new Set(
    entities.map(kindOf).filter((k): k is string => k !== null)
  );
  const relevant = (u: LabelUse) =>
    entities.length
      ? u.entity_ids.some(
          (id) => entities.includes(id) || kinds.has(kindOf(id) ?? "")
        )
      : u.entity_ids.length === 0;
  return uses
    .filter((u) => u.label.length <= CHIP_LABEL_MAX && relevant(u))
    .sort((a, b) => b.count - a.count || b.last_ms - a.last_ms)
    .slice(0, max)
    .map((u) => u.label);
}
