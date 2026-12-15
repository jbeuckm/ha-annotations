import { afterEach, describe, expect, it } from "vitest";
import "./annotations-library";
import type { AnnotationsLibrary } from "./annotations-library";
import { carrierTotal } from "./annotation-editor";
import { meterText, totalText } from "./annotations-list";
import { pricedFromText } from "./annotations-totals";
import { fakeHass, until } from "./test-hass";
import { totalDiffText } from "../lib/compare";
import type { Annotation, Cost, Library, TotalsRow } from "../lib/types";

const T = Date.UTC(2026, 11, 9, 2, 0);
const H = 3_600_000;

const ev = (counted: boolean | undefined, value: number, id: string): Cost => ({
  cost: value,
  currency: "USD",
  source: "electricity:sensor.grid",
  via: "entity",
  counted,
  specific:
    id === "sensor.ev"
      ? { level: "device", depth: 1 }
      : { level: "house", depth: 0 },
  ...(id === "sensor.grid" ? { source_meter: true } : {}),
});

const CHARGE: Annotation = {
  id: "a1",
  start: T,
  end: T + 2 * H,
  label: "EV charge",
  note: "",
  tags: [],
  entity_ids: ["sensor.grid", "sensor.ev"],
  color: null,
  parts: {
    "sensor.grid": { amount: 28.5, start: null, end: null },
    "sensor.ev": { amount: 20.1, start: null, end: null },
  },
  costs: {
    "sensor.grid": ev(false, 8.55, "sensor.grid"),
    "sensor.ev": ev(true, 6.03, "sensor.ev"),
  },
  cost: { total: 6.03, currency: "USD", priced_by: ["sensor.ev"] },
};

function house() {
  const { hass, sendMessagePromise } = fakeHass({
    "annotations/library": () => ({ library: LIBRARY }),
    "annotations/set_price_meter": () => ({ price_meters: {} }),
  });
  hass.locale = { language: "en-US" };
  Object.assign(hass.states, {
    "sensor.grid": {
      entity_id: "sensor.grid",
      state: "100",
      attributes: {
        friendly_name: "Grid import",
        unit_of_measurement: "kWh",
        state_class: "total_increasing",
      },
    },
    "sensor.ev": {
      entity_id: "sensor.ev",
      state: "10",
      attributes: {
        friendly_name: "EV charger",
        unit_of_measurement: "kWh",
        state_class: "total_increasing",
      },
    },
  });
  return { hass, sendMessagePromise };
}

const LIBRARY: Library = {
  known: [
    {
      entity_id: "sensor.ev",
      label: "EV charge",
      count: 4,
      amount: { low: 18, median: 20, high: 22 },
      minutes: null,
      when: "nights",
      typical: "18–22 kWh",
      last: T,
      examples: ["a1"],
      forgotten: false,
      typical_cost: { cost: 6.2, currency: "USD", grid_price: true },
    },
    {
      entity_id: "sensor.grid",
      label: "EV charge",
      count: 4,
      amount: { low: 25, median: 28, high: 30 },
      minutes: null,
      when: "nights",
      typical: "25–30 kWh",
      last: T,
      examples: ["a1"],
      forgotten: false,
      priced_from: "sensor.ev",
    },
  ],
  starters: [],
  prices: [
    {
      label: "EV charge",
      meters: ["sensor.ev", "sensor.grid"],
      automatic: "sensor.ev",
      chosen: null,
    },
  ],
};

afterEach(() => document.body.replaceChildren());

describe("one event, one price", () => {
  it("counts only the meter that prices each carrier", () => {
    expect(carrierTotal(Object.values(CHARGE.costs!))).toBeCloseTo(6.03);
    // Without the server's marks, the most specific meter counts.
    const bare = Object.values(CHARGE.costs!).map((c) => ({
      ...c,
      counted: undefined,
    }));
    expect(carrierTotal(bare)).toBeCloseTo(6.03);
  });

  it("shows one price in the List and says where it is from", () => {
    const { hass } = house();
    expect(meterText(hass, CHARGE, "sensor.grid")).toBe("Grid import 28.5 kWh");
    expect(meterText(hass, CHARGE, "sensor.ev")).toBe(
      "EV charger 20.1 kWh · $6.03"
    );
    expect(totalText(hass, CHARGE)).toBe(" · $6.03 · priced from: EV charger");
  });

  it("says in Totals which meter priced a label", () => {
    const row = {
      key: "ev charge",
      count: 4,
      amounts: { "sensor.grid": 28.5, "sensor.ev": 20.1 },
      priced_by: { "sensor.ev": 3, "sensor.grid": 1 },
    } as unknown as TotalsRow;
    const name = (id: string) => (id === "sensor.ev" ? "EV charger" : "Grid");
    expect(pricedFromText(row, name)).toBe("priced from: EV charger 3, Grid 1");
    expect(
      pricedFromText({ ...row, priced_by: { "sensor.ev": 4 } }, name)
    ).toBe("priced from: EV charger");
    // Water and gas for a shower, each counted every time: no choice made.
    expect(
      pricedFromText(
        {
          ...row,
          amounts: { "sensor.water": 20, "sensor.gas": 3 },
          priced_by: { "sensor.water": 4, "sensor.gas": 4 },
        },
        name
      )
    ).toBe("");
    // One meter: nothing to say.
    expect(
      pricedFromText({ ...row, amounts: { "sensor.ev": 20.1 } }, name)
    ).toBe("");
  });

  it("compares the one price, naming its meter", () => {
    const text = totalDiffText(
      {
        now: 6.03,
        then: 4.5,
        currency: "USD",
        change: { abs: 1.53, pct: 34 },
        priced_by: ["sensor.ev"],
      },
      () => "EV charger",
      "en-US"
    );
    expect(text).toBe("$1.53 more (up 34%) · priced from: EV charger");
  });

  it("lets a label be priced from one of its meters in the Library", async () => {
    const { hass, sendMessagePromise } = house();
    const el = document.createElement(
      "annotations-library"
    ) as AnnotationsLibrary;
    el.hass = hass;
    document.body.appendChild(el);
    await until(() => !!el.shadowRoot?.querySelector("select.price-meter"), "");
    const text = (el.shadowRoot!.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Automatic (EV charger)");
    // The grid's row says where its price comes from, not a second price.
    expect(text).toContain("25–30 kWh · priced from EV charger");
    const select =
      el.shadowRoot!.querySelector<HTMLSelectElement>("select.price-meter")!;
    select.value = "sensor.grid";
    select.dispatchEvent(new Event("change"));
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) => m.type === "annotations/set_price_meter"
        ),
      "set"
    );
    expect(sendMessagePromise).toHaveBeenCalledWith({
      type: "annotations/set_price_meter",
      label: "EV charge",
      entity_id: "sensor.grid",
    });
    // Back to automatic.
    select.value = "";
    select.dispatchEvent(new Event("change"));
    await until(
      () =>
        sendMessagePromise.mock.calls.some(
          ([m]) =>
            m.type === "annotations/set_price_meter" && m.entity_id === null
        ),
      "auto"
    );
  });
});
