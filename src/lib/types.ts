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
  kind: string;
  amount?: number;
  change?: number;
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
