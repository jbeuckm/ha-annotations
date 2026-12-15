export interface HassEntityState {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
  last_changed?: string;
}

export interface HassConnection {
  sendMessagePromise<T = unknown>(message: Record<string, unknown>): Promise<T>;
  subscribeEvents?(
    callback: (event: unknown) => void,
    eventType: string
  ): Promise<() => void>;
}

export interface HassLike {
  states: Record<string, HassEntityState>;
  connection: HassConnection;
  /** time_format: "language" | "system" | "12" | "24"; time_zone: "local"
   * (the browser's) or "server" (HA's). */
  locale?: { language?: string; time_format?: string; time_zone?: string };
  config?: { time_zone?: string };
  user?: { is_admin?: boolean };
  themes?: { darkMode?: boolean };
  /** The registries, as the frontend holds them (2023.x and later). */
  areas?: Record<string, { area_id: string; name: string }>;
  devices?: Record<
    string,
    {
      id: string;
      name?: string | null;
      name_by_user?: string | null;
      area_id?: string | null;
    }
  >;
  entities?: Record<
    string,
    {
      entity_id: string;
      device_id?: string | null;
      area_id?: string | null;
      labels?: string[];
      hidden?: boolean;
    }
  >;
}

/** An annotation as the annotations/* commands return it. Times are ms. */
export interface Annotation {
  id: string;
  start: number;
  end: number | null;
  label: string;
  note: string;
  tags: string[];
  entity_ids: string[];
  color: string | null;
  amount?: number | null;
  /** Each entity's own measured amount (and span, if it differed). */
  parts?: Record<
    string,
    { amount: number | null; start: number | null; end: number | null }
  >;
  /** For a span saved without an amount: what history measures on each
   * entity, the way Snap measures it. Shown as "≈18 ft³"; not stored. */
  estimated?: Record<string, number>;
  /** A one-off ("don't learn from it"): kept out of the Library and guesses. */
  one_off?: boolean;
  /** What each meter's amount cost at the Energy dashboard's prices then,
   * where one applies. Computed when listed; not stored. */
  costs?: Record<string, Cost>;
  /** Their total, each energy carrier counted once, from the meter that
   * prices it (`priced_by`): the label's chosen meter, else the most
   * specific (the EV charger, not grid import beside it). */
  cost?: CostTotal;
  /** Why a meter that used something has no cost. Not stored. */
  cost_missing?: Record<string, NoCost>;
  created?: number;
  updated?: number;
}

/** What an amount cost at the Energy dashboard's prices. */
export interface Cost {
  cost: number;
  currency: string;
  /** The Energy source it is priced from, e.g. "gas:sensor.gas_meter". */
  source?: string;
  /** fixed, entity (a price sensor's state then), cost_entity, or
   * cost_meter (the entity is itself a monetary total). */
  via?: string;
  price?: number;
  per?: string;
  /** A power or energy sensor that is no Energy source, priced at the
   * grid import price. */
  grid_price?: boolean;
  /** The entity is the Energy source's own meter. */
  source_meter?: boolean;
  /** "earliest": before the price's history, at its earliest price. */
  approx?: string;
  since?: number;
  /** False where another meter on the annotation prices its carrier (grid
   * import beside the EV charger): its figure isn't counted or shown as
   * the annotation's cost. */
  counted?: boolean;
  /** How specific the meter is: a device before a circuit before the
   * whole house. */
  specific?: { level: "house" | "circuit" | "device"; depth: number };
}

/** An annotation's one price: each energy carrier counted once. */
export interface CostTotal {
  total: number;
  currency: string;
  /** The meters it is priced from, one per carrier. */
  priced_by?: string[];
}

/** Why an amount has no cost. */
export interface NoCost {
  reason: "unmatched" | "no_price" | "no_price_before" | "no_price_then";
  /** For no_price_before: when the price's history begins. */
  since?: number | null;
}

