/** Chart heights: the plot's height in px (the label strip and time axis
 * are added to it). S is the height charts always had. */
export const SIZES = [
  { name: "S", px: 76 },
  { name: "M", px: 140 },
  { name: "L", px: 240 },
  { name: "XL", px: 400 },
] as const;
export type SizeName = (typeof SIZES)[number]["name"];

export const DEFAULT_PLOT = 76;
export const MIN_PLOT = 56;
export const MAX_PLOT = 1200;
export const HEIGHTS_KEY = "annotations.chart.heights";

export const clampPlot = (px: number): number =>
  Math.round(Math.max(MIN_PLOT, Math.min(MAX_PLOT, px)));

/** A height as written in a card's `chart_height`: S, M, L, XL (any case),
 * or a number of px ("220" or "220px"). Null if it is neither. */
export function parseHeight(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0)
    return clampPlot(value);
  if (typeof value !== "string") return null;
  const text = value.trim().toUpperCase();
  const size = SIZES.find((s) => s.name === text);
  if (size) return size.px;
  const match = /^(\d+(?:\.\d+)?)\s*(PX)?$/.exec(text);
  return match ? clampPlot(Number(match[1])) : null;
}

/** The size a height is, if it is one of S–XL exactly. */
export function sizeName(px: number): SizeName | null {
  return SIZES.find((s) => s.px === px)?.name ?? null;
}

/** The plot height of a focused chart: about 60% of the viewport, less
 * the strip and axis drawn around it. */
export function focusPlot(viewport: number, chrome = 46): number {
  return clampPlot(Math.max(200, viewport * 0.6 - chrome));
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Each entity's chosen chart height, remembered in this browser. */
export function loadHeights(storage?: StorageLike): Record<string, number> {
  try {
    const saved = JSON.parse(
      (storage ?? window.localStorage).getItem(HEIGHTS_KEY) ?? "{}"
    ) as unknown;
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    const out: Record<string, number> = {};
    for (const [id, px] of Object.entries(saved as Record<string, unknown>)) {
      const height = parseHeight(px);
      if (height !== null) out[id] = height;
    }
    return out;
  } catch {
    return {};
  }
}

/** Remember one entity's height (null forgets it, back to the default).
 * Returns every height now saved. */
export function saveHeight(
  entityId: string,
  px: number | null,
  storage?: StorageLike
): Record<string, number> {
  const heights = loadHeights(storage);
  if (px === null) delete heights[entityId];
  else heights[entityId] = clampPlot(px);
  try {
    (storage ?? window.localStorage).setItem(
      HEIGHTS_KEY,
      JSON.stringify(heights)
    );
  } catch {
    // Not remembered; the chart keeps its height until the page reloads.
  }
  return heights;
}
