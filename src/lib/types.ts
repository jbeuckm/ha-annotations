export interface HassEntityState {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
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
  locale?: { language?: string };
  config?: { time_zone?: string };
  user?: { is_admin?: boolean };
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
  created?: number;
  updated?: number;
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
}

export interface Suggestion {
  label: string;
  confidence: number;
  examples: string[];
  /** "yours": from your known changes; "typical": the starter library. */
  source?: "yours" | "typical";
  why?: string;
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
}

export interface StarterChange {
  family: "gas" | "water" | "electricity";
  label: string;
  typical: string;
}

export interface Library {
  known: KnownChange[];
  starters: StarterChange[];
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
}

/** A detected change waiting for "what was that?". */
export interface PendingChange {
  id: string;
  entity_id: string;
  start: number;
  end: number;
  kind: "usage" | "rise" | "drop" | "spike";
  amount: number | null;
  description: string;
  suggestions: Suggestion[];
  labels: string[];
}

export interface Watched {
  entity_id: string;
  enabled: boolean;
  min_steps: number | null;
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
}

/** A Data Points note, as hass_datapoints/events returns it. */
export interface DatapointNote {
  id: string;
  timestamp: string;
  end_timestamp?: string | null;
  message?: string;
  annotation?: string;
  tags?: string[];
  entity_ids?: string[];
  color?: string | null;
}

export type HistoryPoint = [number, number];
