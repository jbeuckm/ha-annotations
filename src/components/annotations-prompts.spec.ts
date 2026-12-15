import { afterEach, describe, expect, it } from "vitest";
import "./annotations-prompts";
import type { AnnotationsPrompts } from "./annotations-prompts";
import type { PendingChange } from "../lib/types";
import { fakeHass, until } from "./test-hass";

const ITEM: PendingChange = {
  id: "p1",
  entity_id: "sensor.gas",
  start: 0,
  end: 720_000,
  kind: "usage",
  amount: 12,
  description: "12 ft³ on Gas, 10:06–10:18",
  suggestions: [{ label: "shower", confidence: 0.82, examples: ["a1"] }],
  labels: ["shower", "laundry"],
};

async function mount() {
  const { hass, sendMessagePromise } = fakeHass({
    "annotations/pending": () => ({ pending: [ITEM] }),
  });
  const el = document.createElement(
    "annotations-prompts"
  ) as AnnotationsPrompts;
  el.hass = hass;
  document.body.appendChild(el);
  await until(() => !!el.shadowRoot?.querySelector(".item"), "item");
  return { el, sendMessagePromise };
}

afterEach(() => document.body.replaceChildren());

describe("annotations-prompts", () => {
  it("shows the change, the best guesses and quick labels", async () => {
    const { el } = await mount();
    const text = (el.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("12 ft³ on Gas, 10:06–10:18");
    expect(text).toContain("Looks like: shower (82%)");
    const chips = [...el.shadowRoot!.querySelectorAll("button.chip")].map((b) =>
      b.textContent?.trim()
    );
    expect(chips).toEqual(["shower", "laundry"]);
  });

  it("answers with a chip or typed text", async () => {
    const { el, sendMessagePromise } = await mount();
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.chip")!.click();
    await until(() => !el.shadowRoot!.querySelector(".item"), "answered");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/answer",
      pending_id: "p1",
      label: "shower",
    });
  });

  it("dismisses without saving", async () => {
    const { el, sendMessagePromise } = await mount();
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.dismiss")!.click();
    await until(() => !el.shadowRoot!.querySelector(".item"), "dismissed");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/dismiss",
      pending_id: "p1",
    });
    expect(
      sendMessagePromise.mock.calls.some(
        ([m]) => m.type === "annotations/answer"
      )
    ).toBe(false);
  });

  it("writes the time in the user's 12/24 h, like the charts", async () => {
    const { hass } = fakeHass({
      "annotations/pending": () => ({
        pending: [
          {
            ...ITEM,
            start: 19 * 3_600_000 + 56 * 60_000,
            end: 20 * 3_600_000 + 5 * 60_000,
            what: "12 ft³ on Gas",
          },
        ],
      }),
    });
    hass.locale = { language: "en-US", time_format: "12", time_zone: "server" };
    hass.config = { time_zone: "UTC" };
    const el = document.createElement(
      "annotations-prompts"
    ) as AnnotationsPrompts;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".item"), "item");
    expect(el.shadowRoot!.querySelector(".what")!.textContent).toBe(
      "12 ft³ on Gas · Thu, Jan 1, 1970, 7:56–8:05 PM"
    );
  });

  it("explains that it is off instead of listing prompts", async () => {
    const { hass, sendMessagePromise } = fakeHass({
      "annotations/options": () => ({
        options: { detect: false, suggest_starters: false },
      }),
      "annotations/set_options": () => ({
        options: { detect: true, suggest_starters: false },
      }),
    });
    const el = document.createElement(
      "annotations-prompts"
    ) as AnnotationsPrompts;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".off"), "off");
    expect(el.shadowRoot!.textContent).toContain("is off");
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.turn-on")!.click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => (m as { type: string }).type === "annotations/set_options"
        ),
      "turned on"
    );
  });
});

