import { afterEach, describe, expect, it } from "vitest";
import "./annotation-chart";
import type { AnnotationChart } from "./annotation-chart";
import type { Annotation } from "../lib/types";

const M = 60_000;
const H = 60 * M;

function chart(): AnnotationChart {
  const el = document.createElement("annotation-chart") as AnnotationChart;
  el.entityId = "sensor.gas";
  el.unit = "ft³";
  el.cumulative = true;
  el.time = { language: "en-US", timeZone: "UTC", hour12: true };
  el.range = { from: 0, to: 24 * H };
  el.points = [
    [0, 100],
    [7 * H, 100],
    [7 * H + 5 * M, 108],
    [7 * H + 13 * M, 118],
  ];
  return el;
}

async function mount(el: AnnotationChart) {
  document.body.appendChild(el);
  await el.updateComplete;
  const svg = el.shadowRoot!.querySelector("svg")!;
  svg.getBoundingClientRect = () =>
    ({
      left: 0,
      width: el["_width"],
      top: 0,
      height: el["_h"],
    }) as DOMRect;
  const plot = (el["_width"] as number) - 44 - 28;
  const xAt = (ms: number) =>
    44 + ((ms - el.range.from) / (el.range.to - el.range.from)) * plot;
  const events: Record<string, unknown[]> = {};
  for (const type of ["range-request", "edge-change", "annotate"])
    el.addEventListener(type, (e) =>
      (events[type] ??= []).push((e as CustomEvent).detail)
    );
  const send = (
    type: string,
    ms: number,
    opts: PointerEventInit & { on?: Element; y?: number } = {}
  ) =>
    (opts.on ?? svg).dispatchEvent(
      new PointerEvent(type, {
        clientX: xAt(ms),
        clientY: opts.y ?? 60,
        button: 0,
        bubbles: true,
        composed: true,
        pointerType: "mouse",
        ...opts,
      })
    );
  return { svg, xAt, events, send, plot };
}

afterEach(() => {
  document.body.innerHTML = "";
});

/** A wheel event with modifiers (happy-dom's WheelEvent drops them). */
function wheel(init: Partial<WheelEvent>): Event {
  const ev = new Event("wheel", { cancelable: true, bubbles: true });
  const all = {
    deltaX: 0,
    deltaY: 0,
    deltaMode: 0,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    clientX: 0,
    clientY: 0,
    ...init,
  };
  for (const [k, v] of Object.entries(all))
    Object.defineProperty(ev, k, { value: v });
  return ev;
}

