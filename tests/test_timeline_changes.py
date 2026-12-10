"""Tests for the unlabeled changes the timeline draws (annotations/changes)."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from custom_components.annotations import manager

M = 60_000
START = datetime(2026, 12, 10, 6, 0, tzinfo=UTC)
T0 = int(START.timestamp() * 1000)
POWER = {"unit_of_measurement": "W", "device_class": "power"}


def house(minutes: int = 360) -> list[tuple[float, float]]:
    """Base load 300 W, a fridge (120 W, 20 min on every hour) and a 5 kW
    dryer from 2:00 to 2:50 with a 1.8 kW kettle at 2:20 on top of it."""
    points = []
    for m in range(minutes):
        w = 300.0
        if m % 60 >= 10 and m % 60 < 30:
            w += 120
        if 120 <= m < 170:
            w += 5000
        if 140 <= m < 143:
            w += 1800
        points.append((T0 + m * M, w))
    return points


@pytest.fixture
def timeline(monkeypatch):
    annotations: list[dict] = []

    async def run(fn, *args):
        return fn(*args)

    store = SimpleNamespace(
        list=lambda **_kw: list(annotations), forgotten=lambda: set()
    )
    hass = SimpleNamespace(
        states=SimpleNamespace(get=lambda _e: SimpleNamespace(attributes=POWER)),
        async_add_executor_job=run,
    )

    async def points(_hass, _entity_id, _start, _end):
        return house()

    async def discount(_hass, _e, _s, _end, out, _examples):
        return out

    monkeypatch.setattr(manager, "_async_points", points)
    monkeypatch.setattr(manager, "_async_discount", discount)
    monkeypatch.setattr(manager, "get_store", lambda _h: store)
    monkeypatch.setattr(manager, "suggest", lambda *_a, **_kw: [])

    def changes():
        found = asyncio.run(
            manager.async_changes(hass, "sensor.house_power", T0, T0 + 360 * M, 3)
        )
        return [(round((c["start_ms"] - T0) / M), round(c["step"], -2)) for c in found]

    timeline.annotations = annotations
    timeline.changes = changes
    return timeline


def it_shows_the_fridge_on_a_day_with_the_dryer(timeline):
    found = timeline.changes()
    assert (120, 5000) in found
    assert (140, 1800) in found
    assert (10, 100) in found
    assert (190, 100) in found  # after the dryer
