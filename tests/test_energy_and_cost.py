"""Power, energy and cost meters are measured as energy and money over the
annotation's span, shaped like the owner's sensors.

- A power sensor (W) reporting once a minute: an annotation over the sauna
  (about 6 kW for 90 min on an 800 W floor) is its energy, about 10 kWh,
  with the average and peak power; not a step in W.
- A lifetime energy meter (kWh, total_increasing, about 53,513) updated
  every few minutes, and a grid-cost meter (monetary, total_increasing):
  a 5 h night span is +4.1 kWh and +$0.76, never "no change".
- On the sauna across power, cost and lifetime energy, the cost and energy
  are counted over the power's own run, not from 31 min before it started.
"""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from custom_components.annotations import manager
from custom_components.annotations.store import AnnotationStore
from custom_components.annotations.usage import measure, power_energy

M = 60_000
H = 60 * M
T0 = int(datetime(2026, 12, 10, 0, 0, tzinfo=UTC).timestamp() * 1000)

P, E, C, G = (
    "sensor.house_power",
    "sensor.lifetime_energy_consumption",
    "sensor.grid_cost",
    "sensor.gas_meter",
)
POWER = {"device_class": "power", "unit_of_measurement": "W"}
ENERGY = {
    "device_class": "energy",
    "state_class": "total_increasing",
    "unit_of_measurement": "kWh",
}
COST = {
    "device_class": "monetary",
    "state_class": "total_increasing",
    "unit_of_measurement": "USD",
}
GAS = {
    "device_class": "gas",
    "state_class": "total_increasing",
    "unit_of_measurement": "ft³",
}

SAUNA = (T0 + 19 * H, T0 + 20 * H + 30 * M)  # 19:00–20:30
NIGHT = (T0 + 1 * H, T0 + 6 * H)  # 01:00–06:00
GAPS = (180, 240, 300, 210, 270)  # seconds between lifetime meter updates


def power_series() -> list[tuple[float, float]]:
    """A reading a minute from 00:00 to 23:59: an 800 W floor, the sauna at
    6 kW on top 19:00–20:30, and a 1.5 kW heater from 13:00 for 4.5 h."""
    out = []
    for minute in range(24 * 60):
        t = T0 + minute * M
        watts = 800.0
        if SAUNA[0] <= t < SAUNA[1]:
            watts += 6000
        if T0 + 13 * H <= t < T0 + 17 * H + 30 * M:
            watts += 1500
        out.append((float(t), watts))
    return out


def meter_series(start_value: float, per_hour, gaps=GAPS) -> list[tuple[float, float]]:
    """A cumulative meter updated every few minutes, rising at `per_hour(t)`
    per hour, rounded to its display resolution (0.1 kWh, $0.01)."""
    out, t, value, i = [], T0 - 2 * H, start_value, 0
    while t < T0 + 24 * H:
        out.append((float(t), round(value, 2)))
        step = gaps[i % len(gaps)] * 1000
        value += per_hour(t) * step / H
        t += step
        i += 1
    return out


def night_rate(t: float) -> float:
    """kWh per hour: 0.82 at night (4.1 kWh over 5 h), 7 during the sauna,
    0.5 otherwise."""
    if SAUNA[0] <= t < SAUNA[1]:
        return 7.0
    if NIGHT[0] <= t < NIGHT[1]:
        return 0.82
    return 0.5


def cost_rate(t: float) -> float:
    """$ per hour: 0.152 at night ($0.76 over 5 h); and from 18:29, 31 min
    before the sauna, an oven, so the cost meter's own "change" starts
    then."""
    if T0 + 18 * H + 29 * M <= t < SAUNA[1]:
        return 1.2
    if NIGHT[0] <= t < NIGHT[1]:
        return 0.152
    return 0.1


SERIES = {
    P: (power_series(), POWER),
    E: (meter_series(53_513.3, night_rate), ENERGY),
    C: (meter_series(1_204.37, cost_rate), COST),
    # Gas that burned 03:00–03:12 only: 10 ft³.
    G: (
        [
            (float(T0 - H), 872_600.0),
            (float(T0 + 3 * H), 872_602.0),
            (float(T0 + 3 * H + 6 * M), 872_606.0),
            (float(T0 + 3 * H + 12 * M), 872_610.0),
        ],
        GAS,
    ),
}


@pytest.fixture
def house(tmp_path, monkeypatch):
    store = AnnotationStore(str(tmp_path / "a.db"))

    async def run(fn, *args):
        return fn(*args)

    states = {
        e: SimpleNamespace(entity_id=e, attributes=attrs)
        for e, (_p, attrs) in SERIES.items()
    }
    hass = SimpleNamespace(
        data={manager.DOMAIN: {}},
        states=SimpleNamespace(get=states.get, async_all=lambda: list(states.values())),
        async_add_executor_job=run,
        bus=SimpleNamespace(async_fire=lambda *a: None),
        services=SimpleNamespace(has_service=lambda *_a: False),
        config_entries=SimpleNamespace(async_entries=lambda _d: []),
    )

    async def points(_hass, entity_id, start, end):
        start_ms, end_ms = start.timestamp() * 1000, end.timestamp() * 1000
        series = SERIES[entity_id][0]
        before = [p for p in series if p[0] < start_ms][-1:]
        return before + [p for p in series if start_ms <= p[0] <= end_ms]

    monkeypatch.setattr(manager, "_async_points", points)
    monkeypatch.setattr(manager, "get_store", lambda _h: store)
    monkeypatch.setattr(
        manager,
        "dt_util",
        SimpleNamespace(
            get_default_time_zone=lambda: UTC,
            utc_from_timestamp=lambda s: datetime.fromtimestamp(s, UTC),
        ),
    )
    return SimpleNamespace(hass=hass, store=store)


