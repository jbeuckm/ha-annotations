"""'What was that?' as one row per run of similar changes: a furnace's
overnight cycles are one row, "17 similar cycles overnight · Gas meter";
"label all like this" answers them all with one tap, and Undo puts every one
back. Nothing is created without that tap."""

from __future__ import annotations

from datetime import UTC, datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock
from zoneinfo import ZoneInfo

import pytest

from custom_components.annotations import runtime as runtime_module
from custom_components.annotations.const import DOMAIN, KEY_STORE
from custom_components.annotations.groups import (
    group_pending,
    period_word,
    summarize,
)
from custom_components.annotations.runtime import Prompter
from custom_components.annotations.store import AnnotationStore

CHICAGO = ZoneInfo("America/Chicago")
M = 60_000
H = 60 * M
# 10 PM on a winter night in Minneapolis.
NIGHT = int(datetime(2026, 12, 8, 22, 0, tzinfo=CHICAGO).timestamp() * 1000)
GAS = "sensor.centerpoint_gas_meter"
WATER = "sensor.water_meter"


def change(i, start, minutes=8, amount=6.0, entity_ids=(GAS,), kind="usage"):
    item = {
        "id": f"p{i}",
        "entity_id": entity_ids[0],
        "entity_ids": list(entity_ids),
        "start": start,
        "end": start + minutes * M,
        "kind": kind,
        "amount": amount,
        "parts": [],
    }
    if len(entity_ids) > 1:
        item["kind"] = "together"
        item["parts"] = [
            {
                "entity_id": e,
                "start_ms": start,
                "end_ms": start + minutes * M,
                "amount": amount,
                "kind": kind,
            }
            for e in entity_ids
        ]
    return item


def furnace_night():
    """17 cycles of 4–8 ft³ over 6–10 min every 25 min from 10 PM."""
    return [
        change(i, NIGHT + i * 25 * M, minutes=6 + i % 5, amount=4 + i % 5)
        for i in range(17)
    ]


# ── grouping ──────────────────────────────────────────────────────────────


def it_groups_a_furnaces_overnight_cycles_into_one_row():
    shower = change("s", NIGHT + 9 * H, minutes=14, amount=24)
    runs = group_pending([*furnace_night(), shower])
    sizes = sorted(len(r) for r in runs)
    assert sizes == [1, 17]
    big = next(r for r in runs if len(r) == 17)
    row = summarize(big, {GAS: "Gas meter"}, {GAS: "ft³"}, CHICAGO)
    assert row["title"] == "17 similar cycles overnight · Gas meter"
    assert row["count"] == 17
    assert row["amounts"][GAS] == pytest.approx(sum(4 + i % 5 for i in range(17)))
    assert row["item_ids"][0] == "p0"
    assert row["start"] == NIGHT


def it_keeps_a_burn_that_came_with_a_tap_in_the_run():
    # A burn that overlapped a stray water change is still a furnace burn:
    # one row, not "gas" and "gas + water" rows of the same furnace.
    burns = furnace_night()
    burns[5] = change(
        5, NIGHT + 5 * 25 * M, minutes=6, amount=5, entity_ids=(GAS, WATER)
    )
    runs = group_pending(burns)
    assert [len(r) for r in runs] == [17]
    row = summarize(runs[0], {GAS: "Gas meter", WATER: "Water"}, {}, CHICAGO)
    assert row["title"] == "17 similar cycles overnight · Gas meter"
    assert row["entity_ids"] == [GAS, WATER]


def it_keeps_changes_led_by_another_meter_apart():
    # A shower (water first, gas heating it) is not a furnace burn.
    shower = change("w", NIGHT + 3 * H + 5 * M, entity_ids=(WATER, GAS))
    runs = group_pending([*furnace_night(), shower])
    assert sorted(len(r) for r in runs) == [1, 17]


def it_keeps_a_much_bigger_or_longer_change_apart():
    burns = [change(i, NIGHT + i * 30 * M) for i in range(4)]
    big = change("big", NIGHT + 2 * H + 10 * M, amount=30)
    long = change("long", NIGHT + 2 * H + 40 * M, minutes=60)
    runs = group_pending([*burns, big, long])
    assert sorted(len(r) for r in runs) == [1, 1, 4]


