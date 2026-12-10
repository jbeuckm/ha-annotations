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
}

export interface MeterAmount {
  amount: number;
  start: number;
  end: number;
}

/** A detected usage event, as the household_activity/events command returns it. */
export interface ActivityEvent {
  id: string;
  start: number;
  end: number;
  meters: Record<string, MeterAmount>;
  status: "new" | "labelled" | "ignored";
  label: string | null;
}

/** A Data Points annotation, as hass_datapoints/events returns it. */
export interface DatapointNote {
  id: string;
  timestamp: string;
  end_timestamp?: string | null;
  message?: string;
  tags?: string[];
  entity_ids?: string[];
  color?: string | null;
}
