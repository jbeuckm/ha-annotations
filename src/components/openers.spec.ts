import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "./annotations-timeline";
import type { AnnotationsTimeline } from "./annotations-timeline";
import { fakeHass, until } from "./test-hass";
import { noteRecent } from "../lib/picker";
import { resetContext } from "../lib/entity-context";

const NOW = Date.now();

async function mount(
  handlers: Record<string, (m: Record<string, unknown>) => unknown> = {}
) {
  const { hass, sendMessagePromise } = fakeHass(handlers);
  hass.states["sensor.temp"] = {
    entity_id: "sensor.temp",
    state: "61",
    attributes: {
      friendly_name: "Basement temperature",
      unit_of_measurement: "°F",
    },
  } as never;
  const el = document.createElement(
    "annotations-timeline"
  ) as AnnotationsTimeline;
  el.hass = hass;
  document.body.appendChild(el);
  return { el, hass, sendMessagePromise };
}

const $ = (el: AnnotationsTimeline, sel: string) =>
  el.shadowRoot!.querySelector<HTMLButtonElement>(sel);

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetContext();
});
afterEach(() => document.body.replaceChildren());

describe("first visit", () => {
  it("offers Energy meters, Entities with annotations and Recent", async () => {
    const { el } = await mount();
    await until(
      () => !!$(el, ".first-run .show-energy")?.textContent?.includes("(2)"),
      "openers"
    );
    const labels = [
      ...el.shadowRoot!.querySelectorAll(".first-run .openers button"),
    ].map((b) => b.textContent!.replace(/\s+/g, " ").trim());
    expect(labels).toEqual([
      "Energy meters (2)",
      "Entities with annotations (0)",
      "Recent ▾",
      "Choose entities…",
    ]);
    // With nothing annotated or viewed yet, those two say so.
    expect($(el, ".open-annotated")!.disabled).toBe(true);
    expect($(el, ".open-recent")!.disabled).toBe(true);
  });

  it("opens every entity with annotations in one click", async () => {
    const { el } = await mount({
      "annotations/entities": () => ({
        entities: [
          { entity_id: "sensor.temp", count: 2, updated_ms: NOW - 1000 },
          { entity_id: "sensor.water", count: 1, updated_ms: NOW - 5000 },
          { entity_id: "sensor.gone", count: 1, updated_ms: NOW - 9000 },
        ],
        favourites: [],
      }),
    });
    await until(() => !$(el, ".open-annotated")?.disabled, "annotated");
    expect($(el, ".open-annotated")!.textContent).toContain("(2)");
    $(el, ".open-annotated")!.click();
    await el.updateComplete;
    expect(el.rows().sort()).toEqual(["sensor.temp", "sensor.water"]);
  });

  it("puts favourites first and opens them in one click", async () => {
    const { el } = await mount({
      "annotations/entities": () => ({
        entities: [],
        favourites: ["sensor.temp"],
      }),
    });
    await until(() => !!$(el, ".open-favourites"), "favourites");
    const first = el.shadowRoot!.querySelector(".first-run .openers button")!;
    expect(first.textContent).toContain("★ Favourites (1)");
    // What it is called out loud starts with the words shown.
    expect(first.getAttribute("title")).toMatch(/^★ Favourites \(1\): opens /);
    // Not filled in: nothing is shown yet, so nothing looks selected.
    expect(first.classList.contains("primary")).toBe(false);
    $(el, ".open-favourites")!.click();
    await el.updateComplete;
    expect(el.rows()).toEqual(["sensor.temp"]);
  });

  it("lists Recent newest first, viewed here or annotated anywhere", async () => {
    noteRecent(["sensor.gas"], undefined, NOW - 3 * 3_600_000);
    const { el } = await mount({
      "annotations/entities": () => ({
        entities: [
          { entity_id: "sensor.temp", count: 1, updated_ms: NOW - 60_000 },
        ],
        favourites: [],
      }),
    });
    await until(
      () => !el["_loading"] && $(el, ".open-recent")?.disabled === false,
      "recent"
    );
    $(el, ".open-recent")!.click();
    await el.updateComplete;
    const items = [...el.shadowRoot!.querySelectorAll(".recent-list li")].map(
      (li) => li.textContent!.replace(/\s+/g, " ").trim()
    );
    expect(items).toEqual([
      "Basement temperature annotated 1 min ago",
      "Gas viewed 3 h ago",
    ]);
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      ".recent-list button"
    )!.click();
    await el.updateComplete;
    expect(el.rows()).toEqual(["sensor.temp"]);
  });
});

