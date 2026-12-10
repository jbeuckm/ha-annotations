"""Tests for the LLM tool output."""

from __future__ import annotations

from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from custom_components.household_activity.llm_tools import LIST_UNLABELLED, summarize


def it_summarizes_events_in_local_time():
    start = datetime(2026, 1, 15, 14, 0, tzinfo=UTC).timestamp() * 1000
    event = {
        "id": "abc",
        "start": start,
        "end": start + 600_000,
        "meters": {"sensor.water": {"amount": 40.12345, "start": 0, "end": 0}},
    }
    assert summarize([event], {"sensor.water": "L"}, ZoneInfo("Europe/Berlin")) == [
        {
            "event_id": "abc",
            "start": "2026-01-15T15:00:00+01:00",
            "end": "2026-01-15T15:10:00+01:00",
            "meters": [{"entity_id": "sensor.water", "amount": 40.123, "unit": "L"}],
        }
    ]


def it_defaults_and_bounds_the_limit():
    assert LIST_UNLABELLED({}) == {"limit": 10}
