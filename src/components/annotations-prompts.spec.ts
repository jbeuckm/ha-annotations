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
});
