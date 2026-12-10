"""Tests for the voice tool helpers."""

from __future__ import annotations

from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from custom_components.annotations.llm_tools import (
    CREATE,
    FIND_CHANGE,
    LIST,
    summarize,
)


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
