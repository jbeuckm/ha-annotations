"""One event, one price: an annotation on several meters of one carrier is
priced from the most specific of them (a device before a circuit before the
whole house), or the meter its label is set to in the Library; it is never
counted twice, and Totals' unlabeled use is the whole house less what the
labels' own meters explain."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest

from custom_components.annotations import costs, manager
from custom_components.annotations.specific import (
    CIRCUIT,
    DEVICE,
    HOUSE,
    energy_tree,
    label_meter,
    specificity,
)
from custom_components.annotations.store import AnnotationStore
from custom_components.annotations.totals import UNLABELED_KEY

ZONE = ZoneInfo("America/Los_Angeles")
M = 60_000
H = 60 * M
DAY0 = datetime(2026, 12, 7, tzinfo=ZONE)  # a Monday
T0 = int(DAY0.timestamp() * 1000)

KWH = {
    "device_class": "energy",
    "state_class": "total_increasing",
    "unit_of_measurement": "kWh",
}
POWER = {"device_class": "power", "unit_of_measurement": "W"}
ATTRS = {
    "sensor.grid_import_energy": {**KWH, "friendly_name": "PG&E grid import"},
    "sensor.grid_power": {**POWER, "friendly_name": "Grid power"},
    "sensor.ev_charger_energy": {**KWH, "friendly_name": "EV charger energy"},
    "sensor.ev_charger_power": {**POWER, "friendly_name": "EV charger power"},
    "sensor.house_power": {**POWER, "friendly_name": "House power"},
    "sensor.roof_heat_cable_power": {**POWER, "friendly_name": "Roof heat cable"},
    "sensor.garage_circuit": {**KWH, "friendly_name": "Garage circuit"},
    "sensor.garage_freezer": {**KWH, "friendly_name": "Garage freezer"},
    "sensor.water_meter": {
        "device_class": "water",
        "state_class": "total_increasing",
        "unit_of_measurement": "gal",
        "friendly_name": "Water meter",
    },
    "sensor.irrigation_water": {
        "device_class": "water",
        "state_class": "total_increasing",
        "unit_of_measurement": "gal",
        "friendly_name": "Irrigation",
    },
}
PREFS = {
    "energy_sources": [
        {
            "type": "grid",
            "stat_energy_from": "sensor.grid_import_energy",
            "stat_rate": "sensor.grid_power",
            "stat_cost": None,
            "entity_energy_price": None,
            "number_energy_price": 0.30,
        },
        {
            "type": "water",
            "stat_energy_from": "sensor.water_meter",
            "stat_cost": None,
            "entity_energy_price": None,
            "number_energy_price": 0.01,
        },
    ],
    "device_consumption": [
        {"stat_consumption": "sensor.ev_charger_energy", "name": "EV charger"},
        {"stat_consumption": "sensor.garage_circuit", "name": "Garage"},
        {
            "stat_consumption": "sensor.garage_freezer",
            "included_in_stat": "sensor.garage_circuit",
        },
    ],
    "device_consumption_water": [
        {"stat_consumption": "sensor.irrigation_water", "name": "Irrigation"},
    ],
}
DEVICES = {
    "sensor.ev_charger_power": "ev",
    "sensor.ev_charger_energy": "ev",
}


def attrs(entity_id):
    return ATTRS.get(entity_id, {})


def spec(entity_id, prefs=PREFS):
    return specificity(entity_id, energy_tree(prefs), attrs, DEVICES.get)


# ── how specific a meter is ────────────────────────────────────────────────


def it_takes_energy_sources_as_the_whole_house():
    assert spec("sensor.grid_import_energy")["level"] == HOUSE
    # Its power (stat_rate) is the whole house too.
    assert spec("sensor.grid_power")["level"] == HOUSE


def it_takes_individual_devices_and_their_sensors_as_devices():
    ev = spec("sensor.ev_charger_energy")
    assert (ev["level"], ev["depth"], ev["configured"]) == (DEVICE, 1, True)
    # The charger's power sensor, on the same device.
    assert spec("sensor.ev_charger_power")["level"] == DEVICE


def it_follows_included_in_stat_from_circuit_to_device():
    circuit, freezer = spec("sensor.garage_circuit"), spec("sensor.garage_freezer")
    assert circuit["level"] == CIRCUIT and freezer["level"] == DEVICE
    assert freezer["depth"] == circuit["depth"] + 1


def it_reads_sensors_outside_the_energy_dashboard_by_name():
    # North and South have no individual devices: House power is the whole
    # house, the heat cable a device (a sub-meter or plug).
    assert spec("sensor.house_power")["level"] == HOUSE
    cable = spec("sensor.roof_heat_cable_power")
    assert (cable["level"], cable["configured"]) == (DEVICE, False)


def it_picks_a_labels_meter_for_the_library():
    tree = energy_tree(PREFS)
    found = label_meter(
        ["sensor.grid_import_energy", "sensor.ev_charger_energy"],
        tree,
        attrs,
        DEVICES.get,
    )
    assert found == "sensor.ev_charger_energy"


# ── one annotation, one price ─────────────────────────────────────────────


@pytest.fixture
def home(monkeypatch):
    states = {
        e: SimpleNamespace(entity_id=e, attributes=a, name=a.get("friendly_name"))
        for e, a in ATTRS.items()
    }
    hass = SimpleNamespace(
        data={manager.DOMAIN: {}},
        states=SimpleNamespace(get=states.get, async_all=lambda: list(states.values())),
        config=SimpleNamespace(currency="USD"),
    )

    async def get_prefs(_hass):
        return PREFS

    async def no_points(*_a, **_kw):
        return []

    monkeypatch.setattr(costs, "async_energy_prefs", get_prefs)
    monkeypatch.setattr(manager, "_async_points", no_points)
    monkeypatch.setattr(costs, "_device_lookup", lambda _h: DEVICES.get)
    return SimpleNamespace(hass=hass)


def annotation(entity_ids, amounts, label="EV charge", **extra):
    return {
        "id": extra.pop("id", "a1"),
        "label": label,
        "start": T0 + 18 * H,
        "end": T0 + 20 * H,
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


def it_prices_an_ev_charge_from_the_charger_not_grid_import(home):
    # 20.1 kWh on the charger and 28.5 kWh on grid import over the span.
    [a] = priced(
        home,
        annotation(
            ["sensor.grid_import_energy", "sensor.ev_charger_energy"], [28.5, 20.1]
        ),
    )
    assert a["cost"]["total"] == pytest.approx(20.1 * 0.30)
    assert a["cost"]["priced_by"] == ["sensor.ev_charger_energy"]
    assert a["costs"]["sensor.ev_charger_energy"]["counted"] is True
    # Grid import keeps its own figure, but it isn't counted.
    assert a["costs"]["sensor.grid_import_energy"]["counted"] is False
    assert a["costs"]["sensor.grid_import_energy"]["cost"] == pytest.approx(8.55)


def it_prices_a_heat_cable_note_from_its_own_meter(home):
    # 3.2 kWh on the cable (Wh on its W sensor), 9.8 kWh on House power.
    [a] = priced(
        home,
        annotation(
            ["sensor.house_power", "sensor.roof_heat_cable_power"],
            [9800, 3200],
            label="Heat tape on",
        ),
    )
    assert a["cost"]["priced_by"] == ["sensor.roof_heat_cable_power"]
    assert a["cost"]["total"] == pytest.approx(3.2 * 0.30)


def it_prices_a_device_inside_a_circuit_from_the_device(home):
    [a] = priced(
        home,
        annotation(
            ["sensor.garage_circuit", "sensor.garage_freezer"], [4.0, 1.5], label="x"
        ),
    )
    assert a["cost"]["priced_by"] == ["sensor.garage_freezer"]


def it_prices_a_water_device_at_the_water_price(home):
    [a] = priced(
        home,
        annotation(
            ["sensor.water_meter", "sensor.irrigation_water"],
            [260, 240],
            label="Irrigation",
        ),
    )
    assert a["costs"]["sensor.irrigation_water"]["cost"] == pytest.approx(2.40)
    assert a["cost"]["priced_by"] == ["sensor.irrigation_water"]
    assert a["cost"]["total"] == pytest.approx(2.40)


def it_still_adds_up_different_carriers(home):
    [a] = priced(
        home,
        annotation(
            ["sensor.ev_charger_energy", "sensor.water_meter"], [10, 20], label="y"
        ),
    )
    assert a["cost"]["total"] == pytest.approx(10 * 0.30 + 20 * 0.01)


def it_prices_amounts_not_saved_yet_by_the_same_rule(home):
    found = asyncio.run(
        costs.async_price_items(
            home.hass,
            [
                {
                    "entity_id": "sensor.grid_import_energy",
                    "amount": 28.5,
                    "start_ms": T0,
                    "end_ms": T0 + H,
                },
                {
                    "entity_id": "sensor.ev_charger_energy",
                    "amount": 20.1,
                    "start_ms": T0,
                    "end_ms": T0 + H,
                },
            ],
            label="EV charge",
        )
    )
    assert found["total"]["priced_by"] == ["sensor.ev_charger_energy"]
    assert [c["counted"] for c in found["costs"]] == [False, True]


# ── the label's own choice, kept server-side ──────────────────────────────


def it_keeps_no_choice_for_existing_labels(tmp_path):
    # A store from before 0.6.0 has no choices: every label is automatic.
    store = AnnotationStore(str(tmp_path / "a.db"))
    store.create({"label": "EV charge", "start_ms": T0, "entity_ids": []})
    assert store.price_meters() == {}
    # Reopened, still none, and a bad value stored is ignored.
    store.set_meta("price_meters", "not json")
    assert AnnotationStore(str(tmp_path / "a.db")).price_meters() == {}


def it_sets_clears_and_renames_a_labels_meter(tmp_path):
    store = AnnotationStore(str(tmp_path / "a.db"))
    store.set_price_meter("EV Charge", "sensor.grid_import_energy")
    assert store.price_meters() == {"ev charge": "sensor.grid_import_energy"}
    store.rename_label("ev charge", "Car charge")
    assert store.price_meters() == {"car charge": "sensor.grid_import_energy"}
    store.set_price_meter("car charge", None)
    assert store.price_meters() == {}


def it_prices_from_the_labels_chosen_meter(home, tmp_path, monkeypatch):
    store = AnnotationStore(str(tmp_path / "a.db"))

    async def run(fn, *args):
        return fn(*args)

    home.hass.async_add_executor_job = run
    monkeypatch.setattr(manager, "get_store", lambda _h: store)
    store.set_price_meter("EV charge", "sensor.grid_import_energy")
    [a] = priced(
        home,
        annotation(
            ["sensor.grid_import_energy", "sensor.ev_charger_energy"], [28.5, 20.1]
        ),
    )
    assert a["cost"]["priced_by"] == ["sensor.grid_import_energy"]
    assert a["cost"]["total"] == pytest.approx(28.5 * 0.30)
    # A choice of a meter not on the annotation leaves it automatic.
    store.set_price_meter("EV charge", "sensor.water_meter")
    [b] = priced(
        home,
        annotation(
            ["sensor.grid_import_energy", "sensor.ev_charger_energy"],
            [28.5, 20.1],
            id="b",
        ),
    )
    assert b["cost"]["priced_by"] == ["sensor.ev_charger_energy"]


# ── Totals: no double count ───────────────────────────────────────────────


def grid_series():
    """Grid import: 0.5 kWh an hour all week, plus the EV's 7 kWh an hour
    18:00–20:00 on Monday (14 kWh; the charger read 13.6)."""
    out, value = [], 1000.0
    for hour in range(-8 * 24, 8 * 24):
        t = T0 + hour * H
        out.append((float(t), round(value, 3)))
        value += 0.5 + (7.0 if 18 <= hour < 20 else 0.0)
    return out


@pytest.fixture
def house(tmp_path, monkeypatch, home):
    store = AnnotationStore(str(tmp_path / "t.db"))

    async def run(fn, *args):
        return fn(*args)

    home.hass.async_add_executor_job = run
    series = {"sensor.grid_import_energy": grid_series()}

    async def points(_hass, entity_id, start, end):
        lo, hi = start.timestamp() * 1000, end.timestamp() * 1000
        found = series.get(entity_id, [])
        return [p for p in found if p[0] <= lo][-1:] + [
            p for p in found if lo < p[0] <= hi
        ]

    monkeypatch.setattr(manager, "_async_points", points)
    monkeypatch.setattr(manager, "get_store", lambda _h: store)
    monkeypatch.setattr(
        manager,
        "dt_util",
        SimpleNamespace(
            get_default_time_zone=lambda: ZONE,
            now=lambda: datetime(2026, 12, 14, 0, 0, tzinfo=ZONE),
            utc_from_timestamp=lambda s: datetime.fromtimestamp(s, UTC),
        ),
    )
    store.create(
        {
            "label": "EV charge",
            "entity_ids": ["sensor.grid_import_energy", "sensor.ev_charger_energy"],
            "start_ms": T0 + 18 * H,
            "end_ms": T0 + 20 * H,
            "parts": {
                "sensor.grid_import_energy": {"amount": 15.0},
                "sensor.ev_charger_energy": {"amount": 13.6},
            },
        }
    )
    return SimpleNamespace(hass=home.hass, store=store)


def it_totals_a_label_and_the_unlabeled_rest_without_double_counting(house):
    found = asyncio.run(
        costs.async_totals(
            house.hass, period="week", anchor_ms=T0 + 30 * H, compare="previous"
        )
    )
    rows = {r["key"]: r for r in found["rows"]}
    ev = rows["ev charge"]
    assert ev["cost"] == pytest.approx(13.6 * 0.30, abs=0.01)
    assert ev["priced_by"] == {"sensor.ev_charger_energy": 1}
    # The week's grid import: about 168 h at 0.5 kWh plus 14 kWh of EV.
    meter = next(m for m in found["meters"] if m["kind"] == "electricity")
    whole = meter["now"]["amount"]
    assert whole == pytest.approx(168 * 0.5 + 14, abs=1)
    assert meter["now"]["cost"] == pytest.approx(whole * 0.30)
    # Unlabeled is the whole house less the charger's 13.6 kWh, not less
    # grid import's 15 kWh over the span; and they add up, to the cent.
    rest = rows[UNLABELED_KEY]
    assert rest["amounts"]["sensor.grid_import_energy"] == pytest.approx(whole - 13.6)
    assert ev["cost"] + rest["cost"] == pytest.approx(whole * 0.30, abs=0.01)


def it_compares_an_ev_charge_by_the_chargers_cost(home):
    from custom_components.annotations.compare import counted_total  # noqa: PLC0415

    pricer = costs.Pricer(home.hass, PREFS)
    pricer._device = DEVICES.get  # noqa: SLF001

    def row(entity_id, now, then):
        return {
            "entity_id": entity_id,
            "kind": "meter",
            "now": {"cost": now, "currency": "USD"},
            "then": {"cost": then, "currency": "USD"},
        }

    rows = [
        row("sensor.grid_import_energy", 8.55, 6.0),
        row("sensor.ev_charger_energy", 6.03, 4.5),
    ]
    total = counted_total(rows, pricer, None)
    assert [r["counted"] for r in rows] == [False, True]
    assert (total["now"], total["then"]) == (6.03, 4.5)
    assert total["priced_by"] == ["sensor.ev_charger_energy"]
