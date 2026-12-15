import { afterEach, describe, expect, it } from "vitest";
import "./annotations-timeline";
import {
  findEntity,
  firstRunEntities,
  type AnnotationsTimeline,
} from "./annotations-timeline";
import type { AnnotationEditor } from "./annotation-editor";
import type { Annotation } from "../lib/types";
import { fakeHass, until } from "./test-hass";

const NOW = Date.now();
const SHOWER: Annotation = {
  id: "a1",
  start: NOW - 3_600_000,
  end: NOW - 3_000_000,
  label: "shower",
  note: "",
  tags: [],
  entity_ids: ["sensor.gas"],
  color: null,
};

async function mount(handlers = {}) {
  const { hass, sendMessagePromise } = fakeHass(handlers);
  const el = document.createElement(
    "annotations-timeline"
  ) as AnnotationsTimeline;
  el.hass = hass;
  document.body.appendChild(el);
  return { el, sendMessagePromise };
}

afterEach(() => document.body.replaceChildren());

describe("annotations-timeline", () => {
  it("puts a meter's period figures on their own line in a narrow card", () => {
    // A card in a dashboard column is narrow on a wide screen: the rule
    // follows the card's width, not the window's, or the figures are
    // squeezed into a column one word wide.
    const css = (
      customElements.get("annotations-timeline") as unknown as {
        styles: Array<{ cssText?: string }>;
      }
    ).styles
      .map((s) => s.cssText ?? "")
      .join("\n");
    expect(css).toMatch(
      /@container \(max-width: 480px\)\s*\{[^@]*\.row header \.period[^{]*\{[^}]*flex-basis: 100%/
    );
    expect(css).not.toMatch(/@media \(max-width: 480px\)/);
  });

  it("shows the card's hours_to_show", async () => {
    const { hass } = fakeHass();
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    el.entities = ["sensor.gas"];
    el.hours = 3;
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.range.to - el.range.from).toBe(3 * 3_600_000);
  });

  it("plots each entity that has annotations in view", async () => {
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    expect(el.rows()).toEqual(["sensor.gas"]);
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "history/history_during_period",
        entity_ids: ["sensor.gas"],
      })
    );
  });

  it("offers the Energy dashboard's meters when there is no chart", async () => {
    const { el } = await mount({
      "energy/get_prefs": () => ({
        energy_sources: [
          { type: "gas", stat_energy_from: "sensor.gas" },
          { type: "water", stat_energy_from: "sensor.water" },
        ],
      }),
    });
    await until(() => !el["_loading"], "loaded");
    await until(
      () =>
        !!el.shadowRoot
          ?.querySelector("button.show-energy")
          ?.textContent?.includes("(2)"),
      "Energy meters"
    );
    const show =
      el.shadowRoot!.querySelector<HTMLButtonElement>("button.show-energy")!;
    expect(show.textContent).toContain("Energy meters (2)");
    // No chart shown: the chip doesn't look selected.
    expect(show.classList.contains("primary")).toBe(false);
    expect(show.getAttribute("aria-pressed")).toBeNull();
    // No tip about charts while there are none.
    expect(el.shadowRoot!.querySelector(".hint")).toBeNull();
    show.click();
    await el.updateComplete;
    expect(el.rows().sort()).toEqual(["sensor.gas", "sensor.water"]);
    window.localStorage.clear();
  });

  it("counts an Energy meter that gets its state after the panel loaded", async () => {
    // Right after a restart: the gas meter has no state yet when the
    // Energy dashboard's meters are read; it is known a moment later.
    const { hass } = fakeHass({
      "energy/get_prefs": () => ({
        energy_sources: [
          { type: "gas", stat_energy_from: "sensor.gas" },
          { type: "water", stat_energy_from: "sensor.water" },
        ],
      }),
    });
    const gas = hass.states["sensor.gas"];
    const early = {
      ...hass,
      states: { "sensor.water": hass.states["sensor.water"] },
    } as typeof hass;
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = early;
    document.body.appendChild(el);
    const chip = () =>
      el.shadowRoot?.querySelector("button.show-energy")?.textContent ?? "";
    await until(() => chip().includes("(1)"), "one meter at first");
    el.hass = { ...early, states: { ...early.states, "sensor.gas": gas } };
    await until(() => chip().includes("(2)"), "gas joins");
    window.localStorage.clear();
  });

  it("picks meters, not money, for a first visit", () => {
    const { hass } = fakeHass();
    hass.states["sensor.cost"] = {
      entity_id: "sensor.cost",
      state: "3.2",
      attributes: { device_class: "monetary", state_class: "total" },
    } as never;
    expect(
      firstRunEntities(hass, ["sensor.cost", "sensor.gas", "sensor.nope"])
    ).toEqual(["sensor.gas"]);
  });

  it("keeps a chart when the period moves to a time with no annotations", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(() => el.rows().length === 1, "row");
    el.setRange({ from: NOW - 30 * 86_400_000, to: NOW - 29 * 86_400_000 });
    await el.updateComplete;
    expect(el.rows()).toEqual(["sensor.gas"]);
    // Another tab of the panel and back: a new timeline, the same charts.
    el.remove();
    const again = await mount();
    expect(again.el.rows()).toEqual(["sensor.gas"]);
  });

  it("never moves charts when annotations change elsewhere", async () => {
    let list: Annotation[] = [SHOWER];
    const { hass } = fakeHass({
      "annotations/list": () => ({ annotations: list }),
    });
    let changed: () => void = () => undefined;
    (
      hass.connection as unknown as { subscribeEvents: unknown }
    ).subscribeEvents = (cb: () => void) => {
      changed = cb;
      return Promise.resolve(() => undefined);
    };
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => el.rows().length === 1, "row");
    // Another device annotates the water, then deletes the shower.
    list = [SHOWER, { ...SHOWER, id: "a2", entity_ids: ["sensor.water"] }];
    changed();
    await until(
      () => el["_annotations"].some((a) => a.id === "a2"),
      "the new annotation"
    );
    expect(el.rows()).toEqual(["sensor.gas"]);
    list = [];
    changed();
    await until(() => !el["_annotations"].length, "the delete");
    expect(el.rows()).toEqual(["sensor.gas"]);
    // A reload (a new tab, the same browser): the same charts.
    el.remove();
    window.sessionStorage.clear();
    const again = await mount();
    expect(again.el.rows()).toEqual(["sensor.gas"]);
  });

  it("opens the editor from a drag and saves the annotation", async () => {
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
      "history/history_during_period": () => ({
        "sensor.gas": [
          { s: "1000", lu: (NOW - 7_200_000) / 1000 },
          { s: "1012", lu: (NOW - 1_200_000) / 1000 },
        ],
      }),
      "annotations/create": (msg: Record<string, unknown>) => ({
        annotation: { ...SHOWER, id: "new", label: msg.label },
      }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    const chart = el.shadowRoot!.querySelector("annotation-chart:not([lane])")!;
    chart.dispatchEvent(
      new CustomEvent("annotate", {
        detail: {
          entityId: "sensor.gas",
          start: NOW - 1_800_000,
          end: NOW - 600_000,
        },
        bubbles: true,
        composed: true,
      })
    );
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-editor"),
      "editor"
    );
    const editor = el.shadowRoot!.querySelector(
      "annotation-editor"
    ) as AnnotationEditor;
    await editor.updateComplete;
    const label =
      editor.shadowRoot!.querySelector<HTMLInputElement>("input[name=label]")!;
    label.value = "laundry";
    label.dispatchEvent(new Event("input"));
    await editor.save();
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/create",
        label: "laundry",
        entity_ids: ["sensor.gas"],
        start_ms: NOW - 1_800_000,
        end_ms: NOW - 600_000,
        amount: 12,
      })
    );
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-editor[hidden]"),
      "closed"
    );
  });

  it("opens the editor under the chart it came from, and Escape closes it", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart"),
      "chart"
    );
    el.shadowRoot!.querySelector("annotation-chart")!.dispatchEvent(
      new CustomEvent("annotate", {
        detail: { entityId: "sensor.gas", start: NOW - 60_000, end: null },
        bubbles: true,
        composed: true,
      })
    );
    await until(
      () =>
        el.shadowRoot?.querySelector<HTMLElement>("annotation-editor")?.style
          .order === "1",
      "editor under the row"
    );
    const editor = el.shadowRoot!.querySelector(
      "annotation-editor"
    ) as AnnotationEditor;
    await editor.updateComplete;
    editor
      .shadowRoot!.querySelector("form")!
      .dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-editor[hidden]"),
      "closed"
    );
  });

  it("makes annotations and a new one reachable from the keyboard", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    const chart = el.shadowRoot!.querySelector("annotation-chart:not([lane])")!;
    await (chart as unknown as { updateComplete: Promise<unknown> })
      .updateComplete;
    const band = chart.shadowRoot!.querySelector<SVGElement>(".band")!;
    expect(band.getAttribute("tabindex")).toBe("0");
    expect(band.getAttribute("aria-label")).toMatch(/^Edit shower, /);
    band.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
    await until(() => el["_draft"]?.id === "a1", "editing the shower");
    el["_draft"] = null;
    // Without a pointer: + Add annotation, a moment now; the charted
    // entities are offered in the editor.
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.add-general"
    )!.click();
    await el.updateComplete;
    expect(el["_draft"]).toMatchObject({ entity_ids: [], end: null });
    const editor = el.shadowRoot!.querySelector(
      "annotation-editor"
    ) as AnnotationEditor;
    expect(editor.candidates).toContain("sensor.gas");
  });

  it("lets you remove an automatic row and add another entity", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      ".row:not(.general-row) header button.remove"
    )!.click();
    await el.updateComplete;
    expect(el.rows()).toEqual([]);
  });

  it("remembers the rows you added and keeps their order", async () => {
    // happy-dom under this Node has sessionStorage but no localStorage.
    Object.defineProperty(window, "localStorage", {
      value: window.sessionStorage,
      configurable: true,
    });
    window.localStorage.clear();
    const first = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(() => first.el.rows().length === 1, "row");
    first.el.addEntity("sensor.water");
    expect(first.el.rows()).toEqual(["sensor.gas", "sensor.water"]);
    document.body.replaceChildren();
    // Next visit: no annotations in view any more on the gas, one on the
    // water. The water row is still there, and the gas row comes back first.
    const next = await mount({
      "annotations/list": () => ({
        annotations: [{ ...SHOWER, entity_ids: ["sensor.water"] }],
      }),
    });
    await until(() => next.el.rows().includes("sensor.water"), "water row");
    next.el.addEntity("sensor.gas");
    expect(next.el.rows()).toEqual(["sensor.gas", "sensor.water"]);
    window.localStorage.clear();
  });

  it("doesn't open a band tapped as the save note goes", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await el.updateComplete;
    el["_savedGoneAt"] = Date.now();
    el["_onEdit"](
      new CustomEvent("edit-annotation", { detail: { annotation: SHOWER } })
    );
    await el.updateComplete;
    expect(el["_draft"]?.id).not.toBe(SHOWER.id);
  });

  it("names the faint past line as the Compare menu does", async () => {
    const { el } = await mount();
    await el.updateComplete;
    const now = Date.now();
    el["_day"]("today");
    el["_compare"] = { against: "previous" };
    el["_compared"] = {
      compare_start: now - 30 * 3_600_000,
      compare_end: now - 24 * 3_600_000,
    } as never;
    const name = el["_ghostName"]() as string;
    expect(name.startsWith("Yesterday, same time · ")).toBe(true);
    window.localStorage.clear();
  });

  it("has Bars | Total on each chart only, and sets them all from More", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    const root = el.shadowRoot!;
    await until(
      () => root.querySelectorAll(".row header .seg").length > 0,
      "Bars | Total"
    );
    expect(root.querySelector("nav .seg")).toBeNull();
    const all = root.querySelector<HTMLElement>("nav .more .all-totals")!;
    expect(all.textContent?.trim()).toBe("All meters as running totals");
    all.click();
    await el.updateComplete;
    for (const seg of root.querySelectorAll(".row header .seg"))
      expect(
        seg.querySelectorAll("button")[1].getAttribute("aria-pressed")
      ).toBe("true");
    window.localStorage.clear();
  });

  it("opens meters as bars, and remembers Total and a dismissed tip in this browser", async () => {
    const first = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    const seg = (el: HTMLElement) => [
      ...(el.shadowRoot?.querySelectorAll<HTMLButtonElement>(
        ".row header .seg button"
      ) ?? []),
    ];
    await until(() => seg(first.el).length > 0, "Bars | Total");
    const root = first.el.shadowRoot!;
    const [bars, total] = seg(first.el);
    expect(bars.textContent?.trim()).toBe("Bars");
    expect(bars.getAttribute("aria-pressed")).toBe("true");
    expect(total.getAttribute("aria-pressed")).toBe("false");
    expect(root.querySelector(".hint")).not.toBeNull();
    root.querySelector<HTMLButtonElement>(".hint button")!.click();
    total.click();
    await first.el.updateComplete;
    document.body.replaceChildren();
    // The next visit.
    const next = await mount();
    await until(() => seg(next.el).length > 0, "Bars | Total");
    expect(seg(next.el)[1].getAttribute("aria-pressed")).toBe("true");
    expect(next.el.shadowRoot!.querySelector(".hint")).toBeNull();
  });

  it("shows the annotation just saved, a general note, not another", async () => {
    const note = {
      ...SHOWER,
      id: "n1",
      label: "Furnace filter",
      start: SHOWER.start + 60_000,
      end: null,
      entity_ids: [],
    };
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER, note] }),
    });
    await el.updateComplete;
    el["_onSaved"](
      new CustomEvent("saved", {
        detail: { annotation: note, undo: null },
        cancelable: true,
      })
    );
    await el.updateComplete;
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      ".snackbar button"
    )!.click();
    await el.updateComplete;
    expect(el["_flash"]).toBe("n1");
    const lane = el.shadowRoot!.querySelector<
      HTMLElement & { flash: string | null }
    >("annotation-chart[lane]")!;
    expect(lane.flash).toBe("n1");
  });

  it("says an annotation was saved, with Show and Undo, and highlights it", async () => {
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    let undone = 0;
    const ev = new CustomEvent("saved", {
      detail: { annotation: SHOWER, undo: () => undone++ },
      cancelable: true,
    });
    el["_onSaved"](ev);
    await el.updateComplete;
    // The editor's own (Home Assistant) toast is not shown as well.
    expect(ev.defaultPrevented).toBe(true);
    const bar = el.shadowRoot!.querySelector(".snackbar")!;
    expect(bar.textContent).toMatch(/Saved “shower”/);
    expect(el["_flash"]).toBe("a1");
    const [show, undo] = bar.querySelectorAll("button");
    expect(show.textContent?.trim()).toBe("Show");
    undo.click();
    expect(undone).toBe(1);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".snackbar")).toBeNull();
  });

  it("adds an entity by its name, and says when there is none", async () => {
    const { hass } = fakeHass();
    expect(findEntity(hass, "sensor.gas")).toBe("sensor.gas");
    expect(findEntity(hass, "Water")).toBe("sensor.water");
    expect(findEntity(hass, "wat")).toBe("sensor.water");
    expect(findEntity(hass, "s")).toBeNull();
    const { el } = await mount();
    el["_adding"] = true;
    el.addEntity("gas");
    await el.updateComplete;
    expect(el.rows()).toContain("sensor.gas");
    el["_adding"] = true;
    el.addEntity("nothing like it");
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("[role=alert]")?.textContent).toMatch(
      /No sensor called “nothing like it”/
    );
  });

  it("draws the time axis unstretched, its end labels inside the edges", async () => {
    const { el } = await mount();
    await el.updateComplete;
    const lane = el.shadowRoot!.querySelector("svg.lane")!;
    expect(lane.getAttribute("preserveAspectRatio")).toBeNull();
    const anchors = [...lane.querySelectorAll("text.axis")].map((t) =>
      t.getAttribute("text-anchor")
    );
    // Every label inside the lane, none running into the next.
    const spans = () =>
      [...lane.querySelectorAll("text.axis")].map((t) => {
        const w = (t.textContent ?? "").length * 5.6;
        const x = Number(t.getAttribute("x"));
        const anchor = t.getAttribute("text-anchor");
        const l = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
        return [l, l + w];
      });
    const width = el["_laneWidth"] as number;
    for (const [l, r] of spans()) {
      expect(l).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(width);
    }
    expect(anchors.length).toBeGreaterThanOrEqual(3);
    // On a phone, fewer times so they don't run together.
    el["_laneWidth"] = 314;
    el.requestUpdate();
    await el.updateComplete;
    const phone = spans().sort((a, b) => a[0] - b[0]);
    expect(phone.length).toBeGreaterThanOrEqual(3);
    expect(phone.length).toBeLessThanOrEqual(6);
    phone.slice(1).forEach(([l], i) => expect(l).toBeGreaterThan(phone[i][1]));
  });

  it("uses fixed entities on a card", async () => {
    const { hass } = fakeHass();
    const el = document.createElement(
      "annotations-timeline"
    ) as AnnotationsTimeline;
    el.hass = hass;
    el.entities = ["sensor.gas"];
    document.body.appendChild(el);
    await until(
      () => !!el.shadowRoot?.querySelector("annotation-chart:not([lane])"),
      "chart"
    );
    // No "+ Add entity" on a card, but "+ Add annotation".
    expect(el.shadowRoot!.querySelector("input[list]")).toBeNull();
    expect(
      el.shadowRoot!.querySelector(".card-add .add-annotation")
    ).not.toBeNull();
  });
});

