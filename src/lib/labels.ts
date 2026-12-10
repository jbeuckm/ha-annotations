import type { DatapointNote } from "./types";

/** Labels for the chips: our own first (most recent first), then Data Points
 * tags, without case-insensitive duplicates. */
export function mergeLabels(
  own: string[],
  notes: DatapointNote[],
  limit = 12
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (label: string) => {
    const clean = label.trim().replace(/\s+/g, " ");
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };
  own.forEach(add);
  const byRecent = [...notes].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );
  for (const note of byRecent) (note.tags ?? []).forEach(add);
  return out.slice(0, limit);
}
