import { afterEach, describe, expect, it } from "vitest";
import "./panel";
import type { AnnotationsPanel } from "./panel";
import { fakeHass, until } from "./components/test-hass";

afterEach(() => document.body.replaceChildren());

async function mount(
  narrow: boolean,
  options = { detect: true, suggest_starters: false },
  pending: unknown[] = []
) {
  const el = document.createElement("annotations-panel") as AnnotationsPanel;
  el.hass = fakeHass({
    "annotations/options": () => ({ options }),
    "annotations/pending": () => ({ pending }),
  }).hass;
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
    await until(() => el._promptsOn === true, "options");
    await el.updateComplete;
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

  const tabNames = (el: AnnotationsPanel) =>
    [...el.shadowRoot!.querySelectorAll("[role=tab]")].map((t) =>
      t.textContent!.trim()
    );

  it('hides "What was that?" while prompts are off', async () => {
    const el = await mount(false, { detect: false, suggest_starters: false });
    await until(() => el._promptsOn === false, "options");
    await el.updateComplete;
    expect(tabNames(el)).toEqual([
      "Timeline",
      "List",
      "Totals",
      "Library",
      "Settings",
    ]);
    // ← from Timeline wraps to Settings, past no hidden tab.
    el.shadowRoot!.querySelector("[role=tab]")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })
    );
    await el.updateComplete;
    expect(el._tab).toBe("settings");
  });

  it("keeps the tab while prompts from before are still waiting", async () => {
    const el = await mount(false, { detect: false, suggest_starters: false }, [
      { id: "p1" },
    ]);
    await until(() => el._pending === 1, "pending");
    await el.updateComplete;
    expect(tabNames(el)[4]).toMatch(/^What was that\?\s+1$/);
  });

  it("shows the tab once Settings turns prompts on", async () => {
    const el = await mount(false, { detect: false, suggest_starters: false });
    await until(() => el._promptsOn === false, "options");
    el._tab = "settings";
    await el.updateComplete;
    el.shadowRoot!.querySelector("annotations-settings")!.dispatchEvent(
      new CustomEvent("options-changed", {
        detail: { detect: true, suggest_starters: false },
        bubbles: true,
        composed: true,
      })
    );
    await el.updateComplete;
    expect(tabNames(el)).toContain("What was that?");
  });
});
