"""Each meter of an annotation across several is measured over the
annotation's span; Snap and a change together set the span to cover each
meter's own change.

The demo shower: 20 gal of water and 18 ft³ of gas at 11:00 on day 6 of the
synthetic week, the gas meter counting in 2 ft³ packets that lag the water.
Dragging on the water chart and ticking gas, or tapping the change found on
both meters, gives the same parts.
"""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from custom_components.annotations import manager
from custom_components.annotations.library import build_library
from custom_components.annotations.store import AnnotationStore
from custom_components.annotations.together import own_parts
from custom_components.annotations.usage import measure, propose_spans
from tests import synthetic_week as sw

W, G, G2 = "sensor.water_meter", "sensor.gas_meter", "sensor.garage_gas"
SHOWER = sw.T0 + 6 * sw.DAY + 11 * sw.H
DRAG = (SHOWER - 15 * sw.M, SHOWER + 35 * sw.M)  # 10:45–11:35, rough
SERIES = {
    W: (sw.water_points(), sw.WATER),
    G: (sw.gas_points(), sw.GAS),
    # A second gas meter that stays still: ticked, but no change.
    G2: ([(float(sw.T0 - 6 * sw.H), 100.0)], sw.GAS),
}


def change(start, end, amount, kind="usage"):
    return {"start_ms": start, "end_ms": end, "amount": amount, "kind": kind}


# ── the pure part ───────────────────────────────────────────────────────────


def it_anchors_on_the_change_the_span_is_about():
    found = {
        "w": [change(1000, 11_000, 20)],
        # A furnace burst just before, and the shower's gas a little later.
        "g": [change(-200_000, -100_000, 6), change(30_000, 41_000, 18)],
    }
    parts = own_parts(found, 0, 12_000)
    assert parts["w"]["amount"] == 20
    assert (parts["g"]["start_ms"], parts["g"]["amount"]) == (30_000, 18)
    assert parts["g"]["lag_ms"] == 29_000


def it_says_when_a_meter_did_not_change():
    found = {"w": [change(0, 10_000, 20)], "g": []}
    assert own_parts(found, 0, 10_000)["g"] is None


def it_adds_later_pieces_inside_the_change():
    minute = 60_000
    found = {
        "w": [
            change(0, 2 * minute, 1.5),
            change(30 * minute, 32 * minute, 1.5),
            change(70 * minute, 72 * minute, 1.5),
        ],
        "p": [change(3 * minute, 88 * minute, 1700, "on_off")],
    }
    parts = own_parts(found, 0, 90 * minute)
    assert parts["w"]["end_ms"] == 72 * minute
    assert parts["w"]["amount"] == 4.5


# ── through the manager, on the demo shower ────────────────────────────────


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
        # As the recorder gives them: the state at the start, then changes.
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


def amounts(annotation):
    return {e: p["amount"] for e, p in annotation["parts"].items()}


def it_snaps_a_dragged_span_to_cover_each_meters_own_change(house):
    # Over the snapped water span, gas counts only 12 of its 18 ft³.
    water, attrs = SERIES[W]
    [best, *_] = propose_spans(water, attrs, DRAG, sum(DRAG) / 2, 5)
    gas = SERIES[G][0]
    assert measure(gas, sw.GAS, best["start_ms"], best["end_ms"]) == 12
    # The editor says the gas went on past the span, and by how much ...
    found = asyncio.run(
        manager.async_parts_over_span(
            house.hass, [W, G], best["start_ms"], best["end_ms"]
        )
    )
    assert found[G]["span"]["amount"] == 12
    assert found[G]["beyond"]["extra"] == 6
    assert found[G]["beyond"]["end_ms"] == found[G]["end_ms"]
    assert found[W]["beyond"] is None
    # ... and Snap finds each meter's own change and spans them all.
    assert found[W]["amount"] == 20 and found[G]["amount"] == 18
    assert found[G]["together"] is True
    assert found[G]["start_ms"] > found[W]["start_ms"]
    span = (
        min(found[W]["start_ms"], found[G]["start_ms"]),
        max(found[W]["end_ms"], found[G]["end_ms"]),
    )
    saved = asyncio.run(
        manager.async_create(
            house.hass,
            {
                "label": "shower",
                "entity_ids": [W, G],
                "start_ms": span[0],
                "end_ms": span[1],
                # What an older panel sent: each part over its own change.
                "parts": {
                    e: {k: p[k] for k in ("amount", "start_ms", "end_ms")}
                    for e, p in found.items()
                },
            },
            measure=True,
        )
    )
    assert amounts(saved) == {W: 20, G: 18}
    # Every part keeps the annotation's span: the band and its label agree.
    for part in saved["parts"].values():
        assert (part["start"], part["end"]) == span