describe("the openers beside + Add entity", () => {
  it("stay one click away once there are charts", async () => {
    const { el } = await mount({
      "annotations/entities": () => ({
        entities: [{ entity_id: "sensor.temp", count: 1, updated_ms: NOW }],
        favourites: ["sensor.water"],
      }),
    });
    await until(() => !!$(el, ".open-favourites"), "favourites");
    el.addEntities(["sensor.gas"]);
    await el.updateComplete;
    const bar = el.shadowRoot!.querySelector(".add .openers")!;
    expect(bar).not.toBeNull();
    expect(bar.querySelector(".open-annotated")!.textContent).toContain("(1)");
    (bar.querySelector(".open-favourites") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.rows()).toContain("sensor.water");
  });

  it("star each chart, saved on the server", async () => {
    const calls: unknown[] = [];
    const { el } = await mount({
      "annotations/set_favourites": (m) => {
        calls.push(m);
        return { favourites: ["sensor.gas"] };
      },
    });
    el.addEntities(["sensor.gas"]);
    await el.updateComplete;
    const star = el.shadowRoot!.querySelector("annotations-star")!;
    await (star as unknown as { updateComplete: Promise<unknown> })
      .updateComplete;
    const button = star.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
    expect(button.getAttribute("aria-pressed")).toBe("false");
    button.click();
    await until(() => calls.length === 1, "set_favourites");
    expect(calls[0]).toMatchObject({
      entity_id: "sensor.gas",
      favourite: true,
    });
    await until(
      () => button.getAttribute("aria-pressed") === "true",
      "starred"
    );
  });
});

describe("saved views on the server", () => {
  it("brings this browser's views in once, then keeps the server's", async () => {
    window.localStorage.setItem(
      "annotations.views",
      JSON.stringify([{ name: "Utilities", rows: ["sensor.gas"] }])
    );
    const stored: unknown[] = [];
    const { el } = await mount({
      "annotations/views": () => ({
        views: [{ name: "Basement", rows: ["sensor.temp"] }],
        stored: true,
      }),
      "annotations/set_views": (m) => {
        stored.push(m.views);
        return { views: m.views, stored: true };
      },
    });
    await until(() => stored.length === 1, "import");
    expect(stored[0]).toEqual([
      { name: "Basement", rows: ["sensor.temp"] },
      { name: "Utilities", rows: ["sensor.gas"] },
    ]);
    await until(() => el["_views"].length === 2, "views");
    // Imported once: another visit doesn't send them again.
    document.body.replaceChildren();
    const again = await mount({
      "annotations/views": () => ({
        views: [{ name: "Basement", rows: ["sensor.temp"] }],
        stored: true,
      }),
      "annotations/set_views": (m) => {
        stored.push(m.views);
        return m;
      },
    });
    await until(() => again.el["_views"].length === 1, "server views");
    expect(stored).toHaveLength(1);
    // The browser keeps a copy as a fallback.
    expect(
      JSON.parse(window.localStorage.getItem("annotations.views")!)
    ).toEqual([{ name: "Basement", rows: ["sensor.temp"] }]);
  });

  it("saves a new view on the server", async () => {
    const stored: unknown[] = [];
    const { el } = await mount({
      "annotations/views": () => ({ views: [], stored: false }),
      "annotations/set_views": (m) => {
        stored.push(m.views);
        return { views: m.views, stored: true };
      },
    });
    el.addEntities(["sensor.water"]);
    el["_saveAsView"]("Utilities");
    await until(() => stored.length === 1, "saved");
    expect(stored[0]).toEqual([{ name: "Utilities", rows: ["sensor.water"] }]);
  });
});
