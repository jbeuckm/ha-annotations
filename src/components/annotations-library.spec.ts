import { afterEach, describe, expect, it } from "vitest";
import "./annotations-library";
import type { AnnotationsLibrary } from "./annotations-library";
import type { KnownChange, Library } from "../lib/types";
import { fakeHass, until } from "./test-hass";

const SHOWER: KnownChange = {
  entity_id: "sensor.gas",
  label: "shower",
  count: 6,
  amount: { low: 12, median: 13, high: 14 },
  minutes: { low: 11, median: 12, high: 13 },
  when: "mornings",
  typical: "12–14 ft³, 11–13 min, mornings",
  last: Date.UTC(2026, 11, 9, 7),
  examples: ["a1"],
  forgotten: false,
};
const BATH: KnownChange = { ...SHOWER, label: "bath", count: 1 };
const LIBRARY: Library = {
  known: [SHOWER, BATH],
  starters: [
    { family: "gas", label: "furnace cycle", typical: "3–15 ft³, 5–25 min" },
  ],
};

async function mount(extra = {}) {
  const { hass, sendMessagePromise } = fakeHass({
    "annotations/library": () => ({ library: LIBRARY }),
    "annotations/rename_label": () => ({ renamed: 6 }),
    "annotations/forget": () => ({}),
    ...extra,
  });
  const el = document.createElement(
    "annotations-library"
  ) as AnnotationsLibrary;
  el.hass = hass;
  document.body.appendChild(el);
  await until(() => !!el.shadowRoot?.querySelector("tr"), "rows");
  return { el, sendMessagePromise };
}

afterEach(() => document.body.replaceChildren());

describe("annotations-library", () => {
  it("lists known changes per entity with what they typically look like", async () => {
    const { el } = await mount();
    const text = (el.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Gas");
    expect(text).toContain("×6 shower 12–14 ft³, 11–13 min, mornings");
    expect(text).toContain("Common appliances");
    expect(text).toContain("furnace cycle 3–15 ft³, 5–25 min");
    // Off by default: folded away, and it says so.
    const starters = el.shadowRoot!.querySelector("details.starters")!;
    expect(starters.hasAttribute("open")).toBe(false);
    expect(text).toContain("(a built-in list; not in use)");
  });

  it("renames a known change on its entity", async () => {
    const { el, sendMessagePromise } = await mount();
    await el.rename(SHOWER, "Shower ");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/rename_label",
      label: "shower",
      new_label: "Shower",
      entity_id: "sensor.gas",
    });
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain(
      "6 annotations now labeled “Shower”."
    );
  });

  it("merges into another label after confirming", async () => {
    const { el, sendMessagePromise } = await mount();
    globalThis.confirm = () => true;
    const select = el.shadowRoot!.querySelector<HTMLSelectElement>("select")!;
    select.value = "bath";
    select.dispatchEvent(new Event("change"));
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => m.type === "annotations/rename_label"
        ),
      "merge"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({ label: "shower", new_label: "bath" })
    );
  });

  it("stops suggesting a label without deleting anything", async () => {
    const { el, sendMessagePromise } = await mount();
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.forget")!.click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => m.type === "annotations/forget"
        ),
      "forget"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/forget",
      entity_id: "sensor.gas",
      label: "shower",
      forgotten: true,
    });
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => m.type === "annotations/delete"
      )
    ).toBe(false);
  });

  it("sets whether a known change asks or is only suggested", async () => {
    const fridge: KnownChange = {
      ...SHOWER,
      entity_id: "sensor.gas",
      label: "fridge",
      prompt: "suggest",
      prompt_default: "suggest",
    };
    const { el, sendMessagePromise } = await mount({
      "annotations/library": () => ({
        library: { ...LIBRARY, known: [fridge] },
      }),
      "annotations/set_prompt": () => ({}),
    });
    const select =
      el.shadowRoot!.querySelector<HTMLSelectElement>("select.prompt")!;
    expect(select.value).toBe("suggest");
    expect(select.textContent).toContain("Ask when seen");
    await el.setPrompt(fridge, "ask");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/set_prompt",
      entity_id: "sensor.gas",
      label: "fridge",
      mode: "ask",
    });
    await el.setPrompt(fridge, "suggest");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/set_prompt",
      entity_id: "sensor.gas",
      label: "fridge",
      mode: null,
    });
  });
});
