import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "./annotations-timeline";
import type { AnnotationsTimeline } from "./annotations-timeline";
import type { EntityPicker } from "./entity-picker";
import { fakeHass, until } from "./test-hass";
import { HEIGHTS_KEY } from "../lib/heights";

const H = 3_600_000;

async function mount(entities?: string[]) {
  const { hass, sendMessagePromise } = fakeHass({
    "annotations/watched": () => ({
      watched: [{ entity_id: "sensor.gas", enabled: true }],
    }),
  });
  const el = document.createElement(
    "annotations-timeline"
  ) as AnnotationsTimeline;
  el.hass = hass;
  if (entities) el.entities = entities;
  document.body.appendChild(el);
  await el.updateComplete;
  return { el, sendMessagePromise };
}

const charts = (el: AnnotationsTimeline) =>
  [...el.shadowRoot!.querySelectorAll("annotation-chart:not([lane])")] as Array<
    HTMLElement & { entityId: string; plotHeight: number }
  >;

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
});

describe("focus view and chart heights", () => {
  it("shows one entity tall, the others as strips, and comes back", async () => {
    const { el } = await mount();
    el.addEntities(["sensor.gas", "sensor.water"]);
    await until(() => charts(el).length === 2, "two charts");
    el.focusOn("sensor.gas");
    await el.updateComplete;
    expect(charts(el).map((c) => c.entityId)).toEqual(["sensor.gas"]);
    expect(charts(el)[0].plotHeight).toBeGreaterThan(200);
    expect(el.shadowRoot!.querySelectorAll(".strip")).toHaveLength(1);
    // The General lane stays.
    expect(
      el.shadowRoot!.querySelector("annotation-chart[lane]")
    ).not.toBeNull();
    (el.shadowRoot!.querySelector("button.back") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(charts(el)).toHaveLength(2);
  });

  it("remembers a chosen height per entity", async () => {
    const { el } = await mount();
    el.addEntities(["sensor.gas"]);
    await until(() => charts(el).length === 1, "chart");
    // The height menu (an icon), its sizes by name.
    const menu = el.shadowRoot!.querySelector("details.size")!;
    expect(menu.querySelector("summary")!.getAttribute("aria-label")).toBe(
      "Height of Gas"
    );
    const large = menu.querySelector<HTMLButtonElement>('[data-value="L"]')!;
    expect(large.textContent!.trim()).toBe("Large");
    large.click();
    await el.updateComplete;
    expect(charts(el)[0].plotHeight).toBe(240);
    expect(JSON.parse(window.localStorage.getItem(HEIGHTS_KEY)!)).toEqual({
      "sensor.gas": 240,
    });
    // The bar under it: arrow keys make it taller.
    const bar = el.shadowRoot!.querySelector(".resize") as HTMLElement;
    bar.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    await el.updateComplete;
    expect(charts(el)[0].plotHeight).toBe(260);
  });

  it("uses a card's chart_height unless one was chosen", async () => {
    window.localStorage.setItem(HEIGHTS_KEY, '{"sensor.water": 400}');
    const { el } = await mount(["sensor.gas", "sensor.water"]);
    el.chartHeight = 140;
    await until(() => charts(el).length === 2, "charts");
    await el.updateComplete;
    expect(charts(el).map((c) => c.plotHeight)).toEqual([140, 400]);
  });

  it("follows a chart's zoom or pan request", async () => {
    const { el } = await mount(["sensor.gas"]);
    await until(() => charts(el).length === 1, "chart");
    charts(el)[0].dispatchEvent(
      new CustomEvent("range-request", {
        detail: { range: { from: 0, to: H } },
        bubbles: true,
        composed: true,
      })
    );
    expect(el.range).toEqual({ from: 0, to: H });
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("button.reset")).not.toBeNull();
  });
});