describe("unlabeled changes", () => {
  it("are off until asked for", async () => {
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    await until(() => el.rows().length === 1, "row");
    await el.updateComplete;
    expect(el["_showChanges"]).toBe(false);
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => m.type === "annotations/changes"
      )
    ).toBe(false);
  });

  it("draws a change with no label of yours quietly, its amount on hover", async () => {
    const change = {
      start_ms: NOW - 2_400_000,
      end_ms: NOW - 1_800_000,
      kind: "usage",
      amount: 12,
      suggestions: [
        // A starter guess, or one of yours learned from one example.
        {
          label: "furnace cycle",
          confidence: 0.9,
          examples: [],
          source: "typical",
        },
      ],
    };
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
      "annotations/changes": () => ({ changes: [change] }),
    });
    el["_showChanges"] = true;
    await until(() => el.rows().length === 1, "row");
    await el["_loadChanges"]();
    await el.updateComplete;
    const chart = el.shadowRoot!.querySelector("annotation-chart:not([lane])")!;
    await until(
      () => !!chart.shadowRoot?.querySelector("[data-change]"),
      "change"
    );
    expect(chart.shadowRoot!.querySelector(".change-label")).toBeNull();
    expect(
      chart
        .shadowRoot!.querySelector("[data-change]")!
        .getAttribute("aria-label")
    ).toMatch(/^What was this\? 12 ft³ · .+ · 10 min$/);
  });

  it("never shows the last period's changes as this one's", async () => {
    const H = 3_600_000;
    const small = (start: number) => ({
      start_ms: start,
      end_ms: start + 600_000,
      kind: "usage",
      amount: 1,
      background: true,
      suggestions: [],
    });
    let release: () => void = () => undefined;
    const late = new Promise<void>((r) => (release = r));
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
      "annotations/changes": async (m: { start_ms: number }) => {
        // The day's ask answers last, after the week's.
        if (m.start_ms > NOW - 48 * H) {
          await late;
          return { changes: [small(NOW - 2 * H)] };
        }
        return {
          changes: [
            small(NOW - 100 * H),
            small(NOW - 50 * H),
            small(NOW - 2 * H),
          ],
        };
      },
    });
    el["_showChanges"] = true;
    await until(() => el.rows().length === 1, "row");
    el.range = { from: NOW - 24 * H, to: NOW };
    const day = el["_loadChanges"]({ from: NOW - 36 * H, to: NOW });
    el.range = { from: NOW - 7 * 24 * H, to: NOW };
    // While the week's are coming, the day's aren't summarised as the week.
    expect(el["_changesOf"]("sensor.gas")).toEqual([]);
    await el["_loadChanges"]({ from: NOW - 10.5 * 24 * H, to: NOW });
    release();
    await day;
    expect(el["_changesOf"]("sensor.gas")).toHaveLength(3);
  });

  it("lists unlabeled changes that look like your labels, with Yes and No", async () => {
    const change = {
      start_ms: NOW - 2_400_000,
      end_ms: NOW - 1_800_000,
      kind: "usage",
      amount: 12,
      suggestions: [
        {
          label: "shower",
          confidence: 0.52,
          examples: ["a1"],
          source: "yours" as const,
          count: 3,
          likelihood: "maybe" as const,
          reason: "like your 3 showers: ~12 ft³, mornings",
        },
      ],
    };
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
      "annotations/changes": () => ({ changes: [change] }),
    });
    el["_showChanges"] = true;
    await until(() => el.rows().length === 1, "row");
    await el["_loadChanges"]();
    await el.updateComplete;
    const item = el.shadowRoot!.querySelector(".guess-list li")!;
    expect(item.textContent!.replace(/\s+/g, " ")).toMatch(
      /shower\? maybe · 52% like your 3 showers/
    );
    // Yes opens the editor with it filled in; nothing is saved yet.
    item.querySelector<HTMLButtonElement>("button.yes")!.click();
    await el.updateComplete;
    expect(el["_draft"]).toMatchObject({
      label: "shower",
      start: change.start_ms,
      entity_ids: ["sensor.gas"],
    });
    item.querySelector<HTMLButtonElement>("button.no")!.click();
    await until(
      () => !el.shadowRoot!.querySelector(".guess-list"),
      "gone from the list"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/reject_guess",
      entity_ids: ["sensor.gas"],
      start_ms: change.start_ms,
      label: "shower",
    });
  });

  it("draws them dashed and opens the editor with a guess when tapped", async () => {
    const change = {
      start_ms: NOW - 2_400_000,
      end_ms: NOW - 1_800_000,
      kind: "usage",
      amount: 12,
      suggestions: [
        {
          label: "shower",
          confidence: 0.8,
          examples: ["a1"],
          source: "yours",
          count: 3,
        },
      ],
    };
    const { el, sendMessagePromise } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER] }),
      "annotations/changes": () => ({ changes: [change] }),
      "annotations/suggest": () => ({
        suggestions: [
          {
            label: "shower",
            confidence: 0.8,
            examples: ["a1"],
            source: "yours",
            why: "like your shower",
          },
        ],
      }),
    });
    el["_showChanges"] = true;
    await until(() => el.rows().length === 1, "row");
    await el["_loadChanges"]();
    await el.updateComplete;
    const chart = el.shadowRoot!.querySelector("annotation-chart:not([lane])")!;
    await until(
      () => !!chart.shadowRoot?.querySelector("[data-change]"),
      "change"
    );
    // Your own label, learned from three of your showers: on the chart,
    // with how much and when on hover. Its long text would cross the
    // leader down to the shower just left of it, so it is written short.
    expect(chart.shadowRoot!.querySelector(".change-label")!.textContent).toBe(
      "shower?"
    );
    expect(
      chart.shadowRoot!.querySelector("[data-change] title")!.textContent
    ).toMatch(/^shower\? · 12 ft³/);
    chart
      .shadowRoot!.querySelector("[data-change]")!
      .dispatchEvent(new Event("click", { bubbles: true }));
    const editor = el.shadowRoot!.querySelector(
      "annotation-editor"
    ) as AnnotationEditor;
    await until(() => !!editor.shadowRoot?.querySelector(".guess"), "guesses");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/suggest",
      entity_id: "sensor.gas",
      start_ms: change.start_ms,
      end_ms: change.end_ms,
      amount: 12,
    });
    const row = editor.shadowRoot!.querySelector(".guess-row")!;
    expect(row.textContent!.replace(/\s+/g, " ").trim()).toMatch(
      /^shower\? likely · 80%/
    );
    const guess = row.querySelector<HTMLButtonElement>("button.yes")!;
    expect(guess.textContent!.trim()).toBe("Yes");
    guess.click();
    await editor.updateComplete;
    expect(
      editor.shadowRoot!.querySelector<HTMLInputElement>("input[name=label]")!
        .value
    ).toBe("shower");
  });
});