def it_measures_each_meter_over_the_span_saved(house):
    # Saved over the water's change alone, gas is what fell inside it.
    water, attrs = SERIES[W]
    [best, *_] = propose_spans(water, attrs, DRAG, sum(DRAG) / 2, 5)
    saved = asyncio.run(
        manager.async_create(
            house.hass,
            {
                "label": "shower",
                "entity_ids": [W, G],
                "start_ms": best["start_ms"],
                "end_ms": best["end_ms"],
                "parts": {G: {"amount": 18, "start_ms": 0, "end_ms": 1}},
            },
            measure=True,
        )
    )
    assert amounts(saved) == {W: 20, G: 12}


def it_reads_a_part_saved_over_its_own_change_over_the_span(house):
    water, attrs = SERIES[W]
    [best, *_] = propose_spans(water, attrs, DRAG, sum(DRAG) / 2, 5)
    old = house.store.create(
        {
            "label": "shower",
            "entity_ids": [W, G],
            "start_ms": best["start_ms"],
            "end_ms": best["end_ms"],
            "parts": {
                W: {"amount": 20},
                G: {
                    "amount": 18,
                    "start_ms": best["start_ms"] + 3 * sw.M,
                    "end_ms": best["end_ms"] + 9 * sw.M,
                },
            },
        }
    )
    [read] = asyncio.run(manager.async_with_estimates(house.hass, [old]))
    assert read["parts"][G]["amount"] is None
    assert read["estimated"] == {G: 12}
    assert house.store.get(old["id"])["parts"][G]["amount"] == 18


def it_finds_each_part_on_save_without_snap(house):
    saved = asyncio.run(
        manager.async_create(
            house.hass,
            {
                "label": "shower",
                "entity_ids": [W, G],
                "start_ms": DRAG[0],
                "end_ms": DRAG[1],
                "amount": 20,
            },
            measure=True,
        )
    )
    assert amounts(saved) == {W: 20, G: 18}
    # The annotation keeps the span it was saved with.
    assert (saved["start"], saved["end"]) == DRAG


def it_gives_the_tapped_change_together_the_same_parts(house):
    groups = asyncio.run(
        manager.async_changes_together(
            house.hass, [W, G], SHOWER - 3 * sw.H, SHOWER + 3 * sw.H, {W: 3, G: 3}
        )
    )
    [group] = [g for g in groups if g["start_ms"] <= SHOWER + 15 * sw.M]
    saved = asyncio.run(
        manager.async_create(
            house.hass,
            {
                "label": "shower",
                "entity_ids": [p["entity_id"] for p in group["parts"]],
                "start_ms": group["start_ms"],
                "end_ms": group["end_ms"],
                "parts": {
                    p["entity_id"]: {
                        "amount": p["amount"],
                        "start_ms": p["start_ms"],
                        "end_ms": p["end_ms"],
                    }
                    for p in group["parts"]
                },
            },
            measure=True,
        )
    )
    assert amounts(saved) == {W: 20, G: 18}
    dragged = asyncio.run(manager.async_own_parts(house.hass, [W, G], DRAG[0], DRAG[1]))
    for p in group["parts"]:
        mine = dragged[p["entity_id"]]
        assert (mine["start_ms"], mine["end_ms"]) == (p["start_ms"], p["end_ms"])