describe("links and the URL", () => {
  it("opens a deep link focused, zoomed, with the editor filled in", async () => {
    const { el } = await mount();
    const now = Date.now();
    el.openLink({
      entity: "sensor.gas",
      start: now - H,
      end: now,
      create: true,
      label: "Shower",
      note: "",
      annotation: null,
    });
    await el.updateComplete;
    // A span to now: the period ends now, with no empty future.
    expect(el.range.from).toBe(now - H - 10 * 60_000);
    expect(el.range.to - now).toBeLessThan(1000);
    expect(charts(el).map((c) => c.entityId)).toEqual(["sensor.gas"]);
    const editor = el.shadowRoot!.querySelector("annotation-editor") as
      | (HTMLElement & { draft: { label: string; entity_ids: string[] } })
      | null;
    expect(editor!.draft).toMatchObject({
      label: "Shower",
      entity_ids: ["sensor.gas"],
      start: now - H,
      end: now,
    });
  });

  it("keeps the period and focus in the panel's hash, and reads it back", async () => {
    history.replaceState(null, "", "/annotations");
    const { el } = await mount();
    el.syncUrl = true;
    el.go({ from: 1000, to: 3_601_000 }, "sensor.gas");
    expect(location.hash).toBe("#from=1000&to=3601000&focus=sensor.gas");
    document.body.replaceChildren();
    const again = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    again.syncUrl = true;
    again.hass = fakeHass().hass;
    document.body.appendChild(again);
    expect(again.range).toEqual({ from: 1000, to: 3_601_000 });
    expect(again["_focus"]).toBe("sensor.gas");
    // Still so once drawn (the default 24 h doesn't replace it).
    await again.updateComplete;
    expect(again.range).toEqual({ from: 1000, to: 3_601_000 });
    history.replaceState(null, "", "/");
  });

  it("remembers the period chosen, Today included, in this browser", async () => {
    history.replaceState(null, "", "/annotations");
    const open = async () => {
      const el = document.createElement(
        "annotations-timeline"
      ) as AnnotationsTimeline;
      el.syncUrl = true;
      el.hass = fakeHass().hass;
      document.body.appendChild(el);
      await el.updateComplete;
      return el;
    };
    const pressed = (el: AnnotationsTimeline) =>
      [...el.shadowRoot!.querySelectorAll("nav button[aria-pressed=true]")].map(
        (b) => b.textContent!.trim()
      );
    const el = await open();
    el.shadowRoot!.querySelector<HTMLButtonElement>(".day-today")!.click();
    await el.updateComplete;
    expect(location.hash).toBe("#day=today");
    document.body.replaceChildren();
    // A reload: Today from the address.
    expect(pressed(await open())).toEqual(["Today"]);
    document.body.replaceChildren();
    // From the sidebar (no address): Today from this browser.
    history.replaceState(null, "", "/annotations");
    expect(pressed(await open())).toEqual(["Today"]);
    document.body.replaceChildren();
    history.replaceState(null, "", "/annotations");
    const next = await open();
    [...next.shadowRoot!.querySelectorAll<HTMLButtonElement>("nav button")]
      .find((b) => b.textContent!.trim() === "7 d")!
      .click();
    document.body.replaceChildren();
    history.replaceState(null, "", "/annotations");
    expect(pressed(await open())).toEqual(["7 d"]);
    history.replaceState(null, "", "/");
  });
});