/** One label's figures over a period. */
export interface TotalsFigures {
  count: number;
  /** Each meter's use, by entity id (never added across meters). */
  amounts: Record<string, number>;
  cost: number | null;
  currency: string | null;
  /** Use before this had no price: the cost is at least this much. */
  partial_since?: number | null;
  /** "earliest": priced at the earliest known price (≈). */
  approx?: string | null;
  /** Measured from hourly statistics (state history didn't reach back)
   * over a period that isn't whole hours: ≈. */
  hourly?: boolean | null;
}

export interface Change {
  abs: number;
  pct: number | null;
}

export interface TotalsRow extends TotalsFigures {
  key: string;
  label: string;
  one_offs: number;
  /** Annotations with use but no price: not in the cost. */
  unpriced: number;
  entity_ids: string[];
  /** The meters' use outside any annotation. */
  unlabeled?: boolean;
  /** Why one has no price. */
  why?: NoCost | null;
  /** On Unlabeled: single jumps that are most of a meter's use. */
  jumps?: { entity_id: string; at: number; amount: number; unit: string }[];
  /** The meters its annotations were priced from, and how many each. */
  priced_by?: Record<string, number>;
  previous: TotalsFigures;
  change: {
    count: Change | null;
    cost: Change | null;
    amounts: Record<string, Change | null>;
  };
}

export type TotalsPeriod = "day" | "week" | "month" | "custom";

export interface Totals {
  period: TotalsPeriod;
  start: number;
  end: number;
  previous_start: number;
  previous_end: number;
  /** "previous": the whole period before; "elapsed": as much of it as has
   * passed of this one. */
  compare?: "previous" | "elapsed";
  /** Compared so far: a period in progress against the same point. */
  so_far?: boolean;
  include_one_offs: boolean;
  currency: string;
  /** Whether the Energy dashboard has any prices. */
  priced: boolean;
  /** Each meter's unit in `amounts`. */
  units: Record<string, string>;
  rows: TotalsRow[];
  /** Each meter's whole use and cost, labeled or not: the headline.
   * Absent from servers before 0.5.0. */
  meters?: TotalsMeter[];
  /** Outdoor temperature over both periods: degree-days and use per
   * degree-day. Absent before 0.6.0. */
  weather?: WeatherCompare | null;
}

/** Degree-days over a period, from the outdoor temperature. */
export interface DegreeDays {
  hdd: number;
  cdd: number;
  /** Hours with a temperature, and hours in the period. */
  hours: number;
  of_hours: number;
  /** Mean outdoor temperature. */
  mean: number | null;
}

/** One meter's use per degree-day, this period and the last. */
export interface PerDegreeDay {
  entity_id: string;
  kind: string | null;
  unit: string;
  /** "hdd", "cdd" or "dd" (both): what it is per. */
  per: "hdd" | "cdd" | "dd";
  now: number | null;
  then: number | null;
  change: { abs: number; pct: number | null } | null;
}

/** Outdoor temperature beside a comparison (Totals, Compare). */
export interface WeatherCompare {
  entity_id: string | null;
  unit: string;
  base: number;
  /** "heating", "cooling" or "both": which degree-days to show. */
  season: "heating" | "cooling" | "both" | null;
  now: DegreeDays | null;
  then: DegreeDays | null;
  per_degree_day: PerDegreeDay[];
  /** In words: "12% more gas, but 20% colder: 7% less per degree-day". */
  sentences: string[];
  /** Why there is nothing: "no_source" or "no_data". */
  missing?: "no_source" | "no_data" | null;
}

/** One meter's whole use and cost over a period (labeled or not). */
export interface TotalsMeterFigures {
  amount: number;
  cost: number | null;
  currency: string | null;
  partial_since?: number | null;
  /** Measured from hourly long-term statistics (state history didn't
   * reach back): "≈ hourly". */
  hourly?: boolean;
  /** Readings begin inside the period: measured from then. */
  from_ms?: number | null;
  /** "earliest": priced at the earliest known price (≈). */
  approx?: string | null;
  /** Hours inside the period with no readings: [from, to]. */
  gap?: [number, number] | null;
}

export interface TotalsMeter {
  entity_id: string;
  /** "electricity", "gas", "water", or null for another meter. */
  kind: string | null;
  unit: string;
  now: TotalsMeterFigures | null;
  previous: TotalsMeterFigures | null;
}

