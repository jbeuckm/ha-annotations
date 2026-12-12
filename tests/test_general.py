"""General annotations: on no entity ("on holiday", "guests staying",
"furnace filter changed")."""

from __future__ import annotations

from datetime import UTC, datetime
from unittest.mock import AsyncMock, MagicMock
from zoneinfo import ZoneInfo

import pytest

from custom_components.annotations import manager
from custom_components.annotations.calendar_events import from_event, to_event
from custom_components.annotations.library import build_library, suggest
from custom_components.annotations.llm_tools import CREATE, NOTE, note_fields
from custom_components.annotations.model import validate
from custom_components.annotations.store import AnnotationStore
from custom_components.annotations.together import known_groups
from custom_components.annotations.websocket_api import _FIELDS
from custom_components.annotations.when import parse_period

ZONE = ZoneInfo("America/Chicago")
HOUR = 3_600_000
GAS = {"state_class": "total_increasing", "unit_of_measurement": "ft³"}


@pytest.fixture
def store(tmp_path):
    return AnnotationStore(str(tmp_path / "a.db"))


def holiday(store, start=1000 * HOUR):
    return store.create(
        {"label": "on holiday", "start_ms": start, "end_ms": start + 48 * HOUR}
    )


class DescribeStoring:
    def it_validates_with_no_entities(self):
        assert validate({"label": "on holiday", "start_ms": 1})["entity_ids"] == []

    def it_saves_a_range_and_a_point_with_no_entities(self, store):
        span = holiday(store)
        point = store.create({"label": "filter changed", "start_ms": 5})
        assert span["entity_ids"] == [] and span["end"] is not None
        assert point["entity_ids"] == [] and point["end"] is None

    def it_never_watches_anything_for_one(self, store):
        holiday(store)
        assert store.watched() == []

    def it_detaches_every_entity(self, store):
        created = store.create(
            {"label": "guests", "start_ms": 1, "entity_ids": ["sensor.gas"]}
        )
        updated = store.update(created["id"], {"entity_ids": []})
        assert updated["entity_ids"] == []
        again = store.update(created["id"], {"entity_ids": ["sensor.water"]})
        assert again["entity_ids"] == ["sensor.water"]

    def it_lists_them_with_an_entity_filter_only_when_asked(self, store):
        holiday(store)
        store.create(
            {"label": "shower", "start_ms": 1000 * HOUR, "entity_ids": ["sensor.gas"]}
        )
        store.create(
            {"label": "x", "start_ms": 1000 * HOUR, "entity_ids": ["sensor.water"]}
        )
        on_gas = store.list(entity_ids=["sensor.gas"])
        assert [a["label"] for a in on_gas] == ["shower"]
        with_general = store.list(entity_ids=["sensor.gas"], include_general=True)
        assert {a["label"] for a in with_general} == {"shower", "on holiday"}
        assert [a["label"] for a in store.list(general=True)] == ["on holiday"]

    def it_has_nothing_to_measure(self, store):
        holiday(store)
        assert [a["amount"] for a in store.list()] == [None]
        assert store.list()[0]["parts"] == {}

    def it_closes_no_prompt(self, store):
        store.add_pending(
            "sensor.gas",
            [{"start_ms": 0, "end_ms": 10, "kind": "usage", "amount": 4}],
            0,
        )
        assert store.close_answered([], 0, 10) == []


class DescribeLearning:
    def it_never_trains_the_library(self, store):
        holiday(store)
        library = build_library(store.list(), {"sensor.gas": GAS}, UTC, set())
        assert library["known"] == []
        assert known_groups(store.list(), {}, set()) == []

    def it_is_never_suggested(self, store):
        holiday(store)
        change = {"start": 1000 * HOUR, "end": 1001 * HOUR, "amount": 4}
        guesses = suggest(change, "sensor.gas", store.list(), GAS, UTC, set())
        assert all(g["source"] == "typical" for g in guesses)
        assert "on holiday" not in [g["label"] for g in guesses]