describe("zooming and panning on a chart", () => {
  it("zooms around the pointer with Ctrl/⌘ + wheel", async () => {
    const el = chart();
    const { svg, xAt, events } = await mount(el);
    const ev = wheel({ deltaY: -200, ctrlKey: true, clientX: xAt(6 * H) });
    svg.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    const { range } = events["range-request"][0] as {
      range: { from: number; to: number };
    };
    expect(range.to - range.from).toBeLessThan(24 * H);
    // 6 am stays a quarter of the way across.
    expect((6 * H - range.from) / (range.to - range.from)).toBeCloseTo(0.25);
  });

  it("builds on the range it asked for when wheel steps come fast", async () => {
    const el = chart();
    const { svg, xAt, events } = await mount(el);
    for (let i = 0; i < 2; i++)
      svg.dispatchEvent(
        wheel({ deltaY: -200, metaKey: true, clientX: xAt(12 * H) })
      );
    const [a, b] = events["range-request"] as Array<{
      range: { from: number; to: number };
    }>;
    expect(b.range.to - b.range.from).toBeLessThan(a.range.to - a.range.from);
  });

  it("pans with Shift + wheel and leaves a plain wheel to the page", async () => {
    const el = chart();
    const { svg, events } = await mount(el);
    const plain = wheel({ deltaY: 100 });
    svg.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    svg.dispatchEvent(wheel({ deltaY: 100, shiftKey: true }));
    const { range } = events["range-request"][0] as {
      range: { from: number; to: number };
    };
    expect(range.to - range.from).toBe(24 * H);
    expect(range.from).toBeGreaterThan(0);
  });

  it("pans by dragging the time axis, and annotates nothing", async () => {
    const el = chart();
    const { send, events } = await mount(el);
    const axisY = 28 + el.plotHeight + 9;
    send("pointerdown", 12 * H, { y: axisY });
    send("pointermove", 10 * H, { y: axisY });
    send("pointerup", 10 * H, { y: axisY });
    const last = (
      events["range-request"] as Array<{ range: { from: number } }>
    ).pop()!;
    expect(last.range.from).toBeCloseTo(2 * H, -3);
    expect(events.annotate).toBeUndefined();
  });

  it("zooms with a two-finger pinch, and annotates nothing", async () => {
    const el = chart();
    const { send, events } = await mount(el);
    const touch = { pointerType: "touch" };
    send("pointerdown", 10 * H, { ...touch, pointerId: 1 });
    send("pointerdown", 14 * H, { ...touch, pointerId: 2 });
    send("pointermove", 8 * H, { ...touch, pointerId: 1 });
    send("pointermove", 16 * H, { ...touch, pointerId: 2 });
    send("pointerup", 8 * H, { ...touch, pointerId: 1 });
    send("pointerup", 16 * H, { ...touch, pointerId: 2 });
    const last = (
      events["range-request"] as Array<{ range: { from: number; to: number } }>
    ).pop()!;
    expect(last.range.to - last.range.from).toBeCloseTo(12 * H, -3);
    expect(events.annotate).toBeUndefined();
  });

  it("is taller with a taller plot, with more value labels", async () => {
    const el = chart();
    await mount(el);
    const short = el.shadowRoot!.querySelectorAll("text.value").length;
    el.plotHeight = 400;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("svg")!.style.height).toBe("440px");
    expect(
      el.shadowRoot!.querySelectorAll("text.value").length
    ).toBeGreaterThan(short);
  });

  it("draws each reading as a dot once zoomed in far enough", async () => {
    const el = chart();
    // A reading a minute all day: too many to dot over 24 hours.
    el.points = Array.from({ length: 24 * 60 }, (_, i): [number, number] => [
      i * M,
      100 + i,
    ]);
    await mount(el);
    expect(el.shadowRoot!.querySelectorAll("circle.dot").length).toBe(0);
    el.range = { from: 7 * H, to: 7 * H + 20 * M };
    await el.updateComplete;
    expect(el.shadowRoot!.querySelectorAll("circle.dot").length).toBe(21);
  });
});

const moment: Annotation = {
  id: "m",
  start: 9 * H,
  end: null,
  label: "Window open",
  note: "",
  tags: [],
  entity_ids: ["sensor.gas"],
  color: null,
};

describe("moments and short ranges", () => {
  it("draws a moment as a line and a diamond, not a box", async () => {
    const el = chart();
    el.annotations = [moment];
    await mount(el);
    const g = el.shadowRoot!.querySelector("g.moment")!;
    expect(g).not.toBeNull();
    expect(el.shadowRoot!.querySelector("rect.band")).toBeNull();
    expect(g.querySelector("line")).not.toBeNull();
    // Easy to hit: a wide transparent area round the thin line.
    expect(
      Number(g.querySelector("rect.moment-hit")!.getAttribute("width"))
    ).toBeGreaterThanOrEqual(24);
    // One time, no amount or length.
    expect(g.querySelector("title")!.textContent).toBe("Window open · 9:00 AM");
  });

  it("gives a very short range its length in its label", async () => {
    const el = chart();
    el.annotations = [
      { ...moment, id: "k", label: "Kettle", start: 9 * H, end: 9 * H + 3 * M },
    ];
    await mount(el);
    expect(el.shadowRoot!.querySelector("rect.band")).not.toBeNull();
    expect(
      el.shadowRoot!.querySelector("text.band-label")!.textContent
    ).toContain("3 min");
  });

  it("makes a moment from a shaky click, and a range from a real drag", async () => {
    const el = chart();
    const { send, events } = await mount(el);
    send("pointerdown", 12 * H);
    send("pointermove", 12 * H + 15 * M); // under 12 px, quickly
    send("pointerup", 12 * H + 15 * M);
    expect((events.annotate[0] as { end: number | null }).end).toBeNull();
    el["_pressAt"] = 0;
    send("pointerdown", 12 * H);
    el["_pressAt"] = Date.now() - 1000;
    send("pointermove", 13 * H);
    send("pointerup", 13 * H);
    expect((events.annotate[1] as { end: number | null }).end).not.toBeNull();
  });
});