describe("annotation-editor", () => {
  it("offers Undo after saving a new annotation", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/create": () => ({ annotation: { ...SHOWER, id: "new" } }),
    });
    await import("./annotation-editor");
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.draft = { ...SHOWER, id: undefined, amount: null, parts: undefined };
    document.body.appendChild(editor);
    await editor.updateComplete;
    const toasts: { message: string; action?: { action: () => void } }[] = [];
    document.addEventListener("hass-notification", (e) =>
      toasts.push((e as CustomEvent).detail)
    );
    await editor.save();
    expect(toasts.map((t) => t.message)).toEqual(["Saved “shower”"]);
    toasts[0].action!.action();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => (m as { type: string }).type === "annotations/delete"
        ),
      "undo"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/delete",
      annotation_id: "new",
    });
  });

  it("edits and deletes an existing annotation", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/update": () => ({ annotation: SHOWER }),
    });
    await import("./annotation-editor");
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.draft = { ...SHOWER, amount: null, parts: undefined };
    document.body.appendChild(editor);
    await editor.updateComplete;
    const tags =
      editor.shadowRoot!.querySelector<HTMLInputElement>("input[name=tags]")!;
    tags.value = "bath, Bath, hot";
    tags.dispatchEvent(new Event("input"));
    await editor.save();
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "annotations/update",
        annotation_id: "a1",
        tags: ["bath", "hot"],
      })
    );
    // Deleted at once, with Undo in Home Assistant's toast.
    const toasts: { message: string; action?: { action: () => void } }[] = [];
    document.addEventListener("hass-notification", (e) =>
      toasts.push((e as CustomEvent).detail)
    );
    editor
      .shadowRoot!.querySelector<HTMLButtonElement>("button.delete")!
      .click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => (m as { type: string }).type === "annotations/delete"
        ),
      "delete"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/delete",
      annotation_id: "a1",
    });
    await until(() => toasts.length === 1, "toast");
    expect(toasts[0].message).toBe("Deleted “shower”");
    toasts[0].action!.action();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => (m as { type: string }).type === "annotations/create"
        ),
      "undo"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith(
      expect.objectContaining({ type: "annotations/create", label: "shower" })
    );
  });

  it("keeps typing in the label after Snap to change", async () => {
    const { hass } = fakeHass({
      "annotations/propose": () => ({
        spans: [{ start_ms: 1000, end_ms: 61_000, kind: "usage", amount: 18 }],
      }),
    });
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.draft = {
      start: 0,
      end: 120_000,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
    };
    document.body.appendChild(editor);
    await editor.updateComplete;
    const snap = [
      ...editor.shadowRoot!.querySelectorAll<HTMLButtonElement>("button"),
    ].find((b) => b.textContent!.includes("Snap"))!;
    snap.focus();
    await editor.snap();
    expect(editor.shadowRoot!.activeElement?.getAttribute("name")).toBe(
      "label"
    );
  });

  it("moves each chart's highlight with Snap and the ticked meters", async () => {
    const MIN = 60_000;
    const W0 = NOW - 60 * MIN;
    const G0 = W0 + 30_000;
    const water = { ...SHOWER, id: "a2", entity_ids: ["sensor.water"] };
    const { el } = await mount({
      "annotations/list": () => ({ annotations: [SHOWER, water] }),
      "annotations/propose": () => ({
        spans: [
          { start_ms: W0, end_ms: W0 + 11 * MIN, kind: "usage", amount: 20 },
        ],
      }),
      "annotations/parts": (msg: Record<string, unknown>) => ({
        parts: Object.fromEntries(
          (msg.entity_ids as string[]).map((id) => [
            id,
            id === "sensor.water"
              ? { amount: 20, start_ms: W0, end_ms: W0 + 11 * MIN }
              : { amount: 18, start_ms: G0, end_ms: G0 + 11 * MIN },
          ])
        ),
      }),
    });
    const chart = (id: string) =>
      el.shadowRoot!.querySelector(`annotation-chart[entity-id="${id}"]`) as
        | (HTMLElement & {
            highlight: {
              start: number;
              end: number | null;
              part?: { start: number; end: number | null } | null;
            } | null;
          })
        | null;
    await until(() => !!chart("sensor.water") && !!chart("sensor.gas"));
    const drag = { start: W0 - 15 * MIN, end: W0 + 35 * MIN };
    chart("sensor.water")!.dispatchEvent(
      new CustomEvent("annotate", {
        detail: { entityId: "sensor.water", ...drag },
      })
    );
    await until(() => !!chart("sensor.water")!.highlight, "the drag");
    expect(chart("sensor.water")!.highlight).toMatchObject(drag);
    expect(chart("sensor.gas")!.highlight).toBeNull();

    const editor = el.shadowRoot!.querySelector(
      "annotation-editor"
    ) as AnnotationEditor;
    await editor.snap();
    await until(
      () => chart("sensor.water")!.highlight?.start === W0,
      "the snapped span"
    );
    expect(chart("sensor.water")!.highlight).toMatchObject({
      start: W0,
      end: W0 + 11 * MIN,
    });

    const gas = () =>
      [
        ...editor.shadowRoot!.querySelectorAll<HTMLInputElement>(
          "fieldset.entities input[type=checkbox]"
        ),
      ].find((b) => b.parentElement!.textContent!.includes("Gas"))!;
    gas().checked = true;
    gas().dispatchEvent(new Event("change"));
    // One shared span on both charts: each meter is measured over it.
    await until(
      () => chart("sensor.gas")!.highlight?.start === W0,
      "the gas meter under the span"
    );
    expect(chart("sensor.gas")!.highlight).toMatchObject({
      start: chart("sensor.water")!.highlight!.start,
      end: chart("sensor.water")!.highlight!.end,
    });

    gas().checked = false;
    gas().dispatchEvent(new Event("change"));
    await until(() => chart("sensor.gas")!.highlight === null, "untick");
  });

  it("asks for a label before saving", async () => {
    const { hass, sendMessagePromise } = fakeHass();
    const editor = document.createElement(
      "annotation-editor"
    ) as AnnotationEditor;
    editor.hass = hass;
    editor.draft = {
      start: 0,
      end: null,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
    };
    document.body.appendChild(editor);
    await editor.updateComplete;
    await editor.save();
    await editor.updateComplete;
    expect(editor.shadowRoot!.textContent).toContain("Add a label first.");
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => m.type === "annotations/create"
      )
    ).toBe(false);
  });

  it("shows the history of a range it jumped to, however late the first load answers", async () => {
    const OLD = NOW - 5 * 24 * 3_600_000;
    let releaseFirst: () => void = () => undefined;
    const first = new Promise<void>((r) => (releaseFirst = r));
    let lists = 0;
    const { el } = await mount({
      "annotations/list": async () => {
        lists += 1;
        // The panel's first load (the last 24 h) answers last.
        if (lists === 1) await first;
        return {
          annotations:
            lists === 1 ? [] : [{ ...SHOWER, start: OLD, end: OLD + 600_000 }],
        };
      },
      "history/history_during_period": (msg: Record<string, unknown>) => ({
        "sensor.gas":
          Date.parse(msg.start_time as string) < OLD
            ? [
                { s: "1000", lu: (OLD - 600_000) / 1000 },
                { s: "1018", lu: (OLD + 600_000) / 1000 },
              ]
            : [],
      }),
    });
    await el.updateComplete;
    el.setRange({ from: OLD - 2 * 3_600_000, to: OLD + 2 * 3_600_000 });
    await until(
      () => (el["_history"]["sensor.gas"] ?? []).length === 2,
      "history"
    );
    releaseFirst();
    await new Promise((r) => setTimeout(r, 20));
    expect(el["_history"]["sensor.gas"]).toHaveLength(2);
    expect(el.rows()).toEqual(["sensor.gas"]);
  });
});
