import { afterEach, describe, expect, it, vi } from "vitest";
import "./annotations-settings";
import type { AnnotationsSettings } from "./annotations-settings";
import { fakeHass, until } from "./test-hass";

afterEach(() => document.body.replaceChildren());

describe("annotations-settings", () => {
  it("shows nothing about Data Points when it isn't installed", async () => {
    const { hass } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
      "annotations/datapoints_status": () => ({
        installed: false,
        state: "absent",
        notes: 0,
      }),
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => el._watched !== null, "loaded");
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".sync-status")).toBeNull();
    expect(el.shadowRoot!.textContent).not.toContain("Import");
  });

  it("says so when it can't ask about Data Points, rather than hiding it", async () => {
    let fail = true;
    const { hass } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
      "annotations/datapoints_status": () => {
        throw new Error("Connection lost");
      },
      "annotations/datapoints_sync": () => {
        if (fail) throw new Error("Timed out");
        return { status: { installed: true, state: "syncing", notes: 3 } };
      },
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(
      () => !!el.shadowRoot?.querySelector(".sync-status"),
      "status line"
    );
    expect(el.shadowRoot!.querySelector(".sync-status")!.textContent).toMatch(
      /Could not check sync with Data Points: Connection lost/
    );
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.sync-now")!.click();
    await until(
      () =>
        !!el.shadowRoot
          ?.querySelector(".sync-status")
          ?.textContent?.includes("Timed out"),
      "sync error"
    );
    // Shown with the sync status, not under the export.
    expect(el.shadowRoot!.querySelector(".datapoints")!.textContent).toContain(
      "Could not sync with Data Points: Timed out"
    );
    fail = false;
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.sync-now")!.click();
    await until(
      () =>
        !!el.shadowRoot
          ?.querySelector(".sync-status")
          ?.textContent?.includes("In sync with Data Points · 3 notes"),
      "synced"
    );
    expect(el.shadowRoot!.textContent).not.toContain("Timed out");
  });

  it("says how sync with Data Points is going, and syncs now", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
      "annotations/datapoints_status": () => ({
        installed: true,
        state: "syncing",
        notes: 42,
        last_checked: Date.now() - 60_000,
      }),
      "annotations/datapoints_sync": () => ({
        status: { installed: true, state: "syncing", notes: 43 },
      }),
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".sync-status"), "status");
    expect(el.shadowRoot!.querySelector(".sync-status")!.textContent).toMatch(
      /In sync with Data Points · 42 notes · last checked 1 min ago/
    );
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.sync-now")!.click();
    await until(() => el._sync?.notes === 43, "synced");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/datapoints_sync",
    });
  });

  it("says when sync is paused", async () => {
    const { hass } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
      "annotations/datapoints_status": () => ({
        installed: true,
        state: "paused",
        notes: 3,
      }),
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".sync-status"), "status");
    expect(el.shadowRoot!.textContent).toContain("paused");
    expect(el.shadowRoot!.querySelector("button.sync-now")).toBeNull();
  });

  it("exports annotations as Data Points JSON", async () => {
    const events = [{ id: "n1", timestamp: "2026-01-15T07:00:00+00:00" }];
    const { hass } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
      "annotations/datapoints_export": () => ({ events }),
    });
    URL.createObjectURL = () => "blob:x";
    URL.revokeObjectURL = () => undefined;
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(
      () => !!el.shadowRoot?.querySelector("button.export"),
      "button"
    );
    const json = await el.exportJson();
    expect(JSON.parse(json)).toEqual({ events });
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain("Exported 1 annotations.");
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

  it("sets the smallest appliance to ask about on a power sensor, in watts", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/watched": () => ({
        watched: [
          {
            entity_id: "sensor.power",
            enabled: true,
            min_steps: null,
            min_power: null,
            last_prompt: null,
          },
        ],
      }),
      "annotations/set_watched": () => ({ watched: [] }),
    });
    hass.states["sensor.power"] = {
      entity_id: "sensor.power",
      state: "450",
      attributes: {
        friendly_name: "House power",
        device_class: "power",
        unit_of_measurement: "W",
      },
    };
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(
      () => !!el.shadowRoot?.querySelector("input[type=number]"),
      "row"
    );
    const input =
      el.shadowRoot!.querySelector<HTMLInputElement>("input[type=number]")!;
    expect(input.placeholder).toBe("300");
    expect(input.getAttribute("aria-label")).toContain("Smallest appliance");
    input.value = "150";
    input.dispatchEvent(new Event("change"));
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => m.type === "annotations/set_watched"
        ),
      "set_watched"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/set_watched",
      entity_id: "sensor.power",
      min_power: 150,
    });
  });

  it("opens the integration's options with More options", async () => {
    const { hass } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => el._watched !== null, "loaded");
    await el.updateComplete;
    const push = vi
      .spyOn(window.history, "pushState")
      .mockImplementation(() => undefined);
    let changed = false;
    const onGo = () => (changed = true);
    window.addEventListener("location-changed", onGo);
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.more-options"
    )!.click();
    window.removeEventListener("location-changed", onGo);
    expect(push).toHaveBeenCalledWith(
      null,
      "",
      "/config/integrations/integration/annotations"
    );
    expect(changed).toBe(true);
    push.mockRestore();
  });

  it("turns starter guesses on, off by default", async () => {
    let options = { suggest_starters: false, detect: false };
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
      "annotations/options": () => ({ options }),
      "annotations/set_options": (msg) => {
        options = { ...options, ...(msg as Partial<typeof options>) };
        return { options };
      },
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => el._watched !== null, "loaded");
    await el.updateComplete;
    const box = el.shadowRoot!.querySelector<HTMLInputElement>(
      "input[name=suggest_starters]"
    )!;
    expect(box.checked).toBe(false);
    expect(el.shadowRoot!.textContent).toContain(
      "Also suggest common appliances (starter guesses)"
    );
    // Guesses from your own labels: on unless turned off.
    const guesses = el.shadowRoot!.querySelector<HTMLInputElement>(
      "input[name=guesses]"
    )!;
    expect(guesses.checked).toBe(true);
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    await until(() => el._options?.suggest_starters === true, "saved");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/set_options",
      suggest_starters: true,
    });
  });

  it("greys out each entity's Ask while prompts are off", async () => {
    const { hass } = fakeHass({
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
      "annotations/options": () => ({
        options: { detect: false, suggest_starters: false },
      }),
    });
    const el = document.createElement("annotations-settings") as HTMLElement & {
      updateComplete: Promise<unknown>;
    };
    (el as unknown as { hass: unknown }).hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".prompts-off"), "note");
    const ask = el.shadowRoot!.querySelector<HTMLInputElement>(
      'input[aria-label^="Ask about"]'
    )!;
    expect(ask.disabled).toBe(true);
  });

  it("picks the outdoor temperature and the degree-day base", async () => {
    let weather = {
      source: "auto",
      entity_id: "sensor.outdoor",
      detected: "sensor.outdoor",
      base: 65,
      base_set: false,
      unit: "°F",
      default_base: 65,
      candidates: ["sensor.outdoor", "weather.home"],
    };
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/watched": () => ({ watched: [] }),
      "annotations/weather": () => ({ weather }),
      "annotations/set_weather": (msg) => {
        weather = {
          ...weather,
          ...(msg.source ? { source: msg.source as string } : {}),
          ...(msg.source === "weather.home"
            ? { entity_id: "weather.home" }
            : {}),
          ...(typeof msg.base === "number"
            ? { base: msg.base, base_set: true }
            : {}),
        };
        return { weather };
      },
    });
    const el = document.createElement(
      "annotations-settings"
    ) as AnnotationsSettings;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".weather"), "weather");
    const root = el.shadowRoot!;
    const select = root.querySelector<HTMLSelectElement>(
      "select.weather-source"
    )!;
    expect(select.options[0].textContent!.trim()).toBe(
      "Automatic (sensor.outdoor)"
    );
    expect(root.querySelector(".weather-used")!.textContent).toMatch(
      /Using sensor.outdoor, from its hourly statistics/
    );
    select.value = "weather.home";
    select.dispatchEvent(new Event("change"));
    await until(
      () =>
        !!root
          .querySelector(".weather-used")
          ?.textContent?.includes("recorded history"),
      "weather entity"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/set_weather",
        source: "weather.home",
      })
    );
    const input = root.querySelector<HTMLInputElement>("input.weather-base")!;
    input.value = "60";
    input.dispatchEvent(new Event("change"));
    await until(() => !!root.querySelector("button.weather-default"), "base");
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({ type: "annotations/set_weather", base: 60 })
    );
  });
});
