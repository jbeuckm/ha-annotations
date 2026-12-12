"""Amounts: measured the way Snap measures, and never written in the background.

The gas data is shaped like the owner's meter (docs/analysis): cumulative,
2 ft³ steps, a packet every 75–255 s in a fixed cycle, with sub-second
times, while saved spans are whole seconds.
"""

from __future__ import annotations

import asyncio
import time
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from custom_components.annotations import manager
from custom_components.annotations.store import AnnotationStore
from custom_components.annotations.usage import measure, propose_spans

GAS = {"state_class": "total_increasing", "unit_of_measurement": "ft³"}
CYCLE_S = (90, 75, 150, 105, 75, 255)  # one 12.5-minute cycle of packets
S = 1000
FIRST = int(datetime(2026, 12, 9, 17, 21, 9, 400_000, tzinfo=UTC).timestamp() * 1000)


def packets(start_ms: int, count: int, back: bool = False) -> list[int]:
    out, t = [], start_ms
    for i in range(count):
        gap = CYCLE_S[(-i - 1) % 6 if back else i % 6] * S
        t = t - gap if back else t + gap
        out.append(t)
    return sorted(out)


def shower_day(only_changes: bool = False) -> list[tuple[float, float]]:
    """Quiet for an hour, then the shower: 18 ft³ in seven increases from
    17:21:09.4 to 17:33:39.4, the last a 6 ft³ packet; then quiet."""
    before = packets(FIRST, 24, back=True)
    during = [FIRST, *packets(FIRST, 6)]
    after = packets(during[-1], 24)
    steps = [2, 2, 2, 2, 2, 2, 6]
    points, value = [], 872602.0
    for t in before:
        points.append((t, value))
    for t, step in zip(during, steps, strict=True):
        value += step
        points.append((t, value))
    for t in after:
        points.append((t, value))
    if only_changes:
        # Home Assistant records a state only when the reading changes.
        kept, last = [], None
        for t, v in points:
            if v != last:
                kept.append((t, v))
            last = v
        points = kept
    return points


def whole_seconds(ms: float) -> int:
    return int(ms // 1000 * 1000)


@pytest.mark.parametrize("only_changes", [False, True])
def it_measures_a_saved_shower_like_snap_does(only_changes):
    points = shower_day(only_changes)
    last = FIRST + 750 * S
    # The span as saved (Data Points, calendar): 17:21:09–17:33:39.
    assert measure(points, GAS, whole_seconds(FIRST), whole_seconds(last)) == 18
    # Snap over a rough drag finds the same burst, and measuring it agrees.
    [best, *_] = propose_spans(
        points, GAS, (FIRST - 600 * S, last + 600 * S), FIRST + 300 * S, 5
    )
    assert best["amount"] == 18
    assert measure(points, GAS, best["start_ms"], best["end_ms"]) == 18
    assert measure(points, GAS, whole_seconds(best["start_ms"]), best["end_ms"]) == 18


def it_measures_nothing_used_as_zero():
    points = shower_day()
    assert measure(points, GAS, FIRST - 3000 * S, FIRST - 1000 * S) == 0


def it_does_not_count_a_reset_as_usage():
    points = [(0, 100.0), (60 * S, 102.0), (120 * S, 0.0), (180 * S, 104.0)]
    assert measure(points, GAS, 30 * S, 200 * S) == 4


# ── the manager: amounts are only written by a save ─────────────────────────


@pytest.fixture
def house(tmp_path, monkeypatch):
    store = AnnotationStore(str(tmp_path / "a.db"))
    fired = []

    async def run(fn, *args):
        return fn(*args)

    hass = SimpleNamespace(
        data={manager.DOMAIN: {}},
        states=SimpleNamespace(
            get=lambda _e: SimpleNamespace(attributes=GAS),
            async_all=lambda: [
                SimpleNamespace(entity_id="sensor.gas_meter_reading", attributes=GAS)
            ],
        ),
        async_add_executor_job=run,
        bus=SimpleNamespace(async_fire=lambda *a: fired.append(a)),
        services=SimpleNamespace(has_service=lambda *_a: False),
        config_entries=SimpleNamespace(async_entries=lambda _d: []),
    )

    async def points(_hass, _entity_id, _start, _end):
        return shower_day(only_changes=True)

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
    return SimpleNamespace(hass=hass, store=store, fired=fired)


def shower(**extra) -> dict:
    return {
        "label": "Shower",
        "entity_ids": ["sensor.gas_meter_reading"],
        "start_ms": whole_seconds(FIRST),
        "end_ms": whole_seconds(FIRST + 750 * S),
        **extra,
    }


def it_never_writes_an_annotation_when_listing_or_opening_the_library(house):
    saved = house.store.create(shower())  # as Data Points sync stores it
    assert saved["amount"] is None
    listed = asyncio.run(manager.async_list(house.hass, estimate=True))
    asyncio.run(manager.async_library(house.hass))
    # Shown as measured, ≈18 ft³, but not stored and not touched.
    assert listed[0]["estimated"] == {"sensor.gas_meter_reading": 18}
    assert listed[0]["amount"] is None
    assert house.store.get(saved["id"]) == saved
    assert house.fired == []


def it_learns_the_library_from_the_measured_amount(house):
    house.store.create(shower())
    library = asyncio.run(manager.async_library(house.hass))
    [known] = library["known"]
    assert known["amount"]["median"] == 18


def it_measures_a_span_the_user_saves(house):
    created = asyncio.run(manager.async_create(house.hass, shower(), measure=True))
    assert created["amount"] == 18
    assert created["created"] == created["updated"]


def it_stores_only_the_amount_a_service_brings(house):
    created = asyncio.run(manager.async_create(house.hass, shower()))
    assert created["amount"] is None
    given = asyncio.run(manager.async_create(house.hass, shower(amount=12)))
    assert given["amount"] == 12


def it_measures_on_the_users_save_and_moves_updated(house):
    saved = house.store.create(shower())
    time.sleep(0.002)
    updated = asyncio.run(
        manager.async_update(
            house.hass, saved["id"], {"label": "Shower", "amount": None}, measure=True
        )
    )
    assert updated["amount"] == 18
    assert updated["updated"] > saved["updated"]