def it_splits_runs_hours_apart():
    morning = [change(i, NIGHT + i * 20 * M) for i in range(3)]
    later = [change(10 + i, NIGHT + 8 * H + i * 20 * M) for i in range(3)]
    runs = group_pending(morning + later)
    assert sorted(len(r) for r in runs) == [3, 3]
    # Newest first.
    assert runs[0][0]["id"] == "p10"


def it_groups_a_fridge_or_pump_on_a_power_sensor():
    pump = [
        change(i, NIGHT + i * 40 * M, minutes=15, amount=120, kind="on_off")
        for i in range(6)
    ]
    [run] = group_pending(pump)
    assert len(run) == 6


def it_says_when_in_words():
    assert period_word(NIGHT, NIGHT + 8 * H, CHICAGO) == "overnight"
    morning = NIGHT + 10 * H  # 8 AM
    assert period_word(morning, morning + H, CHICAGO) == "in the morning"
    assert period_word(NIGHT - 6 * H, NIGHT - 5 * H, CHICAGO) == "in the afternoon"
    assert period_word(NIGHT - 12 * H, NIGHT + 6 * H, CHICAGO) == ""


# ── label all like this, and undo ────────────────────────────────────────


@pytest.fixture(autouse=True)
def clock(monkeypatch):
    monkeypatch.setattr(
        runtime_module,
        "dt_util",
        SimpleNamespace(
            utcnow=lambda: datetime.fromtimestamp((NIGHT + 9 * H) / 1000, UTC),
            as_local=lambda d: d,
            get_default_time_zone=lambda: CHICAGO,
        ),
    )


@pytest.fixture
def prompter(tmp_path, monkeypatch):
    store = AnnotationStore(str(tmp_path / "a.db"))

    async def run(fn, *args):
        return fn(*args)

    hass = MagicMock()
    hass.async_add_executor_job = AsyncMock(side_effect=run)
    hass.services.async_call = AsyncMock()
    hass.services.has_service = MagicMock(return_value=False)
    hass.states.get = MagicMock(return_value=None)
    hass.data = {DOMAIN: {KEY_STORE: store}}
    prompter = Prompter(hass, store, {"detect": True})
    hass.data[DOMAIN]["prompter"] = prompter
    store.add_pending(
        GAS,
        [
            {
                "start_ms": c["start"],
                "end_ms": c["end"],
                "kind": "usage",
                "amount": c["amount"],
            }
            for c in furnace_night()
        ],
        NIGHT + 9 * H,
    )
    return prompter


async def it_creates_nothing_until_asked(prompter):
    assert prompter.store.list() == []
    assert len(prompter.store.open_pending(100)) == 17


async def it_labels_every_change_in_the_group_at_once(prompter):
    store = prompter.store
    ids = [p["id"] for p in store.open_pending(100)]
    found = await prompter.async_answer_many(ids, "Furnace")
    made = found["annotations"]
    assert len(made) == 17
    assert {a["label"] for a in made} == {"Furnace"}
    # One annotation each, on its own span and amount.
    spans = sorted((a["start"], a["end"], a["amount"]) for a in made)
    assert spans[0] == (NIGHT, NIGHT + 6 * M, 4)
    assert store.open_pending(100) == []
    assert sorted(found["closed"]) == sorted(ids)


async def it_undoes_label_all_and_puts_every_change_back(prompter):
    store = prompter.store
    before = sorted(p["id"] for p in store.open_pending(100))
    found = await prompter.async_answer_many(before, "Furnace")
    reopened = await prompter.async_undo_answers(
        [a["id"] for a in found["annotations"]], found["closed"]
    )
    assert sorted(reopened) == before
    assert store.list() == []
    assert sorted(p["id"] for p in store.open_pending(100)) == before


async def it_skips_a_change_already_answered(prompter):
    store = prompter.store
    first, *rest = [p["id"] for p in store.open_pending(100)]
    await prompter.async_answer(first, "Furnace")
    found = await prompter.async_answer_many([first, *rest], "Furnace")
    assert len(found["annotations"]) == len(rest)
    # Undo leaves the one answered on its own as it was.
    await prompter.async_undo_answers(
        [a["id"] for a in found["annotations"]], found["closed"]
    )
    assert len(store.list()) == 1
    assert first not in {p["id"] for p in store.open_pending(100)}
