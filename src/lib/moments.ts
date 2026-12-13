import { xOf, type Range } from "./timeline";
import type { Annotation } from "./types";

/** Moments closer than this many px are drawn as one, with a count. */
export const CLUSTER_PX = 14;

export interface MomentCluster {
  /** Its moments, oldest first (two or more). */
  items: Annotation[];
  /** Where it is drawn: the middle of its moments, in px. */
  x: number;
  start: number;
  end: number;
}

/** Split the annotations drawn on a chart into ranges and lone moments,
 * and moments so close they would pile into one marker (at the edge of a
 * period, say), which are clustered with a count. Moments outside the
 * period are left out. */
export function clusterMoments(
  annotations: Annotation[],
  range: Range,
  width: number,
  minPx = CLUSTER_PX
): { others: Annotation[]; clusters: MomentCluster[] } {
  const moments = annotations
    .filter(
      (a) => a.end === null && a.start >= range.from && a.start <= range.to
    )
    .sort((a, b) => a.start - b.start);
  const others = annotations.filter((a) => a.end !== null);
  const clusters: MomentCluster[] = [];
  let group: Annotation[] = [];
  const flush = () => {
    if (group.length === 1) others.push(group[0]);
    else if (group.length > 1) {
      const x0 = xOf(group[0].start, range, width);
      const x1 = xOf(group[group.length - 1].start, range, width);
      clusters.push({
        items: group,
        x: (x0 + x1) / 2,
        start: group[0].start,
        end: group[group.length - 1].start,
      });
    }
    group = [];
  };
  for (const a of moments) {
    const last = group[group.length - 1];
    if (
      last &&
      xOf(a.start, range, width) - xOf(last.start, range, width) >= minPx
    )
      flush();
    group.push(a);
  }
  flush();
  return { others, clusters };
}
