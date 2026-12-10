"""Tests for the annotation store and model validation."""

from __future__ import annotations

import pytest

from custom_components.annotations.model import InvalidAnnotation, validate
from custom_components.annotations.store import AnnotationStore

MIN = 60_000


@pytest.fixture
def store(tmp_path):
    return AnnotationStore(str(tmp_path / "a.db"))


def _make(store, label="shower", start=0, end=10, entities=("sensor.gas",), **extra):
    return store.create(
        {
            "label": label,
            "start_ms": start * MIN,
            "end_ms": None if end is None else end * MIN,
            "entity_ids": list(entities),
            **extra,
        }
    )


class DescribeValidate:
    def it_cleans_text_tags_and_entities(self):
        clean = validate(
            {
                "label": "  hot   shower ",
                "start_ms": 5,
                "end_ms": 10,
                "tags": "Morning, morning ,bath",
                "entity_ids": ["Sensor.Gas", "sensor.gas"],
            }
        )
        assert clean["label"] == "hot shower"
        assert clean["tags"] == ["Morning", "bath"]
        assert clean["entity_ids"] == ["sensor.gas"]

    def it_makes_a_zero_length_span_a_point(self):
        assert (
            validate({"label": "x", "start_ms": 5, "end_ms": 5, "entity_ids": ["a.b"]})[
                "end_ms"
            ]
            is None
        )

    @pytest.mark.parametrize(
        "data",
        [
            {"start_ms": 1, "entity_ids": ["a.b"]},
            {"label": "x", "entity_ids": ["a.b"]},
            {"label": "x", "start_ms": 1, "entity_ids": ["not an id"]},
            {"label": "x", "start_ms": 5, "end_ms": 1, "entity_ids": ["a.b"]},
            {"label": "x", "start_ms": 1, "entity_ids": ["a.b"], "color": "red"},
            {"label": "x", "start_ms": 1, "entity_ids": ["a.b"], "bogus": 1},
        ],
    )
    def it_rejects_bad_input(self, data):
        with pytest.raises(InvalidAnnotation):
            validate(data)


class DescribeStore:
    def it_creates_and_reads_back(self, store):
        created = _make(store, tags=["bath"], note="long", amount=12)
        assert store.get(created["id"]) == created
        assert created["entity_ids"] == ["sensor.gas"]
        assert created["amount"] == 12
        assert created["end"] == 10 * MIN

    def it_watches_annotated_entities(self, store):
        _make(store, entities=("sensor.gas", "sensor.water"))
        assert [w["entity_id"] for w in store.watched()] == [
            "sensor.gas",
            "sensor.water",
        ]
        store.set_watched("sensor.gas", enabled=False, min_steps=5)
        gas = store.watched()[0]
        assert gas["enabled"] is False
        assert gas["min_steps"] == 5
        store.set_watched("sensor.gas", clear_min_steps=True)
        assert store.watched()[0]["min_steps"] is None

    def it_updates_some_fields_and_keeps_the_rest(self, store):
        created = _make(store, tags=["bath"])
        updated = store.update(created["id"], {"label": "laundry"})
        assert updated["label"] == "laundry"
        assert updated["tags"] == ["bath"]
        with pytest.raises(KeyError):
            store.update("missing", {"label": "x"})

    def it_deletes(self, store):
        created = _make(store)
        assert store.delete(created["id"])
        assert not store.delete(created["id"])
        assert store.get(created["id"]) is None

    def it_filters_by_time_entity_label_and_tag(self, store):
        a = _make(store, "shower", 0, 10, tags=["bath"])
        b = _make(store, "dryer", 100, 160, entities=("sensor.power",))
        point = _make(store, "window", 50, None, entities=("sensor.temp",))
        assert [x["id"] for x in store.list()] == [b["id"], point["id"], a["id"]]
        assert [x["id"] for x in store.list(start_ms=5 * MIN, end_ms=60 * MIN)] == [
            point["id"],
            a["id"],
        ]
        assert [x["id"] for x in store.list(entity_ids=["sensor.power"])] == [b["id"]]
        assert [x["id"] for x in store.list(label="SHOWER")] == [a["id"]]
        assert [x["id"] for x in store.list(tag="Bath")] == [a["id"]]

    def it_lists_labels_and_tags_most_recent_first(self, store):
        _make(store, "shower", tags=["bath"])
        _make(store, "Dryer", tags=["laundry"])
        _make(store, "dryer")
        assert store.labels()[0].lower() == "dryer"
        assert set(store.labels()) >= {"shower"}
        assert set(store.tags()) == {"bath", "laundry"}
        assert store.labels_for("sensor.gas")[0].lower() == "dryer"

    def it_imports_once_per_source_id(self, store):
        items = [
            {"label": "a", "start_ms": 1, "entity_ids": ["x.y"], "source_id": "dp:1"},
            {"label": "", "start_ms": 1, "entity_ids": ["x.y"], "source_id": "dp:2"},
        ]
        assert store.import_many(items) == {"imported": 1, "skipped": 0, "invalid": 1}
        assert store.import_many(items) == {"imported": 0, "skipped": 1, "invalid": 1}


