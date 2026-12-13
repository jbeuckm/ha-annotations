import { afterEach, describe, expect, it } from "vitest";
import "./annotation-chart";
import { clampInside, type AnnotationChart } from "./annotation-chart";
import { bucketStarts, usageBuckets } from "../lib/timeline";
import type { Annotation } from "../lib/types";

const M = 60_000;
const H = 60 * M;

const shower: Annotation = {
  id: "s",
  start: 7 * H,
  end: 7 * H + 13 * M,
  label: "Shower",
  note: "",
  tags: [],
  entity_ids: ["sensor.gas"],
  color: null,
};

function gas(): AnnotationChart {
  const chart = document.createElement("annotation-chart") as AnnotationChart;
  chart.entityId = "sensor.gas";
  chart.unit = "ft³";
  chart.cumulative = true;
  chart.time = { language: "en-US", timeZone: "UTC", hour12: true };
  chart.range = { from: 0, to: 24 * H };
  chart.points = [
    [0, 100],
    [7 * H, 100],
    [7 * H + 5 * M, 108],
    [7 * H + 13 * M, 118],
  ];
  chart.annotations = [shower];
  return chart;
}

/** Pointer events at plot x positions (px from the plot's left). */
function pointer(chart: AnnotationChart) {
  const svg = chart.shadowRoot!.querySelector("svg")!;
  svg.getBoundingClientRect = () =>
    ({ left: 0, width: chart["_width"], top: 0, height: 122 }) as DOMRect;
  const plot = (chart["_width"] as number) - 44 - 28;
  const xAt = (ms: number) => 44 + (ms / (24 * H)) * plot;
  const band = chart.shadowRoot!.querySelector("[data-annotation]")!;
  return {
    svg,
    xAt,
    send(type: string, ms: number, on: Element = svg, touch = false) {
      on.dispatchEvent(
        new PointerEvent(type, {
          clientX: xAt(ms),
          button: 0,
          bubbles: true,
          composed: true,
          pointerType: touch ? "touch" : "mouse",
        })
      );
    },
    band,
  };
}

function listen(chart: AnnotationChart) {
  const got: { annotate: unknown[]; edit: unknown[] } = {
    annotate: [],
    edit: [],
  };
  chart.addEventListener("annotate", (e) =>
    got.annotate.push((e as CustomEvent).detail)
  );
  chart.addEventListener("edit-annotation", (e) =>
    got.edit.push((e as CustomEvent).detail)
  );
  return got;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("pressing on an annotation band", () => {
  it("starts a new annotation when the press drags", async () => {
    const chart = gas();
    document.body.appendChild(chart);
    await chart.updateComplete;
    const got = listen(chart);
    const p = pointer(chart);
    p.send("pointerdown", 7 * H + 2 * M, p.band);
    p.send("pointermove", 9 * H);
    p.send("pointerup", 9 * H);
    expect(got.edit).toEqual([]);
    expect(got.annotate).toHaveLength(1);
    const detail = got.annotate[0] as { start: number; end: number };
    expect(detail.end).toBeGreaterThan(detail.start);
  });

  it("opens the annotation on a tap without moving", async () => {
    const chart = gas();
    document.body.appendChild(chart);
    await chart.updateComplete;
    const got = listen(chart);
    const p = pointer(chart);
    p.send("pointerdown", 7 * H + 2 * M, p.band);
    p.send("pointerup", 7 * H + 2 * M, p.band);
    expect(got.annotate).toEqual([]);
    expect(got.edit).toEqual([{ annotation: shower }]);
  });

  it("opens the annotation on a tap on its line, not only its band", async () => {
    const chart = gas();
    document.body.appendChild(chart);
    await chart.updateComplete;
    const got = listen(chart);
    const p = pointer(chart);
    const line = chart.shadowRoot!.querySelector("path.line")!;
    p.send("pointerdown", 7 * H + 6 * M, line, true);
    p.send("pointerup", 7 * H + 6 * M, line, true);
    expect(got.annotate).toEqual([]);
    expect(got.edit).toEqual([{ annotation: shower }]);
  });

  it("still notes a moment on a tap away from any annotation", async () => {
    const chart = gas();
    document.body.appendChild(chart);
    await chart.updateComplete;
    const got = listen(chart);
    const p = pointer(chart);
    p.send("pointerdown", 15 * H);
    p.send("pointerup", 15 * H);
    expect(got.edit).toEqual([]);
    expect(got.annotate).toHaveLength(1);
  });

  it("opens nothing when a finger lifts after press-and-hold", async () => {
    const chart = gas();
    document.body.appendChild(chart);
    await chart.updateComplete;
    const got = listen(chart);
    const p = pointer(chart);
    p.send("pointerdown", 7 * H + 2 * M, p.band, true);
    await new Promise((r) => setTimeout(r, 500));
    await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector(".readout")).not.toBeNull();
    p.send("pointerup", 7 * H + 2 * M, p.band, true);
    p.band.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
    expect(got.edit).toEqual([]);
    expect(got.annotate).toEqual([]);
  });
});