def it_saves_a_ticked_meter_that_did_not_change_as_no_change(house):
    saved = asyncio.run(
        manager.async_create(
            house.hass,
            {
                "label": "shower",
                "entity_ids": [W, G, G2],
                "start_ms": DRAG[0],
                "end_ms": DRAG[1],
            },
            measure=True,
        )
    )
    assert amounts(saved) == {W: 20, G: 18, G2: 0}
    assert saved["parts"][G2]["start"] == DRAG[0]
    # The library doesn't learn "shower: 0 ft³" on the still meter.
    library = build_library(
        [saved], {e: a for e, (_p, a) in SERIES.items()}, UTC, set()
    )
    assert {k["entity_id"] for k in library["known"]} == {W, G}
    [together] = library["together"]
    assert together["entity_ids"] == sorted([W, G])


def it_reports_no_change_for_a_still_meter(house):
    parts = asyncio.run(
        manager.async_own_parts(house.hass, [W, G, G2], DRAG[0], DRAG[1])
    )
    assert parts[G2] == {
        "amount": 0.0,
        "start_ms": None,
        "end_ms": None,
        "together": False,
    }


# ── one label whatever its case ─────────────────────────────────────────────


def it_saves_a_label_in_its_first_spelling(house):
    first = house.store.create(
        {"label": "Shower", "entity_ids": [W], "start_ms": DRAG[0], "end_ms": DRAG[1]}
    )
    later = asyncio.run(
        manager.async_create(
            house.hass,
            {
                "label": "shower",
                "entity_ids": [W, G],
                "start_ms": DRAG[0] + 1,
                "end_ms": DRAG[1],
            },
            measure=True,
        )
    )
    assert later["label"] == "Shower"
    # A new label is kept as typed; one already stored is never rewritten.
    other = asyncio.run(
        manager.async_create(
            house.hass,
            {"label": "BATH", "entity_ids": [W], "start_ms": DRAG[0]},
        )
    )
    assert other["label"] == "BATH"
    old = house.store.create(
        {"label": "SHOWER", "entity_ids": [W], "start_ms": DRAG[0] + 2}
    )
    again = asyncio.run(
        manager.async_update(house.hass, old["id"], {"label": "SHOWER", "note": "x"})
    )
    assert again["label"] == "SHOWER"
    assert house.store.get(first["id"])["label"] == "Shower"
    assert house.store.labels() == ["Shower", "BATH"]
    assert house.store.labels_for(W) == ["Shower", "BATH"]


def it_groups_the_library_by_label_whatever_its_case(house):
    def save(label, created, start):
        return {
            "id": label + str(created),
            "label": label,
            "entity_ids": [W, G],
            "start": start,
            "end": start + 12 * sw.M,
            "created": created,
            "parts": {
                W: {"amount": 20, "start": start, "end": start + 11 * sw.M},
                G: {"amount": 18, "start": start + sw.M, "end": start + 12 * sw.M},
            },
        }

    # Written "Shower" first, later "shower" and "SHOWER" (stored as typed
    # before this fix): one known change, shown as first written.
    annotations = [
        save("shower", 3, SHOWER),
        save("Shower", 1, SHOWER - sw.DAY),
        save("SHOWER", 2, SHOWER - 2 * sw.DAY),
    ]
    library = build_library(
        annotations, {e: a for e, (_p, a) in SERIES.items()}, UTC, set()
    )
    assert [(k["entity_id"], k["label"], k["count"]) for k in library["known"]] == [
        (G, "Shower", 3),
        (W, "Shower", 3),
    ]
    [together] = library["together"]
    assert (together["label"], together["count"]) == ("Shower", 3)


def it_measures_again_a_meter_that_was_missing(house, monkeypatch):
    # Asked while the meter has no state (its integration still starting)
    # and nothing recorded to go by: no estimate, and none kept for later.
    old = house.store.create(
        {"label": "shower", "entity_ids": [W], "start_ms": 0, "end_ms": 60_000}
    )
    calls = []

    async def measure(_hass, entity_id, _start, _end):
        calls.append(entity_id)
        return None

    states = house.hass.states
    get = states.get
    states.get = lambda e: None if e == W else get(e)
    monkeypatch.setattr(manager, "async_measure", measure)
    asyncio.run(manager.async_with_estimates(house.hass, [old]))
    asyncio.run(manager.async_with_estimates(house.hass, [old]))
    assert calls == [W, W]