class DescribeLogbook:
    async def it_logs_a_line_without_an_entity(self):
        hass = MagicMock()
        hass.services.has_service = MagicMock(return_value=True)
        hass.services.async_call = AsyncMock()
        await manager._async_logbook(
            hass, {"label": "on holiday", "entity_ids": [], "id": "a"}
        )
        data = hass.services.async_call.call_args.args[2]
        assert data["message"] == "on holiday"
        assert "entity_id" not in data

    async def it_still_logs_on_the_first_entity(self):
        hass = MagicMock()
        hass.services.has_service = MagicMock(return_value=True)
        hass.services.async_call = AsyncMock()
        await manager._async_logbook(
            hass, {"label": "shower", "entity_ids": ["sensor.gas", "sensor.water"]}
        )
        assert hass.services.async_call.call_args.args[2]["entity_id"] == ("sensor.gas")


class DescribeCalendar:
    def it_shows_one_without_an_entities_line(self):
        event = to_event(
            {
                "id": "a",
                "label": "on holiday",
                "start": 0,
                "end": 48 * HOUR,
                "note": "",
                "tags": [],
                "entity_ids": [],
            },
            UTC,
        )
        assert event["summary"] == "on holiday"
        assert event["description"] is None

    def it_reads_a_new_event_back_as_a_general_annotation(self):
        fields = from_event(
            {
                "summary": "guests staying",
                "dtstart": datetime(2026, 12, 4, tzinfo=UTC),
                "dtend": datetime(2026, 12, 6, tzinfo=UTC),
                "description": "",
            },
            UTC,
        )
        assert "entity_ids" not in fields
        assert validate(fields)["entity_ids"] == []


class DescribeWebsocket:
    def it_accepts_no_entities(self):
        import voluptuous as vol

        schema = vol.Schema(_FIELDS)
        assert schema({"entity_ids": []}) == {"entity_ids": []}
        assert schema({"entity_ids": None}) == {"entity_ids": None}


# Thursday 10 December 2026, 14:00.
NOW = datetime(2026, 12, 10, 14, 0, tzinfo=ZONE)


def day(d: int, month: int = 12) -> datetime:
    return datetime(2026, month, d, tzinfo=ZONE)


class DescribeParsePeriod:
    @pytest.mark.parametrize(
        ("phrase", "start", "end"),
        [
            ("from Friday to Sunday", day(4), day(7)),
            ("friday through sunday", day(4), day(7)),
            ("between monday and wednesday", day(7), day(10)),
            ("from today to sunday", day(10), day(14)),
            ("until Tuesday", day(10), day(16)),
            ("since monday", day(7), NOW),
            ("this weekend", day(12), day(14)),
            ("last weekend", day(5), day(7)),
            ("last week", day(30, 11), day(7)),
            ("this week", day(7), day(14)),
            ("yesterday", day(9), day(10)),
            ("today", day(10), day(11)),
            ("on tuesday", day(8), day(9)),
            ("2026-12-01 to 2026-12-03", day(1), day(4)),
            ("the last 3 days", day(8), NOW),
        ],
    )
    def it_reads_whole_days(self, phrase, start, end):
        assert parse_period(phrase, NOW) == (start, end)

    def it_reads_a_moment_as_a_point(self):
        assert parse_period("just now", NOW) == (NOW, None)
        moment, end = parse_period("at 9", NOW)
        assert (moment.hour, end) == (9, None)


class DescribeVoice:
    def it_saves_a_general_note_over_the_period_said(self):
        args = NOTE({"label": "away", "when": "from Friday to Sunday"})
        fields = note_fields(args, NOW)
        assert fields["entity_ids"] == []
        assert fields["start_ms"] == int(day(4).timestamp() * 1000)
        assert fields["end_ms"] == int(day(7).timestamp() * 1000)

    def it_takes_explicit_times_too(self, monkeypatch):
        from types import SimpleNamespace

        from custom_components.annotations import llm_tools

        monkeypatch.setattr(
            llm_tools,
            "dt_util",
            SimpleNamespace(
                parse_datetime=datetime.fromisoformat,
                get_default_time_zone=lambda: ZONE,
            ),
        )
        args = NOTE(
            {
                "label": "guests",
                "start": "2026-12-04T00:00:00-06:00",
                "end": "2026-12-06T00:00:00-06:00",
            }
        )
        fields = note_fields(args, NOW)
        assert fields["end_ms"] - fields["start_ms"] == 48 * HOUR

    def it_lets_create_go_without_entities(self):
        args = CREATE({"label": "on holiday", "start": "2026-12-04T00:00"})
        assert args["entity_ids"] == []