describe("adding entities and views", () => {
  it("adds several picked entities at once, by keyboard", async () => {
    const { el } = await mount();
    (el.shadowRoot!.querySelector("button.add-entity") as HTMLElement).click();
    await el.updateComplete;
    const picker = el.shadowRoot!.querySelector(
      "annotations-entity-picker"
    ) as EntityPicker;
    await picker.updateComplete;
    const search = picker.shadowRoot!.querySelector(
      "input.search"
    ) as HTMLInputElement;
    const key = (k: string) =>
      search.dispatchEvent(new KeyboardEvent("keydown", { key: k }));
    key("ArrowDown");
    await picker.updateComplete;
    key(" ");
    key("ArrowDown");
    await picker.updateComplete;
    key(" ");
    await picker.updateComplete;
    expect(picker._ticked).toHaveLength(2);
    key("Enter");
    await el.updateComplete;
    expect(el.rows().sort()).toEqual(["sensor.gas", "sensor.water"]);
    expect(
      el.shadowRoot!.querySelector("annotations-entity-picker")
    ).toBeNull();
  });

  it("filters the picker by search and offers presets", async () => {
    const { el } = await mount();
    el["_adding"] = true;
    await el.updateComplete;
    const picker = el.shadowRoot!.querySelector(
      "annotations-entity-picker"
    ) as EntityPicker;
    await until(
      () => picker.shadowRoot!.querySelectorAll("button.preset").length === 2,
      "presets"
    );
    const presets = [
      ...picker.shadowRoot!.querySelectorAll("button.preset"),
    ].map((b) => b.textContent!.trim());
    // Gas is watched, but has no annotations: not "annotated".
    expect(presets.join()).not.toContain("with annotations");
    expect(presets).toContain("Meters (energy, power, gas, water) (2)");
    expect(presets).toContain("Watched entities (1)");
    const badges = [
      ...picker.shadowRoot!.querySelectorAll("li[role=option] .badge"),
    ].map((b) => b.textContent!.trim());
    expect(badges).not.toContain("annotated");
    picker._text = "wat";
    await picker.updateComplete;
    expect(picker.shadowRoot!.querySelectorAll("li[role=option]")).toHaveLength(
      1
    );
  });

  it("saves the charts as a named view and comes back to it", async () => {
    const { el } = await mount();
    el.addEntities(["sensor.water"]);
    el["_saveAsView"]("Utilities");
    await el.updateComplete;
    expect(el["_view"]).toBe("Utilities");
    el["_useView"](null);
    el.addEntities(["sensor.gas"]);
    expect(el.rows()).toContain("sensor.gas");
    document.body.replaceChildren();
    // The last view is remembered.
    const { el: next } = await mount();
    expect(next["_view"]).toBe(null);
    next["_useView"]("Utilities");
    expect(next.rows()).toEqual(["sensor.water"]);
    const again = await mount();
    expect(again.el["_view"]).toBe("Utilities");
  });

  it("changes the charts of a view without rewriting it until Save", async () => {
    const { el } = await mount();
    el.addEntities(["sensor.gas", "sensor.water"]);
    el["_saveAsView"]("Utilities");
    await el.updateComplete;
    // Hiding a chart leaves the saved view as it was.
    el["_removeEntity"]("sensor.water");
    await el.updateComplete;
    expect(el.rows()).toEqual(["sensor.gas"]);
    expect(el["_views"][0].rows).toHaveLength(2);
    expect(el.viewModified()).toBe(true);
    const note = el.shadowRoot!.querySelector(".view-modified");
    expect(note?.textContent).toContain("modified");
    // Revert brings it back …
    (note!.querySelector("button.revert-view") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.rows().sort()).toEqual(["sensor.gas", "sensor.water"]);
    expect(el.viewModified()).toBe(false);
    // … and Save keeps the change.
    el["_removeEntity"]("sensor.water");
    await el.updateComplete;
    (
      el.shadowRoot!.querySelector("button.save-view-changes") as HTMLElement
    ).click();
    await el.updateComplete;
    expect(el["_views"][0].rows).toEqual(["sensor.gas"]);
    expect(el.viewModified()).toBe(false);
  });

  it("clears every chart at once", async () => {
    const { el } = await mount();
    el.addEntities(["sensor.gas", "sensor.water"]);
    await until(() => charts(el).length === 2, "two charts");
    (
      el.shadowRoot!.querySelector("button.clear-charts") as HTMLButtonElement
    ).click();
    await el.updateComplete;
    // It asks first.
    expect(el.rows()).toHaveLength(2);
    (
      el.shadowRoot!.querySelector("button.confirm-clear") as HTMLButtonElement
    ).click();
    await el.updateComplete;
    expect(el.rows()).toEqual([]);
  });

  it("ticks a picker row wherever it is clicked", async () => {
    const { el } = await mount();
    el["_adding"] = true;
    await el.updateComplete;
    const picker = el.shadowRoot!.querySelector(
      "annotations-entity-picker"
    ) as EntityPicker;
    await picker.updateComplete;
    const row = picker.shadowRoot!.querySelector(
      "li[role=option] .sub"
    ) as HTMLElement;
    row.click();
    await picker.updateComplete;
    expect(picker._ticked).toHaveLength(1);
  });
});