describe("annotations-prompts groups", () => {
  const H = 3_600_000;
  const cycles: PendingChange[] = [0, 1, 2].map((i) => ({
    ...ITEM,
    id: `c${i}`,
    start: i * H,
    end: i * H + 600_000,
    amount: 6,
    what: "6 ft³ on Gas",
    suggestions: [{ label: "furnace", confidence: 0.7, examples: ["a1"] }],
    labels: ["furnace"],
  }));
  const GROUP = {
    id: "g1",
    count: 3,
    item_ids: ["c0", "c1", "c2"],
    entity_ids: ["sensor.gas"],
    start: 0,
    end: 2 * H + 600_000,
    amounts: { "sensor.gas": 18 },
    units: { "sensor.gas": "ft³" },
    period: "overnight",
    title: "3 similar cycles overnight · Gas",
    cost: { total: 0.21, currency: "USD", priced: 3 },
    guess: "furnace",
  };

  async function mountGroup() {
    let pending = [...cycles];
    const { hass, sendMessagePromise } = fakeHass({
      // As the server does: a group's id is its members', so it changes
      // once one is answered; one left is no group.
      "annotations/pending": () => {
        const ids = pending.map((p) => p.id);
        return {
          pending,
          groups:
            ids.length > 1
              ? [
                  {
                    ...GROUP,
                    id: ids.join("+"),
                    count: ids.length,
                    item_ids: ids,
                  },
                ]
              : [],
        };
      },
      "annotations/answer": (m) => {
        pending = pending.filter((p) => p.id !== m.pending_id);
        return { annotation: { id: `a-${String(m.pending_id)}` } };
      },
      "annotations/answer_many": (m) => {
        const ids = m.pending_ids as string[];
        pending = pending.filter((p) => !ids.includes(p.id));
        return {
          annotations: ids.map((id) => ({ id: `a-${id}`, pending_id: id })),
          closed: ids,
        };
      },
      "annotations/undo_answers": () => {
        pending = [...cycles];
        return { reopened: cycles.map((c) => c.id) };
      },
    });
    hass.locale = { language: "en-US" };
    const el = document.createElement(
      "annotations-prompts"
    ) as AnnotationsPrompts;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".group"), "group");
    return { el, sendMessagePromise };
  }

  it("shows similar changes as one row with how many, when and the cost", async () => {
    const { el } = await mountGroup();
    const text = (el.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("3 similar cycles overnight · Gas");
    expect(text).toContain("18 ft³ in all · $0.21");
    // Folded: the single changes aren't listed until opened.
    expect(el.shadowRoot!.querySelectorAll(".item")).toHaveLength(0);
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.expand")!.click();
    await until(
      () => el.shadowRoot!.querySelectorAll(".members .item").length === 3,
      "opened"
    );
  });

  it("gives a power meter's energy, and says which meters only some touched", async () => {
    const members: PendingChange[] = [0, 1, 2].map((i) => ({
      ...ITEM,
      id: `m${i}`,
      kind: "together",
      start: i * H,
      end: i * H + 600_000,
      entity_ids: i === 0 ? ["sensor.gas", "sensor.power"] : ["sensor.gas"],
      what: "Gas 6 ft³ + power 0.5 kW changed together",
    }));
    const { hass } = fakeHass({
      "annotations/pending": () => ({
        pending: members,
        groups: [
          {
            ...GROUP,
            item_ids: ["m0", "m1", "m2"],
            entity_ids: ["sensor.gas", "sensor.power"],
            amounts: { "sensor.gas": 18, "sensor.power": 140 },
            units: { "sensor.gas": "ft³", "sensor.power": "W" },
          },
        ],
      }),
    });
    hass.states["sensor.power"] = {
      entity_id: "sensor.power",
      state: "500",
      attributes: { friendly_name: "House power", unit_of_measurement: "W" },
    } as never;
    hass.locale = { language: "en-US" };
    const el = document.createElement(
      "annotations-prompts"
    ) as AnnotationsPrompts;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".group"), "group");
    const when = el
      .shadowRoot!.querySelector(".group .when")!
      .textContent!.replace(/\s+/g, " ");
    expect(when).toContain(
      "Gas 18 ft³ in all · House power 0.14 kWh used, in 1 of 3 · $0.21"
    );
  });

  it("labels all of them with one tap, and Undo puts them back", async () => {
    const { el, sendMessagePromise } = await mountGroup();
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.label-all"
    )!.click();
    await until(() => !el.shadowRoot!.querySelector(".group"), "labelled");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/answer_many",
      pending_ids: ["c0", "c1", "c2"],
      label: "furnace",
    });
    const done = el.shadowRoot!.querySelector(".done")!;
    expect(done.textContent).toContain("3 labelled “furnace”");
    done.querySelector<HTMLButtonElement>("button.undo")!.click();
    await until(() => !!el.shadowRoot!.querySelector(".group"), "undone");
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/undo_answers",
      annotation_ids: ["a-c0", "a-c1", "a-c2"],
      pending_ids: ["c0", "c1", "c2"],
    });
  });

  it("takes labelled changes off at once, even if a late refresh still has them", async () => {
    // Each answer fires an event; a refresh that started before the last
    // one closed returns the old queue. The list and the count don't.
    const stale = { pending: [...cycles], groups: [GROUP] };
    let undone = false;
    const { hass } = fakeHass({
      "annotations/pending": () =>
        undone ? stale : { ...stale, groups: [{ ...GROUP, id: "g-stale" }] },
      "annotations/answer_many": (m) => ({
        annotations: (m.pending_ids as string[]).map((id) => ({
          id: `a-${id}`,
          pending_id: id,
        })),
        closed: m.pending_ids,
      }),
      "annotations/undo_answers": () => {
        undone = true;
        return { reopened: cycles.map((c) => c.id) };
      },
    });
    hass.locale = { language: "en-US" };
    const el = document.createElement(
      "annotations-prompts"
    ) as AnnotationsPrompts;
    const counts: number[] = [];
    el.addEventListener("pending-count", (e) =>
      counts.push((e as CustomEvent).detail.count)
    );
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector(".group"), "group");
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.label-all"
    )!.click();
    await until(() => counts.at(-1) === 0, "count drops");
    await el.refresh();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".group")).toBeNull();
    expect(el.shadowRoot!.querySelectorAll(".item")).toHaveLength(0);
    expect(counts.at(-1)).toBe(0);
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      ".done button.undo"
    )!.click();
    await until(() => !!el.shadowRoot!.querySelector(".group"), "back");
    expect(counts.at(-1)).toBe(3);
  });

  it("doesn't carry what was typed to the next change", async () => {
    const { el } = await mountGroup();
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.expand")!.click();
    await until(() => !!el.shadowRoot!.querySelector(".members .item"), "open");
    const input = el.shadowRoot!.querySelector<HTMLInputElement>(
      ".members .item input"
    )!;
    input.value = "furnace burn";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    await until(() => !!el.shadowRoot!.querySelector(".offer"), "offer");
    await until(
      () => el.shadowRoot!.querySelectorAll(".members .item").length === 2,
      "one fewer"
    );
    const left = [
      ...el.shadowRoot!.querySelectorAll<HTMLInputElement>(
        ".members .item input"
      ),
    ];
    expect(left.map((i) => i.value)).toEqual(["", ""]);
  });

  it("offers the others like it after labelling one", async () => {
    const { el, sendMessagePromise } = await mountGroup();
    el.shadowRoot!.querySelector<HTMLButtonElement>("button.expand")!.click();
    await until(() => !!el.shadowRoot!.querySelector(".members .item"), "open");
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      ".members .item button.chip"
    )!.click();
    await until(() => !!el.shadowRoot!.querySelector(".offer"), "offer");
    expect(
      el.shadowRoot!.querySelector(".offer")!.textContent!.replace(/\s+/g, " ")
    ).toContain("And the 2 others like it?");
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      "button.label-others"
    )!.click();
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => m.type === "annotations/answer_many"
        ),
      "all"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/answer_many",
      pending_ids: ["c1", "c2"],
      label: "furnace",
    });
  });
});
