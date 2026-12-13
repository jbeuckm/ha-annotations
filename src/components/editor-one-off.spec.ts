import { afterEach, describe, expect, it } from "vitest";
import "./annotation-editor";
import type { AnnotationEditor } from "./annotation-editor";
import { fakeHass } from "./test-hass";

afterEach(() => document.body.replaceChildren());

describe("the editor's one-off option", () => {
  it('reads "One-off (don\'t learn from it)"', async () => {
    const { hass } = fakeHass();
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
    const box = el.shadowRoot!.querySelector<HTMLLabelElement>(".one-off")!;
    expect(box.textContent!.replace(/\s+/g, " ").trim()).toBe(
      "One-off (don't learn from it)"
    );
    expect(el.shadowRoot!.textContent).not.toContain("Don't learn from this");
  });
});
