import { vi } from "vitest";
import type { HassLike } from "../lib/types";

/** A fake hass whose websocket answers from `handlers` by message type. */
export function fakeHass(
  handlers: Record<string, (msg: Record<string, unknown>) => unknown> = {}
) {
  const sendMessagePromise = vi.fn(async (msg: Record<string, unknown>) => {
    const handler = handlers[msg.type as string];
    if (handler) return handler(msg);
    switch (msg.type) {
      case "annotations/list":
        return { annotations: [] };
      case "annotations/labels":
        return { labels: ["shower"], tags: [] };
      case "annotations/pending":
        return { pending: [] };
      case "history/history_during_period":
        return {};
      default:
        return {};
    }
  });
  const hass = {
    states: {
      "sensor.water": {
        entity_id: "sensor.water",
        state: "500",
        attributes: {
          friendly_name: "Water",
          state_class: "total_increasing",
          unit_of_measurement: "gal",
        },
      },
      "sensor.gas": {
        entity_id: "sensor.gas",
        state: "1010",
        attributes: {
          friendly_name: "Gas",
          state_class: "total_increasing",
          unit_of_measurement: "ft³",
        },
      },
    },
    connection: { sendMessagePromise },
    locale: { language: "en-GB" },
    user: { is_admin: true },
  } as unknown as HassLike;
  return { hass, sendMessagePromise };
}

export async function until(check: () => boolean, what = "condition") {
  await vi.waitFor(() => {
    if (!check()) throw new Error(`waiting for ${what}`);
  });
}