/** One meter's own part of an annotation on several. */
export interface DraftPart {
  amount: number | null;
  start_ms: number | null;
  end_ms: number | null;
  /** On a power sensor: the highest reading over the part. */
  peak?: number | null;
}

/** One entity's own change near a span (annotations/parts). */
export interface FoundPart extends DraftPart {
  /** How long after the change the span is about it started. */
  lag_ms?: number;
  /** It started with the others, as a change together would. */
  together: boolean;
  /** What it used over the span itself: its amount on an annotation of
   * that span. */
  span?: { amount: number | null; average?: number; peak?: number };
  /** Its own change runs past the span: the span covering both, and what
   * extending to it adds. */
  beyond?: { start_ms: number; end_ms: number; extra: number } | null;
}

/** Fields for creating or editing an annotation. */
export interface AnnotationDraft {
  id?: string;
  start: number;
  end: number | null;
  label: string;
  note: string;
  tags: string[];
  entity_ids: string[];
  amount?: number | null;
  /** A one-off ("don't learn from it") (the plumber's visit). */
  one_off?: boolean;
  /** On several meters: each one's own amount and span. A meter that
   * didn't change has amount 0 and no span ("no change"). */
  parts?: Record<string, DraftPart>;
  /** What a change together looked like when it was found, from its
   * parts: kept while the span and meters stay as they were. */
  suggestions?: Suggestion[];
}

export interface Suggestion {
  label: string;
  confidence: number;
  examples: string[];
  /** "yours": from your known changes; "typical": the starter library. */
  source?: "yours" | "typical";
  why?: string;
  /** For changes together: the entities this label usually covers. */
  entity_ids?: string[];
  /** Entities that changed but are not part of this label. */
  extra?: number;
  /** Meters this label usually goes with that did not change this time. */
  missing?: string[];
  /** For your own labels: how many of your annotations it is learned from. */
  count?: number;
  /** How sure, in words: "likely" (60% or more) or "maybe". */
  likelihood?: "likely" | "maybe";
  /** Why, from your own labels: "like your 6 showers: ~15 ft³, mornings". */
  reason?: string;
}

export interface Quartiles {
  low: number;
  median: number;
  high: number;
}

/** A label on an entity, learned from its annotations. */
export interface KnownChange {
  entity_id: string;
  label: string;
  count: number;
  amount: Quartiles | null;
  minutes: Quartiles | null;
  when: string;
  typical: string;
  last: number;
  examples: string[];
  forgotten: boolean;
  /** "ask": a change like this prompts; "suggest": it is only suggested. */
  prompt?: "ask" | "suggest";
  prompt_default?: "ask" | "suggest";
  /** The typical (median) amount at today's Energy price. */
  typical_cost?: { cost: number; currency: string; grid_price?: boolean };
  /** Priced from another of the label's meters (no price of its own). */
  priced_from?: string;
}

/** A label on several meters of one carrier: which one prices it. */
export interface LabelPrice {
  label: string;
  meters: string[];
  /** The most specific of them, used while it is automatic. */
  automatic: string | null;
  /** The meter chosen in the Library; null when automatic. */
  chosen: string | null;
}

export interface StarterChange {
  family: "gas" | "water" | "electricity";
  label: string;
  typical: string;
}

/** A label learned across several entities, e.g. shower = water + gas. */
export interface KnownGroup {
  label: string;
  entity_ids: string[];
  count: number;
  parts: {
    entity_id: string;
    amount: number;
    low: number;
    high: number;
    minutes: number;
    lag: number;
  }[];
  typical: string;
  last: number;
  examples: string[];
  forgotten: boolean;
}

export interface StarterGroup {
  label: string;
  families: string[];
  typical: string;
}

export interface Library {
  known: KnownChange[];
  starters: StarterChange[];
  together?: KnownGroup[];
  starters_together?: StarterGroup[];
  /** Labels on several meters of one carrier, and which one prices each. */
  prices?: LabelPrice[];
}