describe("handles on the selection", () => {
  it("has a handle on each edge of a range, and one on a moment", async () => {
    const el = chart();
    el.highlight = { start: 7 * H, end: 8 * H };
    await mount(el);
    const grips = [...el.shadowRoot!.querySelectorAll("[data-grip]")].map((g) =>
      g.getAttribute("data-grip")
    );
    expect(grips).toEqual(["body", "start", "end"]);
    el.highlight = { start: 7 * H, end: null };
    await el.updateComplete;
    expect(
      [...el.shadowRoot!.querySelectorAll("[data-grip]")].map((g) =>
        g.getAttribute("data-grip")
      )
    ).toEqual(["at"]);
  });

  it("keeps both handles of a short span within reach, side by side", async () => {
    const el = chart();
    // 10 minutes of a day: a few px apart.
    el.highlight = { start: 7 * H, end: 7 * H + 10 * M };
    await mount(el);
    const [start, end] = [
      ...el.shadowRoot!.querySelectorAll<SVGRectElement>(".grip-hit"),
    ].map((r) => {
      const x = Number(r.getAttribute("x"));
      return [x, x + Number(r.getAttribute("width"))];
    });
    expect(start[1]).toBeLessThanOrEqual(end[0]);
    expect(start[1] - start[0]).toBeGreaterThanOrEqual(24);
    expect(end[1] - end[0]).toBeGreaterThanOrEqual(24);
  });

  it("drags an edge onto the nearest reading, live and then done", async () => {
    const el = chart();
    el.highlight = { start: 6 * H, end: 8 * H };
    const { send, events } = await mount(el);
    const start = el.shadowRoot!.querySelector('[data-grip="start"] rect')!;
    send("pointerdown", 6 * H, { on: start });
    send("pointermove", 7 * H + 6 * M);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".edge-tip")!.textContent).toContain(
      "7:05 AM"
    );
    send("pointerup", 7 * H + 6 * M);
    const spans = events["edge-change"] as Array<{
      start: number;
      end: number;
      done: boolean;
    }>;
    expect(spans[0]).toEqual({ start: 7 * H + 5 * M, end: 8 * H, done: false });
    expect(spans.at(-1)).toEqual({
      start: 7 * H + 5 * M,
      end: 8 * H,
      done: true,
    });
    expect(events.annotate).toBeUndefined();
  });

  it("puts the edge back on Escape", async () => {
    const el = chart();
    el.highlight = { start: 6 * H, end: 8 * H };
    const { send, events } = await mount(el);
    const end = el.shadowRoot!.querySelector('[data-grip="end"] rect')!;
    send("pointerdown", 8 * H, { on: end });
    send("pointermove", 10 * H);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    const spans = events["edge-change"] as Array<{ end: number }>;
    expect(spans.at(-1)).toMatchObject({ start: 6 * H, end: 8 * H });
  });

  it("moves an edge a reading at a time with the arrow keys", async () => {
    const el = chart();
    el.highlight = { start: 7 * H, end: 8 * H };
    const { events } = await mount(el);
    const start = el.shadowRoot!.querySelector('[data-grip="start"]')!;
    start.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
    );
    expect(events["edge-change"][0]).toEqual({
      start: 7 * H + 5 * M,
      end: 8 * H,
      done: true,
    });
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("[aria-live]")!.textContent).toContain(
      "7:05 AM to 8:00 AM"
    );
  });

  it("pulls a moment out into a range with Shift", async () => {
    const el = chart();
    el.highlight = { start: 9 * H, end: null };
    const { send, events } = await mount(el);
    const at = el.shadowRoot!.querySelector('[data-grip="at"] rect')!;
    send("pointerdown", 9 * H, { on: at, shiftKey: true });
    send("pointermove", 11 * H, { altKey: true });
    send("pointerup", 11 * H);
    expect((events["edge-change"] as unknown[]).at(-1)).toEqual({
      start: 9 * H,
      end: 11 * H,
      done: true,
    });
  });
});

describe("the edge time while dragging", () => {
  it("stays inside the chart at the right edge", async () => {
    const el = chart();
    el.highlight = { start: 6 * H, end: 23 * H };
    const { send } = await mount(el);
    const end = el.shadowRoot!.querySelector('[data-grip="end"] rect')!;
    send("pointerdown", 23 * H, { on: end });
    send("pointermove", 24 * H - M);
    await el.updateComplete;
    const tip = el.shadowRoot!.querySelector<HTMLElement>(".edge-tip")!;
    Object.defineProperty(tip, "offsetWidth", { value: 160 });
    el.requestUpdate();
    await el.updateComplete;
    expect(parseFloat(tip.style.left)).toBe(el["_width"] - 160);
    send("pointerup", 24 * H - M);
  });
});
