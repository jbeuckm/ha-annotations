import type { HassLike } from "./types";

/** A meter's type, as the Energy dashboard sorts them. */
export type MeterKind = "electricity" | "gas" | "water";

/** The Energy dashboard's colours, as Home Assistant's theme sets them,
 * with its own defaults where a theme doesn't. */
const ENERGY: Record<MeterKind, string> = {
  electricity: "var(--energy-grid-consumption-color, #488fc2)",
  gas: "var(--energy-gas-color, #8e021b)",
  water: "var(--energy-water-color, #00bcd4)",
};

const ELECTRIC_UNITS = /^(m|k|M|G)?W(h)?$/;

/** Electricity, gas or water, from the entity's device class (energy and
 * power are electricity), else its unit; null for anything else (a
 * temperature). A volume in m³ or ft³ is gas only by its device class. */
export function meterKind(hass: HassLike, entityId: string): MeterKind | null {
  const attrs = hass.states[entityId]?.attributes ?? {};
  const cls = attrs.device_class;
  if (cls === "energy" || cls === "power") return "electricity";
  if (cls === "gas") return "gas";
  if (cls === "water") return "water";
  if (cls) return null;
  const unit =
    typeof attrs.unit_of_measurement === "string"
      ? attrs.unit_of_measurement
      : "";
  if (ELECTRIC_UNITS.test(unit)) return "electricity";
  if (unit === "gal" || unit === "L") return "water";
  return null;
}

/** A meter type's colour, readable as a line or bar on the theme's card:
 * the Energy dashboard's hue, darkened on a light card where it is pale
 * (water) and lightened on a dark one where it is dark (gas), so data
 * stays above 3:1 against the background. Other entities: the theme's
 * primary colour. */
export function meterColor(kind: MeterKind | null, dark: boolean): string {
  if (!kind) return "var(--primary-color, #03a9f4)";
  const base = ENERGY[kind];
  if (dark && kind === "gas") return `color-mix(in srgb, ${base} 60%, white)`;
  if (!dark && kind === "water")
    return `color-mix(in srgb, ${base} 72%, black)`;
  return base;
}
