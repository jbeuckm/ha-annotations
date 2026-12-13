import { afterEach, describe, expect, it } from "vitest";
import "./annotation-editor";
import "./quick-annotate";
import type { AnnotationEditor } from "./annotation-editor";
import { fakeHass } from "./test-hass";

afterEach(() => document.body.replaceChildren());

const names = (root: ShadowRoot, selector: string) =>
  [...root.querySelectorAll(selector)].map((f) => f.getAttribute("aria-label"));

describe("field names", () => {
  it("names each of the editor's fields by its visible words", async () => {
    const { hass } = fakeHass();
    const el = document.createElement("annotation-editor") as AnnotationEditor;
    el.hass = hass;
    el.draft = {
      start: Date.now() - 3_600_000,
      end: Date.now() - 1_800_000,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
    };
    document.body.appendChild(el);
    await el.updateComplete;
    expect(
      names(
        el.shadowRoot!,
        "[name=label], [name=start], [name=end], [name=note], [name=tags]"
      )
    ).toEqual(["What happened?", "Start", "End", "Note", "Tags"]);
  });

  it("names the Annotate dialog's fields by their visible words", async () => {
    const { hass } = fakeHass();
    const el = document.createElement(
      "annotations-quick-annotate"
    ) as HTMLElement & { hass: unknown; updateComplete: Promise<unknown> };
    el.hass = hass;
    document.body.appendChild(el);
    await el.updateComplete;
    const root = el.shadowRoot!;
    expect(names(root, "[name=label], [name=note], [name=tags]")).toEqual([
      "What happened?",
      "Note",
      "Tags",
    ]);
    const dialog = el as unknown as {
      _when: string;
      requestUpdate(): void;
      updateComplete: Promise<unknown>;
    };
    dialog._when = "range";
    dialog.requestUpdate();
    await dialog.updateComplete;
    expect(names(root, "[name=start], [name=end]")).toEqual(["From", "To"]);
  });
});