def parts(house, entity_ids, span):
    return asyncio.run(manager.async_own_parts(house.hass, entity_ids, *span))


# ── power: energy over the span ────────────────────────────────────────────


def it_measures_the_sauna_as_energy_with_average_and_peak():
    stats = power_energy(SERIES[P][0], *SAUNA)
    # 6.8 kW for 1.5 h, in Wh.
    assert stats["energy"] == pytest.approx(10_200, rel=0.01)
    assert stats["average"] == pytest.approx(6_800, rel=0.01)
    assert stats["peak"] == 6_800


def it_measures_a_long_heater_as_its_energy_not_a_step():
    span = (T0 + 13 * H, T0 + 17 * H + 30 * M)
    # 2.3 kW for 4.5 h: 10.35 kWh, not "115 W".
    assert measure(SERIES[P][0], POWER, *span) == pytest.approx(10_350, rel=0.01)


def it_integrates_by_the_trapezoid_rule():
    # A ramp from 0 to 1000 W over 4 min: 4 min at 500 W on average.
    points = [(0.0, 0.0), (2 * M, 500.0), (4 * M, 1000.0), (5 * M, 1000.0)]
    assert power_energy(points, 0, 4 * M)["energy"] == pytest.approx(33.333, abs=0.01)


def it_holds_a_value_across_a_long_gap():
    # A sensor that reports on change: 0 W, then 6 kW an hour later.
    points = [(0.0, 0.0), (60.0 * M, 6000.0)]
    assert power_energy(points, 0, 90 * M)["energy"] == pytest.approx(3000)


def it_gives_a_lone_power_sensor_its_energy_over_the_span(house):
    found = parts(house, [P], SAUNA)[P]
    assert found["amount"] == pytest.approx(10_200, rel=0.01)
    assert found["peak"] == 6_800
    assert (found["start_ms"], found["end_ms"]) == SAUNA


# ── cumulative energy and cost: the difference over the span ───────────────


def it_measures_a_lifetime_energy_meter_over_a_night():
    # About 53,513 kWh, an update every 3–5 min: +4.1 kWh over 5 h.
    assert measure(SERIES[E][0], ENERGY, *NIGHT) == pytest.approx(4.1, abs=0.1)


def it_measures_a_cost_meter_over_a_night():
    assert measure(SERIES[C][0], COST, *NIGHT) == pytest.approx(0.76, abs=0.02)


def it_measures_a_total_that_can_go_down_by_its_difference():
    net = {**ENERGY, "state_class": "total"}
    points = [(0.0, 100.0), (1.0 * H, 104.0), (2.0 * H, 103.0)]
    assert measure(points, net, 0.5 * H, 2.5 * H) == 3.0


@pytest.mark.parametrize("entity_ids", [[E], [C], [E, C], [G, E, C]])
def it_never_says_no_change_for_a_meter_that_moved(house, entity_ids):
    found = parts(house, entity_ids, NIGHT)
    assert found[E if E in entity_ids else C]["amount"] > 0
    if E in entity_ids:
        assert found[E]["amount"] == pytest.approx(4.1, abs=0.1)
        assert (found[E]["start_ms"], found[E]["end_ms"]) == NIGHT
    if C in entity_ids:
        assert found[C]["amount"] == pytest.approx(0.76, abs=0.02)


def it_saves_the_night_span_with_its_amounts(house):
    saved = asyncio.run(
        manager.async_create(
            house.hass,
            {
                "label": "night base load",
                "entity_ids": [E, C],
                "start_ms": NIGHT[0],
                "end_ms": NIGHT[1],
            },
            measure=True,
        )
    )
    assert saved["parts"][E]["amount"] == pytest.approx(4.1, abs=0.1)
    assert saved["parts"][C]["amount"] == pytest.approx(0.76, abs=0.02)


# ── each meter over its own span ───────────────────────────────────────────


def it_counts_the_saunas_cost_over_the_power_run_only(house):
    # A rough drag 18:55–20:40 on power, cost and energy.
    drag = (SAUNA[0] - 5 * M, SAUNA[1] + 10 * M)
    found = parts(house, [P, C, E], drag)
    # The sauna's own run on power …
    assert abs(found[P]["start_ms"] - SAUNA[0]) <= 2 * M
    assert abs(found[P]["end_ms"] - SAUNA[1]) <= 2 * M
    # … and the cost and energy over it, not from the oven at 18:29.
    assert found[C]["start_ms"] == found[P]["start_ms"]
    assert found[E]["start_ms"] == found[P]["start_ms"]
    assert found[C]["amount"] == pytest.approx(1.8, abs=0.1)
    assert found[E]["amount"] == pytest.approx(10.5, abs=0.5)


def it_measures_gas_over_the_span_when_its_change_does_not_overlap(house):
    # Gas burned 03:00–03:12; a span 04:00–05:00 doesn't reach it.
    found = parts(house, [P, G], (T0 + 4 * H, T0 + 5 * H))
    assert found[G]["amount"] == 0.0 and found[G]["start_ms"] is None
    # A span over the burn takes the burn.
    found = parts(house, [P, G], (T0 + 2 * H + 50 * M, T0 + 3 * H + 30 * M))
    assert found[G]["amount"] == 10.0
