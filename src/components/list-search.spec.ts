import { afterEach, describe, expect, it } from "vitest";
import "./annotations-list";
import type { AnnotationsList } from "./annotations-list";
import { matchesSearch, searchTerms } from "./annotations-list";
import type { Annotation } from "../lib/types";
import { fakeHass, until } from "./test-hass";

const H = 3_600_000;
const NOW = Date.now();
const item = (over: Partial<Annotation>): Annotation => ({
  id: "x",
  start: NOW - 2 * H,
  end: NOW - H,
  label: "",
  note: "",
  tags: [],
  entity_ids: [],
  color: null,
  ...over,
});
const PLUMBER = item({
  id: "p",
  label: "TEST- plumber fixed water heater",
  note: "Replaced the anode",
  entity_ids: ["sensor.water"],
});
const SHOWER = item({
  id: "s",
  label: "Shower",
  tags: ["hot water"],
  entity_ids: ["sensor.gas"],
});
const HOLIDAY = item({ id: "h", label: "On holiday", note: "Away all week" });

describe("List search", () => {
  afterEach(() => (document.body.innerHTML = ""));

  it("matches parts of words in label, note, tags and entities, any case", () => {
    const { hass } = fakeHass();
    const hits = (q: string) =>
      [PLUMBER, SHOWER, HOLIDAY]
        .filter((a) => matchesSearch(hass, a, searchTerms(q)))
        .map((a) => a.id);
    expect(hits("plumber")).toEqual(["p"]);
    expect(hits("PLUMB")).toEqual(["p"]);
    // "water": a label, a tag and an entity.
    expect(hits("water")).toEqual(["p", "s"]);
    // "gas": the entity's name and id.
    expect(hits("gas")).toEqual(["s"]);
    expect(hits("anode")).toEqual(["p"]);
    expect(hits("sensor.water")).toEqual(["p"]);
    expect(hits("away week")).toEqual(["h"]);
    expect(hits("general")).toEqual(["h"]);
    expect(hits("plumber gas")).toEqual([]);
  });

  it("filters as you type and highlights the matches", async () => {
    const { hass } = fakeHass({
      "annotations/list": () => ({ annotations: [PLUMBER, SHOWER, HOLIDAY] }),
    });
    const el = document.createElement("annotations-list") as AnnotationsList;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => el.shadowRoot!.querySelectorAll("li").length === 3);
    const box = el.shadowRoot!.querySelector<HTMLInputElement>("input.search")!;
    box.value = "Water";
    box.dispatchEvent(new Event("input"));
    await until(() => el.shadowRoot!.querySelectorAll("li").length === 2);
    const marks = [...el.shadowRoot!.querySelectorAll("mark")].map(
      (m) => m.textContent
    );
    expect(marks).toContain("water");
    expect(marks).toContain("Water");
  });

  it("opens a row from the keyboard, and names every field", async () => {
    const { hass } = fakeHass({
      "annotations/list": () => ({ annotations: [SHOWER] }),
    });
    const el = document.createElement("annotations-list") as AnnotationsList;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => el.shadowRoot!.querySelectorAll("li").length === 1);
    const row = el.shadowRoot!.querySelector<HTMLElement>("li [role=button]")!;
    expect(row.tabIndex).toBe(0);
    // Its name is its text, label first.
    expect(row.textContent!.trim().startsWith("Shower")).toBe(true);
    const opened: unknown[] = [];
    el.addEventListener("show-annotation", (e) =>
      opened.push((e as CustomEvent).detail.annotation.id)
    );
    row.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    row.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    row.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(opened).toEqual(["s", "s"]);
    const label = (sel: string) =>
      el.shadowRoot!.querySelector(sel)!.getAttribute("aria-label");
    expect(label("input.from")).toBe("From");
    expect(label("input.to")).toBe("To");
  });

  it("asks for a date range", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/list": () => ({ annotations: [] }),
    });
    const el = document.createElement("annotations-list") as AnnotationsList;
    el.hass = hass;
    document.body.appendChild(el);
    await el.updateComplete;
    const from = el.shadowRoot!.querySelector<HTMLInputElement>("input.from")!;
    from.value = "2026-12-01";
    from.dispatchEvent(new Event("change"));
    const to = el.shadowRoot!.querySelector<HTMLInputElement>("input.to")!;
    to.value = "2026-12-07";
    to.dispatchEvent(new Event("change"));
    await until(() =>
      sendMessagePromise.mock.calls.some(([m]) => {
        const msg = m as { start_ms?: number; end_ms?: number };
        return (
          msg.start_ms === new Date("2026-12-01T00:00").getTime() &&
          msg.end_ms === new Date("2026-12-08T00:00").getTime()
        );
      })
    );
  });
});
