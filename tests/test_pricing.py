"""What an annotation cost, from the Energy dashboard's prices: a fixed
price, a price entity's recorded state at the annotation's time (seasonal
prices), a cost entity paired with its meter, a cost meter on the
annotation, unit conversion, no price, and several meters."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from custom_components.annotations import costs, manager
from custom_components.annotations.calendar_events import from_event, to_event
from custom_components.annotations.pricing import (
    amount_unit,
    convert,
    cost_of_increments,
    energy_sources,
    match_source,
    money,
    price_unit,
)

M = 60_000
H = 60 * M
DAY = 24 * H
T0 = int(datetime(2026, 6, 1, tzinfo=UTC).timestamp() * 1000)
SEPT = int(datetime(2026, 9, 1, tzinfo=UTC).timestamp() * 1000)

ATTRS = {
    "sensor.gas_meter": {
        "device_class": "gas",
        "state_class": "total_increasing",
        "unit_of_measurement": "ft³",
    },
    "sensor.water_meter": {
        "device_class": "water",
        "state_class": "total_increasing",
        "unit_of_measurement": "gal",
    },
    "sensor.house_energy": {
        "device_class": "energy",
        "state_class": "total_increasing",
        "unit_of_measurement": "kWh",
        # A Riemann sum of the house power.
        "source": "sensor.house_power",
    },
    "sensor.house_power": {"device_class": "power", "unit_of_measurement": "W"},
    "sensor.sauna_power": {"device_class": "power", "unit_of_measurement": "kW"},
    # A solar gateway's consumption: power, and not an Energy source.
    "sensor.gateway_power": {"device_class": "power", "unit_of_measurement": "W"},
    "sensor.solar": {
        "device_class": "energy",
        "state_class": "total_increasing",
        "unit_of_measurement": "kWh",
    },
    "sensor.grid_cost": {
        "device_class": "monetary",
        "state_class": "total_increasing",
        "unit_of_measurement": "USD",
    },
    "sensor.summer_price": {"unit_of_measurement": "USD/kWh"},
    "sensor.gas_price": {"unit_of_measurement": "USD/CCF"},
    "sensor.living_room": {"device_class": "temperature", "unit_of_measurement": "°F"},
}

PREFS = {
    "energy_sources": [
        {
            "type": "grid",
            "flow_from": [
                {
                    "stat_energy_from": "sensor.house_energy",
                    "stat_cost": None,
                    "entity_energy_price": "sensor.summer_price",
                    "number_energy_price": None,
                }
            ],
            "flow_to": [],
        },
        {
            "type": "gas",
            "stat_energy_from": "sensor.gas_meter",
            "stat_cost": None,
            "entity_energy_price": "sensor.gas_price",
            "number_energy_price": None,
        },
        {
            "type": "water",
            "stat_energy_from": "sensor.water_meter",
            "stat_cost": None,
            "entity_energy_price": None,
            # Per gallon: the meter's own unit.
            "number_energy_price": 0.0125,
        },
        {"type": "solar", "stat_energy_from": "sensor.solar"},
    ]
}

# A seasonal price: 0.12 $/kWh until September, then 0.18.
HISTORY = {
    "sensor.summer_price": [(float(T0 - DAY), 0.12), (float(SEPT), 0.18)],
    # $1.20 per CCF (100 ft³).
    "sensor.gas_price": [(float(T0 - DAY), 1.20)],
    "sensor.house_energy": [
        (float(T0 - DAY), 1000.0),
        (float(T0), 1000.0),
        (float(T0 + H), 1002.0),
        (float(T0 + 2 * H), 1004.0),
    ],
    "sensor.grid_cost": [
        (float(T0 - DAY), 300.0),
        (float(T0), 300.0),
        (float(T0 + H), 300.5),
        (float(T0 + 2 * H), 301.0),
    ],
}


@pytest.fixture
def home(monkeypatch):
    states = {
        e: SimpleNamespace(entity_id=e, attributes=a, name=e.split(".")[1])
        for e, a in ATTRS.items()
    }
    hass = SimpleNamespace(
        data={manager.DOMAIN: {}},
        states=SimpleNamespace(get=states.get, async_all=lambda: list(states.values())),
        config=SimpleNamespace(currency="USD"),
    )
    prefs = {"value": PREFS}
    fetched: list[str] = []

    async def points(_hass, entity_id, start, end):
        fetched.append(entity_id)
        start_ms, end_ms = start.timestamp() * 1000, end.timestamp() * 1000
        series = HISTORY.get(entity_id, [])
        before = [p for p in series if p[0] <= start_ms][-1:]
        return before + [p for p in series if start_ms < p[0] <= end_ms]

    async def get_prefs(_hass):
        return prefs["value"]

    monkeypatch.setattr(manager, "_async_points", points)
    monkeypatch.setattr(costs, "async_energy_prefs", get_prefs)
    monkeypatch.setattr(
        manager,
        "dt_util",
        SimpleNamespace(utc_from_timestamp=lambda s: datetime.fromtimestamp(s, UTC)),
    )
    return SimpleNamespace(hass=hass, prefs=prefs, fetched=fetched)


def annotation(entity_ids, amounts, start=T0, end=T0 + 20 * M, **extra):
    return {
        "id": extra.pop("id", "a1"),
        "label": "shower",
        "start": start,
        "end": end,
        "entity_ids": entity_ids,
        "amount": None,
        "parts": {
            e: {"amount": a, "start": None, "end": None}
            for e, a in zip(entity_ids, amounts, strict=True)
        },
        "updated": 1,
        **extra,
    }


def priced(home, *annotations):
    return asyncio.run(costs.async_with_costs(home.hass, list(annotations)))


# ── units ──────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("amount", "src", "dst", "want"),
    [
        (1500, "Wh", "kWh", 1.5),
        (2, "kWh", "Wh", 2000),
        (100, "ft³", "CCF", 1),
        (1, "m³", "ft³", 35.3147),
        (2, "CCF", "m³", 5.6634),
        (10, "gal", "L", 37.8541),
        (1000, "L", "gal", 264.172),
    ],
)
def it_converts_energy_and_volume_units(amount, src, dst, want):
    assert convert(amount, src, dst) == pytest.approx(want, rel=1e-4)


def it_does_not_convert_volume_to_energy():
    assert convert(10, "ft³", "kWh") is None


def it_takes_a_power_sensors_amount_as_energy():
    assert amount_unit(ATTRS["sensor.house_power"]) == "Wh"
    assert amount_unit(ATTRS["sensor.sauna_power"]) == "kWh"


def it_reads_the_price_unit_from_a_price_entity_or_the_meter():
    gas = energy_sources(PREFS)[1]
    assert price_unit(gas, ATTRS["sensor.gas_price"], ATTRS["sensor.gas_meter"]) == (
        "CCF"
    )
    water = energy_sources(PREFS)[2]
    assert price_unit(water, None, ATTRS["sensor.water_meter"]) == "gal"


def it_formats_money():
    assert money(0.2149, "USD") == "$0.21"
    assert money(1234.5, "EUR") == "€1,234.50"
    assert money(3, "SEK") == "3.00 SEK"


# ── matching a part to its Energy source ───────────────────────────────────


def it_lists_consumption_sources_only():
    sources = energy_sources(PREFS)
    assert [s["kind"] for s in sources] == ["electricity", "gas", "water"]


def it_matches_by_entity_id_device_or_meter():
    sources = energy_sources(PREFS)
    attrs = lambda e: ATTRS.get(e, {})  # noqa: E731
    devices = {"sensor.sauna_power": "dev1", "sensor.house_energy": "dev1"}
    found = lambda e: match_source(e, sources, attrs, devices.get)  # noqa: E731
    assert found("sensor.gas_meter")["kind"] == "gas"
    # The power sensor the kWh meter integrates.
    assert found("sensor.house_power")["kind"] == "electricity"
    # A power sensor on the same device as the kWh meter.
    assert found("sensor.sauna_power")["kind"] == "electricity"
    assert found("sensor.living_room") is None


# ── cost per annotation ────────────────────────────────────────────────────


def it_prices_at_a_fixed_price(home):
    [a] = priced(home, annotation(["sensor.water_meter"], [20]))
    assert a["costs"]["sensor.water_meter"]["cost"] == pytest.approx(0.25)
    assert a["costs"]["sensor.water_meter"]["via"] == "fixed"
    assert a["cost"] == {
        "total": pytest.approx(0.25),
        "currency": "USD",
        "priced_by": ["sensor.water_meter"],
    }


def it_prices_with_a_price_entity_converting_units(home):
    # 18 ft³ at $1.20 per CCF: $0.216.
    [a] = priced(home, annotation(["sensor.gas_meter"], [18]))
    assert a["costs"]["sensor.gas_meter"]["cost"] == pytest.approx(0.216)
    assert a["costs"]["sensor.gas_meter"]["via"] == "entity"


def it_uses_the_price_in_force_at_the_annotations_time(home):
    # 10.2 kWh of sauna (in Wh on a W sensor), in June and in September.
    june = annotation(["sensor.house_power"], [10_200], id="june")
    sept = annotation(
        ["sensor.house_power"], [10_200], start=SEPT + H, end=SEPT + 3 * H, id="sep"
    )
    a, b = priced(home, june, sept)
    assert a["costs"]["sensor.house_power"]["cost"] == pytest.approx(1.224)
    assert b["costs"]["sensor.house_power"]["cost"] == pytest.approx(1.836)


def it_prices_a_power_sensor_at_each_price_in_force_over_its_span(home, monkeypatch):
    # 1 kW from an hour before the price rises to an hour after: 1 kWh at
    # $0.12 and 1 kWh at $0.18, not 2 kWh at the price at the start.
    monkeypatch.setitem(HISTORY, "sensor.house_power", [(float(SEPT - 2 * H), 1000.0)])
    span = annotation(["sensor.house_power"], [2000], start=SEPT - H, end=SEPT + H)
    [a] = priced(home, span)
    cost = a["costs"]["sensor.house_power"]
    assert cost["cost"] == pytest.approx(0.30)
    assert cost["price"] == pytest.approx(0.15)
    # The editor's amounts not saved yet are priced the same way.
    found = asyncio.run(
        costs.async_price_items(
            home.hass,
            [
                {
                    "entity_id": "sensor.house_power",
                    "amount": 2000,
                    "start_ms": SEPT - H,
                    "end_ms": SEPT + H,
                }
            ],
        )
    )
    assert found["costs"][0]["cost"] == pytest.approx(0.30)


def it_keeps_the_price_at_the_start_when_the_use_cant_be_read(home, monkeypatch):
    async def broken(*_args, **_kw):
        raise ValueError("no history")

    monkeypatch.setattr(manager, "async_span_points", broken)
    span = annotation(["sensor.house_power"], [2000], start=SEPT - H, end=SEPT + H)
    [a] = priced(home, span)
    assert a["costs"]["sensor.house_power"]["cost"] == pytest.approx(2 * 0.12)


def it_prices_a_meters_readings_at_the_price_in_force_at_each(home, monkeypatch):
    # 1 kWh before the price rises and 3 kWh after.
    monkeypatch.setitem(
        HISTORY,
        "sensor.house_energy",
        [
            (float(SEPT - 2 * H), 2000.0),
            (float(SEPT - 30 * M), 2001.0),
            (float(SEPT + 30 * M), 2004.0),
        ],
    )
    span = annotation(["sensor.house_energy"], [4.0], start=SEPT - H, end=SEPT + H)
    [a] = priced(home, span)
    assert a["costs"]["sensor.house_energy"]["cost"] == pytest.approx(
        1 * 0.12 + 3 * 0.18
    )


def it_shows_nothing_when_no_price_applies(home):
    # A temperature, and a moment: no cost.
    temp = annotation(["sensor.living_room"], [2.5])
    moment = annotation(["sensor.gas_meter"], [18], end=None, id="m")
    a, b = priced(home, temp, moment)
    assert "costs" not in a and "cost" not in a
    assert "costs" not in b
    # Before the price entity's history, its earliest price, marked.
    early = annotation(["sensor.gas_meter"], [18], start=T0 - 3 * DAY, id="e")
    [c] = priced(home, early)
    gas = c["costs"]["sensor.gas_meter"]
    assert gas["cost"] == pytest.approx(0.216)
    assert (gas["approx"], gas["since"]) == ("earliest", T0 - DAY)


def it_shows_nothing_without_an_energy_dashboard(home):
    home.prefs["value"] = None
    [a] = priced(home, annotation(["sensor.gas_meter"], [18]))
    assert "cost" not in a


def it_prices_each_meter_and_totals_them(home):
    [a] = priced(home, annotation(["sensor.water_meter", "sensor.gas_meter"], [20, 18]))
    assert set(a["costs"]) == {"sensor.water_meter", "sensor.gas_meter"}
    assert a["cost"]["total"] == pytest.approx(0.25 + 0.216)


def it_counts_one_cost_per_source(home):
    # The sauna on its power sensor, its kWh meter and the grid cost meter:
    # one electricity cost, the cost meter's.
    [a] = priced(
        home,
        annotation(
            ["sensor.house_power", "sensor.house_energy", "sensor.grid_cost"],
            [10_200, 10.5, 1.75],
        ),
    )
    assert a["costs"]["sensor.grid_cost"]["via"] == "cost_meter"
    assert a["cost"]["total"] == pytest.approx(1.75)


def it_prices_a_cost_meter_as_its_own_amount(home):
    [a] = priced(home, annotation(["sensor.grid_cost"], [0.76]))
    assert a["costs"]["sensor.grid_cost"]["cost"] == pytest.approx(0.76)
    assert a["cost"]["currency"] == "USD"


def it_derives_a_price_from_a_cost_entity_and_its_meter(home):
    home.prefs["value"] = {
        "energy_sources": [
            {
                "type": "grid",
                "flow_from": [
                    {
                        "stat_energy_from": "sensor.house_energy",
                        "stat_cost": "sensor.grid_cost",
                        "entity_energy_price": None,
                        "number_energy_price": None,
                    }
                ],
            }
        ]
    }
    # $0.50 per 2 kWh over the hour: $0.25/kWh; 3 kWh is $0.75.
    span = annotation(["sensor.house_power"], [3000], start=T0, end=T0 + H)
    [a] = priced(home, span)
    assert a["costs"]["sensor.house_power"]["cost"] == pytest.approx(0.75)
    assert a["costs"]["sensor.house_power"]["via"] == "cost_entity"


def it_caches_costs_and_never_stores_them(home):
    a = annotation(["sensor.gas_meter"], [18])
    priced(home, a)
    fetched = len(home.fetched)
    priced(home, a)
    assert len(home.fetched) == fetched
    assert "costs" not in a  # the annotation itself is unchanged


def it_prices_amounts_not_saved_yet(home):
    found = asyncio.run(
        costs.async_price_items(
            home.hass,
            [
                {"entity_id": "sensor.gas_meter", "amount": 18, "start_ms": T0},
                {"entity_id": "sensor.living_room", "amount": 2, "start_ms": T0},
            ],
        )
    )
    assert found["costs"][0]["cost"] == pytest.approx(0.216)
    assert found["costs"][1] is None
    # A temperature is no use, so it has no cost and no reason for none.
    assert found["reasons"] == [None, None]


def it_prices_increments_at_the_price_then():
    meter = [(0.0, 10.0), (1.0, 12.0), (2.0, 11.0), (3.0, 14.0)]
    found = cost_of_increments(meter, lambda t: 1.0 if t < 3 else 2.0, 0, 3)
    # 2 at $1, the reset isn't use, then 3 at $2.
    assert found == {"used": 5.0, "cost": 8.0, "unpriced": 0.0}
    # Before any price: priced where it can be, the rest left out.
    found = cost_of_increments(meter, lambda t: None if t < 3 else 2.0, 0, 3)
    assert found == {"used": 5.0, "cost": 6.0, "unpriced": 2.0}


# ── a power sensor at the grid price ───────────────────────────────────────


def it_prices_a_power_sensor_that_is_no_source_at_the_grid_price(home):
    # 1.5 kWh on the gateway in June at $0.12.
    [a] = priced(home, annotation(["sensor.gateway_power"], [1500]))
    cost = a["costs"]["sensor.gateway_power"]
    assert cost["cost"] == pytest.approx(0.18)
    assert cost["grid_price"] is True
    assert cost["source"] == "electricity:sensor.house_energy"


def it_does_not_price_an_energy_source_at_the_grid_price(home):
    # Solar production is a source of its own, not grid import.
    [a] = priced(home, annotation(["sensor.solar"], [2.0]))
    assert "costs" not in a
    assert a["cost_missing"] == {"sensor.solar": {"reason": "unmatched"}}


def it_counts_electricity_once_preferring_the_source_meter(home):
    # The gateway's 1.5 kWh and the grid import's 1.52 kWh: one cost, the
    # grid meter's, not $0.18 + $0.18.
    [a] = priced(
        home,
        annotation(["sensor.gateway_power", "sensor.house_energy"], [1500, 1.52]),
    )
    assert a["cost"]["total"] == pytest.approx(1.52 * 0.12)


# ── before a price's history ───────────────────────────────────────────────


def it_prices_from_the_cost_statistics_before_the_price_history(home, monkeypatch):
    # Energy keeps a cost sensor for the gas meter; its hourly statistics
    # rose $2.40 while the meter's rose 200 ft³: $0.012/ft³ then.
    home.hass.data["energy"] = {"cost_sensors": {"sensor.gas_meter": "sensor.gas_cost"}}
    early = T0 - 3 * DAY

    async def sums(_hass, ids, start, end):
        assert set(ids) == {"sensor.gas_cost", "sensor.gas_meter"}
        hours = range(int(start), int(end) + 1, H)
        return {
            "sensor.gas_meter": [(t, 1000 + (t - early) / H * 100) for t in hours],
            "sensor.gas_cost": [(t, 50 + (t - early) / H * 1.2) for t in hours],
        }

    monkeypatch.setattr(costs, "_async_stat_sums", sums)
    [a] = priced(home, annotation(["sensor.gas_meter"], [18], start=early, id="s"))
    gas = a["costs"]["sensor.gas_meter"]
    assert gas["via"] == "cost_statistics"
    assert gas["cost"] == pytest.approx(18 * 0.012)
    assert "approx" not in gas


def it_says_why_there_is_no_cost(home):
    home.prefs["value"] = {
        "energy_sources": [
            {"type": "gas", "stat_energy_from": "sensor.gas_meter", "stat_cost": None,
             "entity_energy_price": None, "number_energy_price": None},
        ]
    }  # fmt: skip
    [a] = priced(home, annotation(["sensor.gas_meter", "sensor.water_meter"], [18, 20]))
    assert a["cost_missing"] == {
        "sensor.gas_meter": {"reason": "no_price"},
        "sensor.water_meter": {"reason": "unmatched"},
    }


# ── calendar and logbook text ──────────────────────────────────────────────


def it_says_what_each_meter_used_and_cost_in_the_calendar(home):
    [a] = priced(home, annotation(["sensor.water_meter", "sensor.gas_meter"], [20, 18]))
    a = {**a, "note": "", "tags": []}
    event = to_event(
        a,
        UTC,
        {"sensor.water_meter": "Water meter", "sensor.gas_meter": "Gas meter"},
        {"sensor.water_meter": "gal", "sensor.gas_meter": "ft³"},
    )
    assert (
        "Used: Water meter 20 gal · $0.25, Gas meter 18 ft³ · $0.22 (total $0.47)"
        in event["description"]
    )
    # An edit in the Calendar panel doesn't save it as the note.
    back = from_event({"description": event["description"]}, UTC)
    assert back["note"] == ""


def it_says_at_grid_price_in_the_calendar(home):
    [a] = priced(home, annotation(["sensor.gateway_power"], [1500]))
    a = {**a, "note": "", "tags": []}
    event = to_event(
        a, UTC, {"sensor.gateway_power": "Gateway"}, {"sensor.gateway_power": "W"}
    )
    assert "Used: Gateway 1.5 kWh · $0.18 at grid price" in event["description"]


def it_names_entities_as_the_panel_does():
    from custom_components.annotations.model import display_name  # noqa: PLC0415

    state = SimpleNamespace(
        attributes={"friendly_name": "gas_meter Reading"}, name="gas_meter Reading"
    )
    assert display_name("sensor.gas_meter_reading", state) == "gas meter Reading"
    assert display_name("sensor.gone", None) == "sensor.gone"
