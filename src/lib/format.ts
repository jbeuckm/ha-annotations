import type { ActivityEvent, HassLike } from "./types";

export function meterName(hass: HassLike, entityId: string): string {
  const name = hass.states[entityId]?.attributes.friendly_name;
  // Device-derived names such as "gas_meter Reading" read better with spaces.
  return typeof name === "string" && name ? name.replace(/_/g, " ") : entityId;
}

export function meterUnit(hass: HassLike, entityId: string): string {
  const unit = hass.states[entityId]?.attributes.unit_of_measurement;
  return typeof unit === "string" ? unit : "";
}

/** "40 L" or "1.25 kWh": at most two decimals, no trailing zeros. */
export function formatAmount(amount: number, unit: string): string {
  const rounded = Math.round(amount * 100) / 100;
  return unit ? `${rounded} ${unit}` : `${rounded}`;
}

function clock(ms: number, locale?: string, timeZone?: string): string {
  return new Date(ms).toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
}

/** "Thu 15 Jan, 15:00–15:12" in the given locale and time zone. */
export function formatSpan(
  start: number,
  end: number,
  locale?: string,
  timeZone?: string
): string {
  const day = new Date(start).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone,
  });
  const from = clock(start, locale, timeZone);
  if (end <= start) return `${day}, ${from}`;
  return `${day}, ${from}–${clock(end, locale, timeZone)}`;
}

export function eventAmounts(hass: HassLike, event: ActivityEvent): string[] {
  return Object.keys(event.meters)
    .sort()
    .map(
      (entityId) =>
        `${meterName(hass, entityId)} ${formatAmount(
          event.meters[entityId].amount,
          meterUnit(hass, entityId)
        )}`
    );
}
