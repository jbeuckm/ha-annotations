import { afterEach, describe, expect, it } from "vitest";
import "./annotations-settings";
import type { AnnotationsSettings } from "./annotations-settings";
import { fakeHass, until } from "./test-hass";

afterEach(() => document.body.replaceChildren());

describe("annotations-settings", () => {
  it("imports Data Points notes once and reports the result", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
      "hass_datapoints/events": () => ({
        events: [
          {
            id: "n1",
            timestamp: "2026-01-15T07:00:00Z",
            end_timestamp: "2026-01-15T07:12:00Z",
            message: "shower",
            entity_ids: ["sensor.gas"],
          },
          { id: "n2", timestamp: "2026-01-15T08:00:00Z", message: "x" },
        ],
      }),
      "annotations/import": () => ({
        result: { imported: 1, skipped: 0, invalid: 0 },
      }),
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(
      () => !!el.shadowRoot?.querySelector("button.import"),
      "button"
    );
    await el.importDatapoints();
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain(
      "Imported 1, 1 without entities left out. Data Points was not changed."
    );
    const call = sendMessagePromise.mock.calls.find(
      ([m]) => m.type === "annotations/import"
    )!;
    expect((call[0].items as unknown[]).length).toBe(1);
  });

  it("toggles prompts for an entity", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/watched": () => ({
        watched: [
          {
            entity_id: "sensor.gas",
            enabled: true,
            min_steps: null,
            last_prompt: null,
          },
        ],
      }),
      "annotations/set_watched": () => ({ watched: [] }),
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(
      () => !!el.shadowRoot?.querySelector("input[type=checkbox]"),
      "row"
    );
    const box = el.shadowRoot!.querySelector<HTMLInputElement>(
      "input[type=checkbox]"
    )!;
    box.checked = false;
    box.dispatchEvent(new Event("change"));
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => m.type === "annotations/set_watched"
        ),
      "set_watched"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/set_watched",
      entity_id: "sensor.gas",
      enabled: false,
    });
  });
});
