import { afterEach, describe, expect, it } from "vitest";
import {
  ANNOTATE_CARD,
  FEATURE_TYPE,
  register,
  type AnnotateFeature,
} from "./features";
import type { QuickAnnotate } from "./components/quick-annotate";
import { fakeHass, until } from "./components/test-hass";

afterEach(() => document.body.replaceChildren());

describe("the Annotate tile card feature", () => {
  it("registers with Home Assistant's custom features and cards, once", () => {
    const target: Record<string, unknown> = {};
    register(target);
    register(target);
    const features = target.customCardFeatures as Array<{
      type: string;
      isSupported: (h: unknown, c: { entity_id?: string }) => boolean;
      supported: (s: unknown) => boolean;
    }>;
    expect(features).toHaveLength(1);
    expect(features[0].type).toBe(FEATURE_TYPE);
    expect(features[0].isSupported({}, { entity_id: "light.kitchen" })).toBe(
      true
    );
    expect(features[0].isSupported({}, {})).toBe(false);
    expect(features[0].supported({ entity_id: "x" })).toBe(true);
    expect(
      (target.customCards as Array<{ type: string }>).map((c) => c.type)
    ).toEqual([ANNOTATE_CARD]);
    // The bundle registered itself on window too.
    expect(
      (
        window as unknown as { customCardFeatures: Array<{ type: string }> }
      ).customCardFeatures.some((f) => f.type === FEATURE_TYPE)
    ).toBe(true);
  });

  it("opens the annotate dialog for the tile's entity", async () => {
    const { hass } = fakeHass();
    const feature = document.createElement(FEATURE_TYPE) as AnnotateFeature;
    feature.setConfig({ type: `custom:${FEATURE_TYPE}`, label: "shower" });
    feature.hass = hass;
    feature.context = { entity_id: "sensor.water" };
    document.body.appendChild(feature);
    await feature.updateComplete;
    const button = feature.shadowRoot!.querySelector("button")!;
    expect(button.getAttribute("aria-label")).toBe("Annotate Water");
    button.click();
    const dialog = document.querySelector(
      "annotations-quick-annotate"
    ) as QuickAnnotate;
    expect(dialog.entityId).toBe("sensor.water");
    expect(dialog.label).toBe("shower");
  });
});

describe("the quick annotate dialog", () => {
  it("saves now, the last change, or a range", async () => {
    const created: Array<Record<string, unknown>> = [];
    const { hass } = fakeHass({
      "annotations/changes": () => ({
        changes: [
          { start_ms: 1000, end_ms: 61_000, amount: 18, kind: "usage" },
        ],
      }),
      "annotations/create": (msg) => {
        created.push(msg);
        return { annotation: { id: "n" } };
      },
    });
    const { openQuickAnnotate } = await import("./components/quick-annotate");
    const dialog = openQuickAnnotate(hass, "sensor.gas");
    await until(() => !!dialog._last, "the last change");
    expect(dialog.shadowRoot!.querySelector(".last")!.textContent).toContain(
      "18 ft³"
    );
    dialog.label = "Shower";
    dialog._when = "last";
    await dialog.save();
    expect(created[0]).toMatchObject({
      label: "Shower",
      entity_ids: ["sensor.gas"],
      start_ms: 1000,
      end_ms: 61_000,
      amount: 18,
    });
    // Closed and gone.
    expect(document.querySelector("annotations-quick-annotate")).toBeNull();

    const again = openQuickAnnotate(hass, null);
    again.label = "Guests";
    await again.save();
    expect(created[1]).toMatchObject({
      label: "Guests",
      entity_ids: [],
      end_ms: null,
    });
  });

  it("asks for a label first", async () => {
    const { hass } = fakeHass();
    const { openQuickAnnotate } = await import("./components/quick-annotate");
    const dialog = openQuickAnnotate(hass, "sensor.gas");
    await dialog.save();
    await dialog.updateComplete;
    expect(dialog.shadowRoot!.querySelector("[role=alert]")!.textContent).toBe(
      "Add a label first."
    );
  });

  it("links to the panel with the editor filled in", async () => {
    const { hass } = fakeHass();
    const { openQuickAnnotate } = await import("./components/quick-annotate");
    const dialog = openQuickAnnotate(hass, "sensor.gas", "Dryer");
    await dialog.updateComplete;
    const href = dialog.shadowRoot!.querySelector("a")!.getAttribute("href")!;
    expect(href).toMatch(
      /^\/annotations\?entity=sensor\.gas&start=.*&new=1&label=Dryer$/
    );
  });
});
