import { afterEach, describe, expect, it } from "vitest";
import "./panel";
import type { AnnotationsPanel } from "./panel";
import { fakeHass } from "./components/test-hass";

afterEach(() => document.body.replaceChildren());

async function mount(narrow: boolean) {
  const el = document.createElement("annotations-panel") as AnnotationsPanel;
  el.hass = fakeHass().hass;
  el.narrow = narrow;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

describe("annotations-panel", () => {
  it("has Home Assistant's menu button on a phone, to open the sidebar", async () => {
    const el = await mount(true);
    expect(
      el.shadowRoot!.querySelector("header ha-menu-button")
    ).not.toBeNull();
  });

  it("leaves it out where the sidebar is shown", async () => {
    const el = await mount(false);
    expect(el.shadowRoot!.querySelector("ha-menu-button")).toBeNull();
  });

  it("lists the tabs in the order of the jobs, as keyboard tabs", async () => {
    const el = await mount(false);
    const tabs = [...el.shadowRoot!.querySelectorAll("[role=tab]")];
    expect(tabs.map((t) => t.textContent!.trim())).toEqual([
      "Timeline",
      "List",
      "Totals",
      "Library",
      "What was that?",
      "Settings",
    ]);
    expect(tabs.map((t) => t.getAttribute("tabindex"))).toEqual([
      "0",
      "-1",
      "-1",
      "-1",
      "-1",
      "-1",
    ]);
    const panel = el.shadowRoot!.querySelector("[role=tabpanel]")!;
    expect(panel.getAttribute("aria-labelledby")).toBe("tab-timeline");
    tabs[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
    );
    await el.updateComplete;
    expect(el._tab).toBe("list");
    tabs[1].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })
    );
    await el.updateComplete;
    tabs[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })
    );
    await el.updateComplete;
    expect(el._tab).toBe("settings");
  });

  it("syncs with Data Points once when it opens", async () => {
    const { hass, sendMessagePromise } = fakeHass();
    const el = document.createElement("annotations-panel") as AnnotationsPanel;
    el.hass = hass;
    document.body.appendChild(el);
    await el.updateComplete;
    el.hass = { ...hass };
    await el.updateComplete;
    const syncs = sendMessagePromise.mock.calls.filter(
      ([m]) => m.type === "annotations/datapoints_sync"
    );
    expect(syncs).toHaveLength(1);
  });
});
