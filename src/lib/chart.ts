import type { HistoryPoint } from "./api";

export interface ChartGeometry {
  path: string;
  spanX: [number, number];
}

/** A step-line SVG path for a cumulative meter, plus the x-range of the event
 * span, in a `width` × `height` box. Meters only report changes, so the line
 * holds each value until the next reading. */
export function chartGeometry(
  points: HistoryPoint[],
  from: number,
  to: number,
  span: [number, number],
  width: number,
  height: number
): ChartGeometry {
  const x = (ms: number) =>
    Math.round(((ms - from) / Math.max(1, to - from)) * width * 10) / 10;
  const spanX: [number, number] = [
    x(span[0]),
    Math.max(x(span[1]), x(span[0]) + 2),
  ];
  const visible = points.filter(([t]) => t <= to);
  if (!visible.length) return { path: "", spanX };
  const values = visible.map(([, v]) => v);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = 3;
  const y = (v: number) =>
    hi === lo
      ? height / 2
      : Math.round(
          (pad + (1 - (v - lo) / (hi - lo)) * (height - 2 * pad)) * 10
        ) / 10;
  let path = "";
  for (const [t, v] of visible) {
    const px = Math.max(0, x(t));
    path += path ? `H${px}V${y(v)}` : `M${px} ${y(v)}`;
  }
  path += `H${width}`;
  return { path, spanX };
}