describe("the readout", () => {
  it("is kept inside the chart", () => {
    const box = document.createElement("div");
    Object.defineProperty(box, "offsetWidth", { value: 200 });
    box.style.right = "300px";
    clampInside(box, 390);
    expect(box.style.left).toBe("0px");
    box.style.left = "300px";
    clampInside(box, 390);
    expect(box.style.left).toBe("190px");
  });

  it("gives times their day over a multi-day period, and says since when", async () => {
    const chart = gas();
    chart.range = { from: 0, to: 7 * 24 * H };
    document.body.appendChild(chart);
    await chart.updateComplete;
    const p = pointer(chart);
    p.svg.dispatchEvent(
      new PointerEvent("pointermove", {
        clientX:
          44 + ((7 * H + 6 * M) / (7 * 24 * H)) * (chart["_width"] - 44 - 28),
        pointerType: "mouse",
      })
    );
    await chart.updateComplete;
    const text = chart.shadowRoot!.querySelector(".readout")!.textContent!;
    expect(text).toContain("Shower · Thu 7:00–7:13 AM · 13 min");
    expect(text).toContain("since Thu 12:00 AM");
  });

  it("shows an amount measured for a span saved without one as ≈", async () => {
    const chart = gas();
    chart.annotations = [{ ...shower, estimated: { "sensor.gas": 18 } }];
    document.body.appendChild(chart);
    await chart.updateComplete;
    const label = chart.shadowRoot!.querySelector("text.band-label")!;
    expect(label.textContent).toContain("≈18 ft³");
  });
});

describe("the per hour view", () => {
  it("sums a meter's increases per hour, not counting a reset", () => {
    const range = { from: 0, to: 3 * H };
    const { starts, size } = bucketStarts(range, () => []);
    const buckets = usageBuckets(
      [
        [0, 100],
        [10 * M, 102],
        [70 * M, 120],
        [80 * M, 0],
        [130 * M, 4],
      ],
      range,
      starts,
      size
    );
    expect(buckets.map((b) => b.amount)).toEqual([2, 18, 4]);
  });

  it("draws bars and reads out the hour's usage", async () => {
    const chart = gas();
    chart.rate = true;
    document.body.appendChild(chart);
    await chart.updateComplete;
    expect(chart.shadowRoot!.querySelectorAll("rect.bar").length).toBe(1);
  });
});

describe("a finger on a phone", () => {
  it("selects with a drag of about one hour's bar, even from a band", async () => {
    const chart = gas();
    chart.style.width = "390px";
    document.body.appendChild(chart);
    await chart.updateComplete;
    const p = pointer(chart);
    const got = listen(chart);
    // ~12 px on a 390 px phone is about 40 minutes over a day.
    const px = (n: number) => (n / ((chart["_pw"] as number) || 1)) * 24 * H;
    const from = shower.start + 2 * M;
    p.send("pointerdown", from, p.band, true);
    p.send("pointermove", from + px(12), p.svg, true);
    p.send("pointerup", from + px(12), p.svg, true);
    expect(got.edit).toEqual([]);
    expect(got.annotate).toHaveLength(1);
    expect((got.annotate[0] as { end: number | null }).end).not.toBeNull();
  });

  it("opens a band only with a tap", async () => {
    const chart = gas();
    document.body.appendChild(chart);
    await chart.updateComplete;
    const p = pointer(chart);
    const got = listen(chart);
    const at = shower.start + 5 * M;
    p.send("pointerdown", at, p.band, true);
    p.send("pointerup", at, p.svg, true);
    expect(got.edit).toHaveLength(1);
  });
});
