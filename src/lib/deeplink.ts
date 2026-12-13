import { clampSpan, spanRange } from "./zoom";
import { lastPeriod, type Range } from "./timeline";

/** What a link to the panel asks for:
 * `/annotations?entity=sensor.gas_meter&start=…&end=…&new=1&label=…`. */
export interface DeepLink {
  /** The first entity, for focus. */
  entity: string | null;
  /** Every entity, `entity=a,b` (or the parameter repeated). */
  entities?: string[];
  start: number | null;
  end: number | null;
  /** Open the editor with a new annotation, filled in from the link. */
  create: boolean;
  label: string;
  note: string;
  /** `annotation=<id>`: open the panel focused on that annotation. */
  annotation: string | null;
}

const UNITS: Record<string, number> = {
  s: 1000,
  m: 60_000,
  min: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

/** A time in a link: ISO 8601 ("2026-12-12T07:30", local time when it has
 * no zone), epoch ms or seconds, "now", or relative to now ("-30m",
 * "-2h", "-1d"; a dashboard URL can't hold the current time). */
export function parseTime(text: string | null, now: number): number | null {
  if (text === null) return null;
  const value = text.trim();
  if (!value) return null;
  if (value.toLowerCase() === "now") return now;
  const relative = /^([+-])\s*(\d+(?:\.\d+)?)\s*(s|m|min|h|d)$/i.exec(value);
  if (relative) {
    const ms = Number(relative[2]) * UNITS[relative[3].toLowerCase()];
    return Math.round(relative[1] === "-" ? now - ms : now + ms);
  }
  if (/^\d{9,13}$/.test(value)) {
    const n = Number(value);
    return n < 1e11 ? n * 1000 : n;
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/;

/** The link's request, or null when the query string asks for nothing. */
export function parseDeepLink(search: string, now: number): DeepLink | null {
  const params = new URLSearchParams(search);
  const raw = [...params.getAll("entity"), ...params.getAll("entity_id")]
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter((v) => ENTITY.test(v));
  const entities = [...new Set(raw)].slice(0, 20);
  const entity = entities[0] ?? null;
  let start = parseTime(params.get("start"), now);
  let end = parseTime(params.get("end"), now);
  if (start !== null && end !== null && end < start)
    [start, end] = [end, start];
  if (start === null && end !== null) [start, end] = [end, null];
  if (end !== null && start !== null && end === start) end = null;
  const flag = (params.get("new") ?? "").toLowerCase();
  const create = flag === "1" || flag === "true" || flag === "yes";
  const label = (params.get("label") ?? "").slice(0, 64);
  const note = (params.get("note") ?? "").slice(0, 2000);
  const id = (params.get("annotation") ?? "").trim();
  const annotation = /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : null;
  if (!entity && start === null && !create && !annotation) return null;
  return { entity, entities, start, end, create, label, note, annotation };
}

/** The period a link opens on: its span with room either side, else the
 * hour around its moment; null to keep the current period. */
export function deepLinkRange(
  link: DeepLink,
  now: number = Date.now()
): Range | null {
  if (link.start === null) return null;
  if (link.end === null) return spanRange(link.start, null, 0.5, 60 * 60_000);
  if (link.end >= now - 60_000) {
    // A span to "now" (`start=-7d&end=now`): the period ends now, with
    // no empty future after it.
    const pad = Math.max(10 * 60_000, (now - link.start) * 0.05);
    return clampSpan({ from: link.start - pad, to: now });
  }
  return spanRange(link.start, link.end);
}

/** A link to one annotation: the panel opens focused on it. */
export function annotationUrl(id: string, origin = ""): string {
  return `${origin}/annotations?annotation=${encodeURIComponent(id)}`;
}

/** A link to the panel. Times are written as ISO 8601. */
export function deepLinkUrl(link: Partial<DeepLink>): string {
  const params = new URLSearchParams();
  if (link.entity) params.set("entity", link.entity);
  if (link.start != null) params.set("start", isoMinute(link.start));
  if (link.end != null) params.set("end", isoMinute(link.end));
  if (link.create) params.set("new", "1");
  if (link.label) params.set("label", link.label);
  if (link.note) params.set("note", link.note);
  const query = params.toString();
  return `/annotations${query ? `?${query}` : ""}`;
}

const isoMinute = (ms: number): string =>
  new Date(ms).toISOString().replace(/:\d\d\.\d{3}Z$/, "Z");

/** The timeline's place, kept in the panel URL's hash so back and forward
 * step through periods and focus: `#from=…&to=…&focus=sensor.x`. */
export interface ViewState {
  range: Range | null;
  focus: string | null;
  /** A rolling period ending now (`#last=86400000`), in ms. */
  last?: number;
  /** Today so far (`#day=today`): from midnight, in HA's time zone. */
  day?: "today";
}

export function viewHash(state: ViewState): string {
  const params = new URLSearchParams();
  if (state.day) {
    params.set("day", state.day);
  } else if (state.last) {
    params.set("last", String(Math.round(state.last)));
  } else if (state.range) {
    params.set("from", String(Math.round(state.range.from)));
    params.set("to", String(Math.round(state.range.to)));
  }
  if (state.focus) params.set("focus", state.focus);
  const text = params.toString();
  return text ? `#${text}` : "";
}

export function parseViewHash(
  hash: string,
  now: number = Date.now()
): ViewState {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (params.get("day") === "today") {
    // The range is the caller's: midnight depends on HA's time zone.
    const focus = params.get("focus");
    return {
      range: null,
      focus: focus && ENTITY.test(focus) ? focus : null,
      day: "today",
    };
  }
  const last = Number(params.get("last"));
  if (params.has("last") && Number.isFinite(last) && last > 0) {
    const focus = params.get("focus");
    return {
      range: lastPeriod(last, now),
      focus: focus && ENTITY.test(focus) ? focus : null,
      last,
    };
  }
  const from = Number(params.get("from"));
  const to = Number(params.get("to"));
  const focus = params.get("focus");
  return {
    range:
      params.has("from") &&
      params.has("to") &&
      Number.isFinite(from) &&
      Number.isFinite(to) &&
      to > from
        ? { from, to }
        : null,
    focus: focus && ENTITY.test(focus) ? focus : null,
  };
}
