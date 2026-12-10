"""Tests for the SQLite event store."""

from __future__ import annotations

import pytest

from custom_components.household_activity.store import EventStore

MIN = 60_000
SLACK = 2 * MIN


def _group(start_min, end_min, meters):
    return {
        "start": start_min * MIN,
        "end": end_min * MIN,
        "meters": {
            entity_id: {
                "amount": amount,
                "start": start_min * MIN,
                "end": end_min * MIN,
            }
            for entity_id, amount in meters.items()
        },
    }


@pytest.fixture
def store(tmp_path):
    return EventStore(str(tmp_path / "events.db"))


class DescribeUpsert:
    def it_returns_only_new_events(self, store):
        created = store.upsert([_group(0, 10, {"sensor.water": 40})], SLACK, now_ms=1)
        assert len(created) == 1
        again = store.upsert([_group(0, 10, {"sensor.water": 40})], SLACK, now_ms=2)
        assert again == []
        assert len(store.list()) == 1

    def it_widens_an_unlabelled_event_seen_again(self, store):
        store.upsert([_group(0, 10, {"sensor.water": 30})], SLACK)
        store.upsert([_group(5, 20, {"sensor.water": 45, "sensor.energy": 1})], SLACK)
        [event] = store.list()
        assert event["start"] == 0
        assert event["end"] == 20 * MIN
        assert event["meters"]["sensor.water"]["amount"] == 45
        assert "sensor.energy" in event["meters"]

    def it_never_brings_back_a_labelled_or_ignored_event(self, store):
        [first] = store.upsert([_group(0, 10, {"sensor.water": 30})], SLACK)
        store.set_status(first["id"], "ignored")
        assert store.upsert([_group(0, 12, {"sensor.water": 35})], SLACK) == []
        assert store.list("ignored")[0]["end"] == 10 * MIN

    def it_keeps_events_on_other_meters_separate(self, store):
        store.upsert([_group(0, 10, {"sensor.water": 30})], SLACK)
        created = store.upsert([_group(0, 10, {"sensor.energy": 1})], SLACK)
        assert len(created) == 1


class DescribeList:
    def it_lists_newest_first_and_filters_by_status_and_range(self, store):
        store.upsert(
            [_group(0, 10, {"sensor.water": 1}), _group(60, 70, {"sensor.water": 2})],
            SLACK,
        )
        assert [e["start"] for e in store.list()] == [60 * MIN, 0]
        assert [e["start"] for e in store.list(start_ms=50 * MIN)] == [60 * MIN]
        assert [e["start"] for e in store.list(end_ms=5 * MIN)] == [0]
        assert store.list("labelled") == []
        assert len(store.list(None)) == 2
        assert store.count() == 2

    def it_rejects_an_unknown_status(self, store):
        with pytest.raises(ValueError):
            store.list("bogus")


class DescribeSetStatus:
    def it_requires_a_label_when_labelling(self, store):
        [event] = store.upsert([_group(0, 10, {"sensor.water": 1})], SLACK)
        with pytest.raises(ValueError):
            store.set_status(event["id"], "labelled", "  ")
        labelled = store.set_status(event["id"], "labelled", " dish  washer ")
        assert labelled["status"] == "labelled"
        assert labelled["label"] == "dish washer"

    def it_raises_for_an_unknown_event(self, store):
        with pytest.raises(KeyError):
            store.set_status("missing", "ignored")


class DescribeRecentLabels:
    def it_lists_distinct_labels_most_recent_first(self, store, monkeypatch):
        events = store.upsert(
            [_group(i * 60, i * 60 + 5, {"sensor.water": 1}) for i in range(4)],
            SLACK,
        )
        clock = iter([1000, 2000, 3000, 4000])
        monkeypatch.setattr(
            "custom_components.household_activity.store._now_ms", lambda: next(clock)
        )
        store.set_status(events[0]["id"], "labelled", "laundry")
        store.set_status(events[1]["id"], "labelled", "Dishwasher")
        store.set_status(events[2]["id"], "labelled", "dishwasher")
        store.set_status(events[3]["id"], "ignored")
        assert store.recent_labels() == ["dishwasher", "laundry"]
        assert store.recent_labels(limit=1) == ["dishwasher"]


class DescribeMeta:
    def it_stores_and_overwrites_values(self, store):
        assert store.get_meta("k") is None
        store.set_meta("k", "1")
        store.set_meta("k", "2")
        assert store.get_meta("k") == "2"


class DescribeDelete:
    def it_removes_only_unlabelled_events(self, tmp_path):
        store = EventStore(str(tmp_path / "d.db"))
        group = {
            "start": 0,
            "end": 60_000,
            "meters": {"sensor.x": {"amount": 1, "start": 0, "end": 60_000}},
        }
        [a] = store.upsert([group], 0)
        [b] = store.upsert([{**group, "start": 10**7, "end": 10**7 + 60_000}], 0)
        store.set_status(b["id"], "labelled", "x")
        assert store.delete([a["id"], b["id"]]) == 1
        assert store.get(a["id"]) is None
        assert store.get(b["id"]) is not None
        assert store.delete([]) == 0