/** One entity's share of a change together. */
export interface GroupPart {
  entity_id: string;
  start_ms: number;
  end_ms: number;
  amount: number | null;
  kind?: string;
  pieces?: number;
  lag_ms?: number;
}

/** Several entities that changed together and have no annotation yet. */
export interface ChangeGroup {
  start_ms: number;
  end_ms: number;
  kind: "together";
  amount: number | null;
  parts: GroupPart[];
  suggestions: Suggestion[];
}

/** A change in view that has no annotation yet. */
export interface UnlabeledChange {
  start_ms: number;
  end_ms: number;
  kind: string;
  amount?: number;
  change?: number;
  step?: number;
  base?: number;
  suggestions: Suggestion[];
  /** Folded into a quiet summary band on the timeline (a furnace's
   * bursts, an appliance under the minimum power), not marked alone. */
  background?: boolean;
  /** How long the meter stood still before it. */
  quiet_before_ms?: number;
  /** An appliance cycling: how many on/off cycles make up this block. */
  cycles?: number;
  /** Set when this is one entity's part of a change together. */
  group?: {
    index: number;
    parts: GroupPart[];
    start_ms: number;
    end_ms: number;
  };
}

/** A detected change waiting for "what was that?". */
export interface PendingChange {
  id: string;
  entity_id: string;
  start: number;
  end: number;
  kind: "usage" | "rise" | "drop" | "spike" | "on_off" | "together";
  amount: number | null;
  /** All the entities that changed; several for a change together. */
  entity_ids?: string[];
  parts?: GroupPart[];
  description: string;
  /** The description without its time, for the panel to add the time in
   * the user's own format. */
  what?: string;
  suggestions: Suggestion[];
  labels: string[];
}

/** Similar pending changes as one row: "17 similar cycles overnight · Gas
 * meter". */
export interface PendingGroup {
  id: string;
  count: number;
  /** Its changes, oldest first. */
  item_ids: string[];
  entity_ids: string[];
  start: number;
  end: number;
  /** Each meter's total over them, and its unit. */
  amounts: Record<string, number>;
  units: Record<string, string>;
  /** "overnight", "in the morning", … or "". */
  period: string;
  title: string;
  /** What they cost together; `priced` of them had a price. */
  cost: { total: number; currency: string; priced: number } | null;
  /** The best guess most of them share. */
  guess: string | null;
}

export interface Watched {
  entity_id: string;
  enabled: boolean;
  min_steps: number | null;
  /** Power sensors: the smallest appliance (W) to ask about. */
  min_power?: number | null;
  last_prompt: number | null;
}

export interface SpanProposal {
  start_ms: number;
  end_ms: number;
  /** usage, spike, rise, drop, or on_off: one appliance's own on and off. */
  kind: string;
  amount?: number;
  change?: number;
  /** on_off: how much it drew, and the level it sat on. */
  step?: number;
  base?: number;
  /** The share of the selection it covers (0–1). */
  cover?: number;
  /** It lies wholly inside the selection. */
  inside?: boolean;
  /** The biggest change inside the selection. */
  biggest_inside?: boolean;
}

/** A Data Points note (event), as Data Points stores it. */
export interface DatapointNote {
  id: string;
  timestamp: string;
  end_timestamp?: string | null;
  message?: string;
  annotation?: string;
  tags?: string[];
  entity_ids?: string[];
  device_ids?: string[];
  area_ids?: string[];
  label_ids?: string[];
  icon?: string;
  color?: string | null;
  dev?: boolean;
  automation_id?: string | null;
}

/** Sync with Data Points: "absent" when it isn't installed, "paused" while
 * it isn't loaded, "limited" when only new notes can sync. */
export interface DatapointsStatus {
  installed: boolean;
  state: "absent" | "paused" | "limited" | "syncing";
  notes: number;
  last_checked?: number | null;
  last_error?: string | null;
}

export type HistoryPoint = [number, number];

/** A label's use (one-offs left out): how often, when last, and on which
 * entities. */
export interface LabelUse {
  label: string;
  count: number;
  last_ms: number;
  entity_ids: string[];
}
