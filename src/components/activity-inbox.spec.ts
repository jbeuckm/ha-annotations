import { afterEach, describe, expect, it, vi } from "vitest";
import "./activity-inbox";
import type { ActivityInbox } from "./activity-inbox";
import type { ActivityEvent, HassLike } from "../lib/types";

const EVENT: ActivityEvent = {
  id: "e1",
  start: Date.parse("2026-01-15T14:00:00Z"),
  end: Date.parse("2026-01-15T14:12:00Z"),
  meters: { "sensor.water": { amount: 40, start: 0, end: 0 } },
  status: "new",
  label: null,
};

function fakeHass(events: ActivityEvent[]) {
  const sendMessagePromise = vi.fn(async (msg: Record<string, unknown>) => {
    switch (msg.type) {
      case "household_activity/events":
        return { events };
      case "household_activity/labels":
        return { labels: ["dishwasher"] };
      case "hass_datapoints/events":
        return {
          events: [
            { id: "n", timestamp: "2026-01-10T00:00:00Z", tags: ["laundry"] },
          ],
        };
      case "history/history_during_period":
        return {};
      default:
        return {};
    }
  });
  const hass = {
    states: {},
    connection: { sendMessagePromise },
    locale: { language: "en-GB" },
    config: { time_zone: "UTC" },
  } as unknown as HassLike;
  return { hass, sendMessagePromise };
}

async function mount(hass: HassLike): Promise<ActivityInbox> {
  const el = document.createElement(
    "household-activity-inbox"
  ) as ActivityInbox;
  el.hass = hass;
  document.body.appendChild(el);
  await vi.waitFor(() => {
    const root = el.shadowRoot;
    if (!root || root.textContent?.includes("Loading"))
      throw new Error("loading");
    if (!root.querySelector(".event") && !root.querySelector(".empty"))
      throw new Error("not rendered");
  });
  return el;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("household-activity-inbox", () => {
  it("lists events with chips from own labels and Data Points tags", async () => {
    const { hass } = fakeHass([EVENT]);
    const el = await mount(hass);
    const chips = [...el.shadowRoot!.querySelectorAll("button.chip")].map((b) =>
      b.textContent?.trim()
    );
    expect(chips).toEqual(["dishwasher", "laundry"]);
    expect(el.shadowRoot!.querySelector(".when")?.textContent).toContain(
      "14:00–14:12"
    );
  });

  it("labels an event with a chip and removes it from the list", async () => {
    const { hass, sendMessagePromise } = fakeHass([EVENT]);
    const el = await mount(hass);
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.chip")!.click();
    await vi.waitFor(() => {
      if (el.shadowRoot!.querySelector(".event"))
        throw new Error("still listed");
    });
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "household_activity/label",
      event_id: "e1",
      label: "dishwasher",
    });
  });

  it("labels with a new label typed into the field", async () => {
    const { hass, sendMessagePromise } = fakeHass([EVENT]);
    const el = await mount(hass);
    const input = el.shadowRoot!.querySelector("input")!;
    input.value = "  shower ";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    await vi.waitFor(() => {
      if (el.shadowRoot!.querySelector(".event"))
        throw new Error("still listed");
    });
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "household_activity/label",
        label: "shower",
      })
    );
  });

  it("ignores an event", async () => {
    const { hass, sendMessagePromise } = fakeHass([EVENT]);
    const el = await mount(hass);
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.ignore")!.click();
    await vi.waitFor(() => {
      if (el.shadowRoot!.querySelector(".event"))
        throw new Error("still listed");
    });
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "household_activity/ignore",
      event_id: "e1",
    });
  });

  it("shows an empty state", async () => {
    const { hass } = fakeHass([]);
    const el = await mount(hass);
    expect(el.shadowRoot!.querySelector(".empty")?.textContent).toContain(
      "Nothing to label"
    );
  });
});
