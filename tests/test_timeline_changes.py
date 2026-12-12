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
        list=lambda **_kw: list(annotations),
        forgotten=lambda: set(),
        watched=lambda: [],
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


def it_keeps_the_kettle_and_fridge_to_label_after_labelling_the_dryer(timeline):
    timeline.annotations.append(
        {"start": T0 + 120 * M, "end": T0 + 170 * M, "label": "dryer"}
    )
    found = timeline.changes()
    assert not any(step == 5000 for _m, step in found)
    assert (140, 1800) in found
    assert (130, 100) in found  # the fridge cycling under the dryer


def it_keeps_the_dryer_to_label_after_labelling_the_kettle(timeline):
    timeline.annotations.append(
        {"start": T0 + 140 * M, "end": T0 + 143 * M, "label": "kettle"}
    )
    found = timeline.changes()
    assert (120, 5000) in found
    assert not any(step == 1800 for _m, step in found)


def it_still_counts_a_rough_span_over_separate_changes(timeline):
    # Dragged across two fridge cycles without snapping: both are labelled.
    timeline.annotations.append(
        {"start": T0 + 5 * M, "end": T0 + 95 * M, "label": "fridge"}
    )
    found = timeline.changes()
    assert (10, 100) not in found
    assert (70, 100) not in found


def it_still_counts_a_moment_on_a_change(timeline):
    timeline.annotations.append({"start": T0 + 15 * M, "end": None, "label": "x"})
    assert (10, 100) not in timeline.changes()


GAS = {"unit_of_measurement": "ft³", "device_class": "gas"}


def together(monkeypatch, power_step: float) -> list[dict]:
    """The furnace on gas and an appliance on power starting together."""
    found = {
        "sensor.gas": [
            {"start_ms": T0, "end_ms": T0 + 8 * M, "kind": "usage", "amount": 5}
        ],
        "sensor.power": [
            {
                "start_ms": T0 + M,
                "end_ms": T0 + 21 * M,
                "kind": "on_off",
                "step": power_step,
                "amount": power_step / 3,
            }
        ],
    }
    attrs = {"sensor.gas": GAS, "sensor.power": POWER}

    async def run(fn, *args):
        return fn(*args)

    async def found_on(_hass, entity_id, *_a):
        return found[entity_id]

    async def suggestions(*_a):
        return []

    store = SimpleNamespace(list=lambda **_kw: [], watched=lambda: [])
    hass = SimpleNamespace(
        data={},
        states=SimpleNamespace(get=lambda e: SimpleNamespace(attributes=attrs[e])),
        async_add_executor_job=run,
    )
    monkeypatch.setattr(manager, "_async_found", found_on)
    monkeypatch.setattr(manager, "_async_group_suggestions", suggestions)
    monkeypatch.setattr(manager, "get_store", lambda _h: store)
    return asyncio.run(
        manager.async_changes_together(
            hass, ["sensor.gas", "sensor.power"], T0, T0 + 60 * M, {}
        )
    )


def it_leaves_a_fridge_cycle_out_of_a_change_together(monkeypatch):
    assert together(monkeypatch, 120) == []


def it_groups_an_appliance_big_enough_to_ask_about(monkeypatch):
    assert len(together(monkeypatch, 1200)) == 1
