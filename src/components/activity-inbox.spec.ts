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

const TWIN: ActivityEvent = {
  ...EVENT,
  id: "e2",
  start: EVENT.start - 86_400_000,
  end: EVENT.end - 86_400_000,
};

function fakeHass(events: ActivityEvent[], similar: ActivityEvent[] = []) {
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
      case "household_activity/similar":
        return { events: similar };
      case "household_activity/label_many":
        return { labelled: (msg.event_ids as string[]).length };
      case "household_activity/ignore_many":
        return { ignored: (msg.event_ids as string[]).length };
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

  it("marks the chips as suggestions", async () => {
    const { hass } = fakeHass([EVENT]);
    const el = await mount(hass);
    expect(el.shadowRoot!.querySelector(".suggest")?.textContent).toBe(
      "Label as:"
    );
  });

  it("offers to label similar events after labelling one", async () => {
    const { hass, sendMessagePromise } = fakeHass([EVENT, TWIN], [TWIN]);
    const el = await mount(hass);
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.chip")!.click();
    await vi.waitFor(() => {
      if (!el.shadowRoot!.querySelector(".offer")) throw new Error("no offer");
    });
    expect(el.shadowRoot!.querySelector(".offer")?.textContent).toContain(
      'Label it "dishwasher" too?'
    );
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.confirm")!.click();
    await vi.waitFor(() => {
      if (el.shadowRoot!.querySelector(".offer"))
        throw new Error("still offered");
    });
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "household_activity/label_many",
      event_ids: ["e2"],
      label: "dishwasher",
    });
  });

  it("asks before ignoring all events like this one", async () => {
    const { hass, sendMessagePromise } = fakeHass([EVENT, TWIN], [TWIN]);
    const el = await mount(hass);
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.ignore-similar"
    )!.click();
    await vi.waitFor(() => {
      if (!el.shadowRoot!.querySelector(".offer")) throw new Error("no offer");
    });
    expect(el.shadowRoot!.querySelector(".offer")?.textContent).toContain(
      "Ignore this and 1 similar event?"
    );
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.confirm")!.click();
    await vi.waitFor(() => {
      if (
        !sendMessagePromise.mock.calls.some(
          ([m]) => m.type === "household_activity/ignore_many"
        )
      )
        throw new Error("not sent");
    });
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "household_activity/ignore_many",
      event_ids: ["e1", "e2"],
    });
  });

  it("does not ignore anything when the offer is declined", async () => {
    const { hass, sendMessagePromise } = fakeHass([EVENT], [TWIN]);
    const el = await mount(hass);
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.ignore-similar"
    )!.click();
    await vi.waitFor(() => {
      if (!el.shadowRoot!.querySelector(".offer")) throw new Error("no offer");
    });
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.dismiss")!.click();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".offer")).toBeNull();
    expect(
      sendMessagePromise.mock.calls.some(([m]) =>
        String(m.type).endsWith("ignore_many")
      )
    ).toBe(false);
  });

  it("shows an empty state", async () => {
    const { hass } = fakeHass([]);
    const el = await mount(hass);
    expect(el.shadowRoot!.querySelector(".empty")?.textContent).toContain(
      "Nothing to label"
    );
  });
});
