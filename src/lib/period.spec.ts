import { afterEach, describe, expect, it, vi } from "vitest";
import {
  annotationUrl,
  deepLinkRange,
  parseDeepLink,
  parseViewHash,
  viewHash,
} from "./deeplink";
import {
  isLive,
  newMoment,
  periodName,
} from "../components/annotations-timeline";
import "../components/annotation-editor";
import type { AnnotationEditor } from "../components/annotation-editor";
import { fakeHass, until } from "../components/test-hass";

const H = 3_600_000;
const NOW = Date.UTC(2026, 11, 12, 15, 0, 34);

afterEach(() => document.body.replaceChildren());

describe("links", () => {
  it("opens on one annotation by id", () => {
    const link = parseDeepLink("?annotation=4f2a9c", NOW);
    expect(link?.annotation).toBe("4f2a9c");
    expect(parseDeepLink("?annotation=../x", NOW)).toBeNull();
    expect(annotationUrl("4f2a9c", "https://ha.local")).toBe(
      "https://ha.local/annotations?annotation=4f2a9c"
    );
  });

  it("ends a span to now at now, with no empty future", () => {
    const link = parseDeepLink("?entity=sensor.gas&start=-7d&end=now", NOW)!;
    const range = deepLinkRange(link, NOW)!;
    expect(range.to).toBe(NOW);
    expect(range.from).toBeLessThan(NOW - 7 * 24 * H);
    // A span in the past keeps room on both sides.
    const past = parseDeepLink("?entity=sensor.gas&start=-3h&end=-2h", NOW)!;
    expect(deepLinkRange(past, NOW)!.to).toBeGreaterThan(NOW - 2 * H);
  });
});

describe("the period", () => {
  it("names a rolling period as its button does", () => {
    expect(periodName(24 * H)).toBe("24 h");
    expect(periodName(6 * H)).toBe("6 h");
    expect(periodName(7 * 24 * H)).toBe("7 d");
  });

  it("rolls with now unless paged back", () => {
    expect(isLive({ from: NOW - 24 * H, to: NOW }, NOW)).toBe(true);
    expect(isLive({ from: NOW - 36 * H, to: NOW - 12 * H }, NOW)).toBe(false);
    // A rolling period is kept in the address as "the last 24 h".
    const hash = viewHash({
      range: { from: NOW - 24 * H, to: NOW },
      focus: null,
      last: 24 * H,
    });
    expect(hash).toBe(`#last=${24 * H}`);
    const later = NOW + 5 * H;
    expect(parseViewHash(hash, later).range).toEqual({
      from: later - 24 * H,
      to: later,
    });
  });

  it("starts a new annotation now, to the minute, when now is shown", () => {
    const minute = Date.UTC(2026, 11, 12, 15, 0, 0);
    expect(newMoment({ from: NOW - 24 * H, to: NOW - 30_000 }, NOW)).toBe(
      minute
    );
    // Paged back: at the end of the period shown.
    const back = { from: NOW - 48 * H, to: NOW - 24 * H };
    expect(newMoment(back, NOW)).toBe(back.to - (back.to % 60_000));
  });
});

describe("the editor", () => {
  it("copies a link to the annotation", async () => {
    const { hass } = fakeHass();
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const el = document.createElement("annotation-editor") as AnnotationEditor;
    el.hass = hass;
    el.draft = {
      id: "4f2a9c",
      start: NOW - H,
      end: null,
      label: "Plumber",
      note: "",
      tags: [],
      entity_ids: [],
    };
    document.body.appendChild(el);
    await el.updateComplete;
    (
      el.shadowRoot!.querySelector("button.copy-link") as HTMLButtonElement
    ).click();
    await until(() => writeText.mock.calls.length === 1, "copied");
    expect(writeText.mock.calls[0]).toEqual([
      `${window.location.origin}/annotations?annotation=4f2a9c`,
    ]);
  });

  it("measures a new span that came without an amount", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/parts": () => ({
        parts: {
          "sensor.gas": {
            amount: 18,
            start_ms: NOW - H,
            end_ms: NOW,
            together: false,
          },
        },
      }),
    });
    const el = document.createElement("annotation-editor") as AnnotationEditor;
    el.hass = hass;
    el.draft = {
      start: NOW - H,
      end: NOW,
      label: "",
      note: "",
      tags: [],
      entity_ids: ["sensor.gas"],
      amount: null,
    };
    document.body.appendChild(el);
    await until(
      () => (el.shadowRoot!.textContent ?? "").includes("≈18 ft³"),
      "≈ amount"
    );
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => (m as { type: string }).type === "annotations/parts"
      )
    ).toBe(true);
  });
});
