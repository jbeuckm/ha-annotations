"""Tests for the voice tool helpers."""

from __future__ import annotations

from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from custom_components.annotations.llm_tools import (
    CREATE,
    FIND_CHANGE,
    LIST,
    candidate,
    summarize,
)

ZONE = ZoneInfo("America/Chicago")


def it_summarizes_in_local_time():
    start = datetime(2026, 1, 15, 14, 0, tzinfo=UTC).timestamp() * 1000
    annotation = {
        "id": "a1",
        "label": "shower",
        "start": start,
        "end": None,
        "entity_ids": ["sensor.gas"],
        "tags": [],
        "note": "",
    }
    assert summarize(annotation, ZoneInfo("America/Chicago")) == {
        "id": "a1",
        "label": "shower",
        "start": "2026-01-15T08:00:00-06:00",
        "end": None,
        "entity_ids": ["sensor.gas"],
        "tags": [],
        "note": "",
    }


def it_defaults_the_time_phrases():
    assert FIND_CHANGE({"entity": "the gas"})["when"] == "just now"
    assert LIST({})["when"] == "today"


def it_requires_a_confirmed_span_to_create():
    args = CREATE(
        {"entity_ids": ["sensor.gas"], "label": "shower", "start": "2026-01-15T08:00"}
    )
    assert args["label"] == "shower"


def it_reads_back_an_appliance_run_as_power_not_energy():
    start = datetime(2026, 1, 14, 21, 2, tzinfo=UTC).timestamp() * 1000
    span = {
        "start_ms": start,
        "end_ms": start + 50 * 60_000,
        "kind": "on_off",
        "step": 5000.0,
        "amount": 4166.667,
    }
    out = candidate(span, "House power", "W", ZONE)
    assert out["description"] == (
        "Something drew 5.0 kW for 50 min on House power, 15:02–15:52"
    )
    assert out["draw"] == 5000.0
    assert out["amount_unit"] == "Wh"
    assert out["save_with_amount"] == 4166.667


def it_reads_back_meter_usage_with_its_unit():
    start = datetime(2026, 1, 15, 13, 12, tzinfo=UTC).timestamp() * 1000
    span = {"start_ms": start, "end_ms": start + 600_000, "kind": "usage", "amount": 12}
    out = candidate(span, "Gas meter", "ft³", ZONE)
    assert out["description"] == "12 ft³ on Gas meter, 07:12–07:22"
    assert "amount_unit" not in out
    assert out["unit"] == "ft³"


def it_creates_on_entities_named_as_the_user_said_them():
    from types import SimpleNamespace

    from custom_components.annotations.llm_tools import _entity_ids

    states = {
        "sensor.house_power": SimpleNamespace(
            entity_id="sensor.house_power",
            attributes={"friendly_name": "House power", "unit_of_measurement": "W"},
        ),
        "sensor.gas_meter": SimpleNamespace(
            entity_id="sensor.gas_meter",
            attributes={"friendly_name": "Gas meter", "unit_of_measurement": "ft³"},
        ),
    }
    hass = SimpleNamespace(
        states=SimpleNamespace(get=states.get, async_all=lambda: list(states.values()))
    )
    assert _entity_ids(hass, ["House power", "sensor.gas_meter"]) == [
        "sensor.house_power",
        "sensor.gas_meter",
    ]
