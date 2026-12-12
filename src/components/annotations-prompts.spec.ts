import { afterEach, describe, expect, it } from "vitest";
import "./annotations-prompts";
import type { AnnotationsPrompts } from "./annotations-prompts";
import type { PendingChange } from "../lib/types";
import { fakeHass, until } from "./test-hass";

const ITEM: PendingChange = {
  id: "p1",
  entity_id: "sensor.gas",
  start: 0,
  end: 720_000,
  kind: "usage",
  amount: 12,
  description: "12 ft³ on Gas, 10:06–10:18",
  suggestions: [{ label: "shower", confidence: 0.82, examples: ["a1"] }],
  labels: ["shower", "laundry"],
};

async function mount() {
  const { hass, sendMessagePromise } = fakeHass({
    "annotations/pending": () => ({ pending: [ITEM] }),
  });
  const el = document.createElement(
    "annotations-prompts"
  ) as AnnotationsPrompts;
  el.hass = hass;
  document.body.appendChild(el);
  await until(() => !!el.shadowRoot?.querySelector(".item"), "item");
  return { el, sendMessagePromise };
}

afterEach(() => document.body.replaceChildren());

describe("annotations-prompts", () => {
  it("shows the change, the best guesses and quick labels", async () => {
    const { el } = await mount();
    const text = (el.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("12 ft³ on Gas, 10:06–10:18");
    expect(text).toContain("Looks like: shower (82%)");
    const chips = [...el.shadowRoot!.querySelectorAll("button.chip")].map((b) =>
      b.textContent?.trim()
    );
    expect(chips).toEqual(["shower", "laundry"]);
  });

  it("answers with a chip or typed text", async () => {
    const { el, sendMessagePromise } = await mount();
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.chip")!.click();
    await until(() => !el.shadowRoot!.querySelector(".item"), "answered");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/answer",
      pending_id: "p1",
      label: "shower",
    });
  });

  it("dismisses without saving", async () => {
    const { el, sendMessagePromise } = await mount();
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.dismiss")!.click();
    await until(() => !el.shadowRoot!.querySelector(".item"), "dismissed");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/dismiss",
      pending_id: "p1",
    });
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => m.type === "annotations/answer"
      )
    ).toBe(false);
  });

  it("writes the time in the user's 12/24 h, like the charts", async () => {
    const { hass } = fakeHass({
      "annotations/pending": () => ({
        pending: [
          {
            ...ITEM,
            start: 19 * 3_600_000 + 56 * 60_000,
            end: 20 * 3_600_000 + 5 * 60_000,
            what: "12 ft³ on Gas",
          },
        ],
      }),
    });
    hass.locale = { language: "en-US", time_format: "12", time_zone: "server" };
    hass.config = { time_zone: "UTC" };
    const el = document.createElement(
      "annotations-prompts"
    ) as AnnotationsPrompts;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".item"), "item");
    expect(el.shadowRoot!.querySelector(".what")!.textContent).toBe(
      "12 ft³ on Gas · Thu, Jan 1, 1970, 7:56–8:05 PM"
    );
  });

  it("explains that it is off instead of listing prompts", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/options": () => ({
        options: { detect: false, suggest_starters: false },
      }),
      "annotations/set_options": () => ({
        options: { detect: true, suggest_starters: false },
      }),
    });
    const el = document.createElement(
      "annotations-prompts"
    ) as AnnotationsPrompts;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".off"), "off");
    expect(el.shadowRoot!.textContent).toContain("is off");
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.turn-on")!.click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => (m as { type: string }).type === "annotations/set_options"
        ),
      "turned on"
    );
  });
});