class DescribePending:
    def it_skips_changes_already_known_or_annotated(self, store):
        _make(store, start=0, end=10)
        change = {"start_ms": 5 * MIN, "end_ms": 8 * MIN, "kind": "usage", "amount": 6}
        assert store.add_pending("sensor.gas", [change], now_ms=1) == []
        later = {**change, "start_ms": 30 * MIN, "end_ms": 40 * MIN}
        [item] = store.add_pending("sensor.gas", [later], now_ms=1)
        assert item["amount"] == 6
        assert store.add_pending("sensor.gas", [later], now_ms=2) == []
        assert [p["id"] for p in store.open_pending()] == [item["id"]]

    def it_closes_and_expires(self, store):
        change = {"start_ms": 0, "end_ms": MIN, "kind": "rise", "change": 2.5}
        [item] = store.add_pending("sensor.temp", [change], now_ms=1)
        assert store.close_pending(item["id"], "dismissed")
        assert not store.close_pending(item["id"], "answered")
        assert store.open_pending() == []
        assert store.expire_pending(2 * MIN) == 1
        assert store.get_pending(item["id"]) is None


class DescribeCalendarEvents:
    def it_round_trips_an_annotation_through_a_calendar_edit(self):
        from datetime import datetime
        from zoneinfo import ZoneInfo

        from custom_components.annotations.calendar_events import (
            from_event,
            to_event,
        )

        zone = ZoneInfo("America/Chicago")
        annotation = {
            "id": "a1",
            "label": "shower",
            "start": 0,
            "end": 12 * MIN,
            "note": "hot",
            "tags": ["bath"],
            "entity_ids": ["sensor.gas"],
        }
        event = to_event(annotation, zone)
        assert event["description"] == "hot\nTags: bath\nEntities: sensor.gas"
        back = from_event(
            {
                "summary": event["summary"],
                "dtstart": event["start"],
                "dtend": event["end"],
                "description": event["description"],
            },
            zone,
        )
        clean = validate(back)
        assert clean["label"] == "shower"
        assert (clean["start_ms"], clean["end_ms"]) == (0, 12 * MIN)
        assert clean["tags"] == ["bath"]
        assert clean["entity_ids"] == ["sensor.gas"]
        assert clean["note"] == "hot"
        assert datetime.fromtimestamp(0, zone) == event["start"]

    def it_shows_a_moment_as_one_minute_and_reads_it_back(self):
        from zoneinfo import ZoneInfo

        from custom_components.annotations.calendar_events import (
            from_event,
            to_event,
        )

        zone = ZoneInfo("UTC")
        event = to_event(
            {
                "id": "a",
                "label": "x",
                "start": 0,
                "end": None,
                "note": "",
                "tags": [],
                "entity_ids": [],
            },
            zone,
        )
        assert (event["end"] - event["start"]).total_seconds() == 60
        assert event["description"] is None
        back = from_event({"dtstart": event["start"], "dtend": event["end"]}, zone)
        assert back["end_ms"] is None

    def it_saves_calendar_events_without_entities(self, store):
        created = store.create({"label": "party", "start_ms": 0, "entity_ids": []})
        assert created["entity_ids"] == []
