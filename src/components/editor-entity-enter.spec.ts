import { afterEach, describe, expect, it } from "vitest";
import "./annotation-editor";
import type { AnnotationEditor } from "./annotation-editor";
import { fakeHass } from "./test-hass";

afterEach(() => document.body.replaceChildren());

describe("the editor's + entity field", () => {
  it("attaches on Enter without saving the annotation", async () => {
    const { hass, sendMessagePromise } = fakeHass();
    const el = document.createElement("annotation-editor") as AnnotationEditor;
    el.hass = hass;
    el.draft = {
      start: Date.now() - 3_600_000,
      end: null,
      label: "Plumber",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
    };
    document.body.appendChild(el);
    await el.updateComplete;
    const input =
      el.shadowRoot!.querySelector<HTMLInputElement>("input.attach")!;
    input.value = "sensor.water";
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(enter);
    await el.updateComplete;
    expect(enter.defaultPrevented).toBe(true);
    expect(el._entities).toEqual(["sensor.gas", "sensor.water"]);
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => (m as { type: string }).type === "annotations/create"
      )
    ).toBe(false);
  });
});
