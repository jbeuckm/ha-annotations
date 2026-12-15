"""Snap reads past the edge of its history window while the change it found
runs into that edge, so a run is never cut where the read happened to stop."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import pytest

from custom_components.annotations import manager

MIN = 60_000
T0 = datetime(2026, 12, 10, 2, 0, tzinfo=UTC)  # Wed 6 pm in California
EV = {
    "state_class": "total_increasing",
    "device_class": "energy",
    "unit_of_measurement": "kWh",
}


def _ms(dt: datetime) -> float:
    return dt.timestamp() * 1000


def _charge() -> list[tuple[float, float]]:
    """Idle at 3168.36 kWh, then 0.6 kWh every 5 minutes from 6:10 to
    7:40 pm (11.4 kWh), then idle."""
    points = [(_ms(T0 - timedelta(hours=3)), 3168.36)]
    value = 3168.36
    t = T0 + timedelta(minutes=10)
    while t <= T0 + timedelta(minutes=100):
        value = round(value + 0.6, 2)
        points.append((_ms(t), value))
        t += timedelta(minutes=5)
    return points


def _ticking() -> list[tuple[float, float]]:
    """A meter that ticks every 5 minutes all day long."""
    start = T0 - timedelta(hours=12)
    return [(_ms(start) + i * 5 * MIN, 9000 + i * 0.01) for i in range(24 * 12)]


@pytest.fixture
def hass_with(monkeypatch):
    reads: list[tuple[datetime, datetime]] = []

    def make(points):
        async def fake_points(_hass, _entity_id, start, end):
            reads.append((start, end))
            first = [p for p in points if p[0] <= _ms(start)][-1:]
            inside = [p for p in points if _ms(start) < p[0] <= _ms(end)]
            return [(_ms(start), first[0][1])] + inside if first else inside

        async def run(func, *args):
            return func(*args)

        monkeypatch.setattr(manager, "_async_points", fake_points)
        monkeypatch.setattr(
            manager,
            "dt_util",
            SimpleNamespace(utcnow=lambda: T0 + timedelta(days=4)),
        )
        return SimpleNamespace(
            states=SimpleNamespace(get=lambda _e: SimpleNamespace(attributes=EV)),
            async_add_executor_job=run,
        )

    make.reads = reads
    return make


def it_snaps_to_the_whole_charge_from_a_tap_at_its_start(hass_with):
    hass = hass_with(_charge())
    start = T0 + timedelta(minutes=5)
    end = start + timedelta(minutes=10)
    spans = asyncio.run(
        manager.async_propose(hass, "sensor.ev_charger_energy", start, end, start)
    )
    best = spans[0]
    assert best["end_ms"] == _ms(T0 + timedelta(minutes=100))
    assert best["start_ms"] <= _ms(T0 + timedelta(minutes=10))
    assert best["amount"] == pytest.approx(11.4)


def it_leaves_a_meter_that_ticks_all_day_as_read(hass_with):
    hass = hass_with(_ticking())
    start = T0
    end = start + timedelta(minutes=10)
    asyncio.run(manager.async_propose(hass, "sensor.grid", start, end, start))
    assert len(hass_with.reads) == 1


def it_reads_a_level_once(hass_with):
    """A power sensor's rise starts wherever the read did: nothing to follow."""
    hass = hass_with([(_ms(T0 - timedelta(hours=3)), 0), (_ms(T0), 7200)])
    start = T0 - timedelta(minutes=5)
    end = start + timedelta(minutes=10)
    hass.states = SimpleNamespace(
        get=lambda _e: SimpleNamespace(
            attributes={"unit_of_measurement": "W", "device_class": "power"}
        )
    )
    asyncio.run(manager.async_propose(hass, "sensor.ev_power", start, end, start))
    assert len(hass_with.reads) == 1
