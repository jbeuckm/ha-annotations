"""Tests for the pure event helpers."""

from __future__ import annotations

from datetime import UTC, datetime
from types import SimpleNamespace
from zoneinfo import ZoneInfo

from custom_components.household_activity.events import (
    describe_event,
    encode_action,
    group_bumps,
    is_significant,
    is_similar,
    meter_step,
    normalize_label,
    parse_action,
    record_payload,
    settled,
    spans_overlap,
    states_to_points,
)

MIN = 60_000
BERLIN = ZoneInfo("Europe/Berlin")


def _bump(start_min: float, end_min: float, amount: float) -> dict:
    return {"start": start_min * MIN, "end": end_min * MIN, "amount": amount}


class DescribeStatesToPoints:
    def it_reads_numbers_and_marks_unusable_states_as_gaps(self):
        t0 = datetime(2026, 1, 15, 12, 0, tzinfo=UTC)
        t1 = datetime(2026, 1, 15, 12, 5, tzinfo=UTC)
        t2 = datetime(2026, 1, 15, 12, 10, tzinfo=UTC)
        states = [
            SimpleNamespace(state="unavailable", last_changed=t1),
            SimpleNamespace(state="100.5", last_changed=t0),
            {"state": "101", "last_changed": t2},
        ]
        assert states_to_points(states) == [
            (t0.timestamp() * 1000, 100.5),
            (t1.timestamp() * 1000, None),
            (t2.timestamp() * 1000, 101.0),
        ]

    def it_treats_text_states_as_gaps_and_skips_untimed_ones(self):
        states = [
            {"state": "abc", "lu": 1000},
            {"state": "5"},
        ]
        assert states_to_points(states) == [(1000.0, None)]


class DescribeSettled:
    def it_drops_bumps_that_may_still_be_running(self):
        bumps = [_bump(0, 10, 1), _bump(50, 55, 1)]
        assert settled(bumps, now_ms=60 * MIN, settle_ms=10 * MIN) == [bumps[0]]


class DescribeGroupBumps:
    def it_merges_overlapping_bumps_on_different_meters(self):
        events = group_bumps(
            {
                "sensor.water": [_bump(0, 10, 40)],
                "sensor.energy": [_bump(5, 20, 1.2)],
            },
            slack_ms=2 * MIN,
        )
        assert len(events) == 1
        assert events[0]["start"] == 0
        assert events[0]["end"] == 20 * MIN
        assert set(events[0]["meters"]) == {"sensor.water", "sensor.energy"}

    def it_keeps_separate_bumps_apart_and_returns_them_oldest_first(self):
        events = group_bumps(
            {"sensor.water": [_bump(60, 70, 5), _bump(0, 10, 40)]},
            slack_ms=2 * MIN,
        )
        assert [event["start"] for event in events] == [0, 60 * MIN]

    def it_joins_bumps_within_the_slack(self):
        events = group_bumps(
            {
                "sensor.water": [_bump(0, 10, 40)],
                "sensor.energy": [_bump(11, 15, 1)],
            },
            slack_ms=2 * MIN,
        )
        assert len(events) == 1

    def it_sums_two_bumps_on_one_meter_inside_one_event(self):
        events = group_bumps(
            {
                "sensor.energy": [_bump(0, 30, 2)],
                "sensor.water": [_bump(0, 5, 10), _bump(20, 25, 15)],
            },
            slack_ms=2 * MIN,
        )
        assert len(events) == 1
        water = events[0]["meters"]["sensor.water"]
        assert water == {"amount": 25, "start": 0, "end": 25 * MIN}


class DescribeSpansOverlap:
    def it_counts_touching_spans_within_the_slack(self):
        assert spans_overlap(0, 10, 11, 20, 2)
        assert not spans_overlap(0, 10, 13, 20, 2)


class DescribeActions:
    def it_round_trips_label_and_ignore_actions(self):
        assert parse_action(encode_action("abc", "dish washer")) == (
            "abc",
            "label",
            "dish washer",
        )
        assert parse_action(encode_action("abc")) == ("abc", "ignore", None)

    def it_keeps_a_label_containing_the_separator(self):
        assert parse_action(encode_action("abc", "a|b")) == ("abc", "label", "a|b")

    def it_rejects_actions_from_other_integrations(self):
        assert parse_action("OTHER|abc|ignore") is None
        assert parse_action("HOUSEHOLD_ACTIVITY||ignore") is None
        assert parse_action("HOUSEHOLD_ACTIVITY|abc|label|  ") is None
        assert parse_action("") is None


class DescribeNormalizeLabel:
    def it_trims_and_collapses_whitespace(self):
        assert normalize_label("  dish   washer ") == "dish washer"


class DescribeRecordPayload:
    event = {
        "start": datetime(2026, 1, 15, 14, 0, tzinfo=UTC).timestamp() * 1000,
        "end": datetime(2026, 1, 15, 14, 45, tzinfo=UTC).timestamp() * 1000,
        "meters": {"sensor.water": {}, "sensor.energy": {}},
    }

    def it_builds_a_tagged_range_note_in_local_time(self):
        assert record_payload(self.event, "dishwasher", BERLIN) == {
            "message": "dishwasher",
            "date": "2026-01-15T15:00:00+01:00",
            "end_date": "2026-01-15T15:45:00+01:00",
            "tags": ["dishwasher"],
            "entity_ids": ["sensor.energy", "sensor.water"],
            "icon": "mdi:tag-outline",
        }

    def it_adds_the_note_and_omits_an_empty_range(self):
        event = {**self.event, "end": self.event["start"]}
        payload = record_payload(event, "laundry", BERLIN, note="towels")
        assert "end_date" not in payload
        assert payload["annotation"] == "towels"


class DescribeDescribeEvent:
    def it_lists_amounts_with_names_units_and_the_local_span(self):
        event = {
            "start": datetime(2026, 1, 15, 14, 0, tzinfo=UTC).timestamp() * 1000,
            "end": datetime(2026, 1, 15, 14, 12, tzinfo=UTC).timestamp() * 1000,
            "meters": {"sensor.water": {"amount": 40.0}},
        }
        text = describe_event(
            event, {"sensor.water": "Water meter"}, {"sensor.water": "L"}, BERLIN
        )
        assert text == "Water meter 40 L, 15:00–15:12"


def _group(amount, minutes, meter="sensor.gas"):
    return {
        "start": 0,
        "end": minutes * 60_000,
        "meters": {meter: {"amount": amount, "start": 0, "end": minutes * 60_000}},
    }


class DescribeMeterStep:
    def it_is_the_smallest_positive_change(self):
        points = [(0, 100.0), (1, 102.0), (2, 102.0), (3, None), (4, 108.0), (5, 0.0)]
        assert meter_step(points) == 2.0

    def it_ignores_float_noise(self):
        assert meter_step([(0, 0.1), (1, 0.3), (2, 0.4)]) == 0.1

    def it_is_none_without_an_increase(self):
        assert meter_step([(0, 5.0), (1, 5.0)]) is None


class DescribeIsSignificant:
    def it_needs_enough_steps_on_some_meter(self):
        steps = {"sensor.gas": 2.0}
        assert not is_significant(_group(4, 5), steps, 3, 0)
        assert is_significant(_group(6, 5), steps, 3, 0)

    def it_passes_a_meter_with_no_known_step(self):
        assert is_significant(_group(0.1, 5), {}, 3, 0)

    def it_needs_the_minimum_duration(self):
        assert not is_significant(_group(60, 2), {}, 1, 5 * 60_000)
        assert is_significant(_group(60, 5), {}, 1, 5 * 60_000)


class DescribeIsSimilar:
    def it_matches_close_amounts_and_durations(self):
        assert is_similar(_group(10, 12), _group(12, 10), 0.35, 3 * 60_000)

    def it_rejects_different_amounts_durations_or_meters(self):
        slack = 3 * 60_000
        assert not is_similar(_group(10, 12), _group(20, 12), 0.35, slack)
        assert not is_similar(_group(10, 10), _group(10, 40), 0.35, slack)
        assert not is_similar(
            _group(10, 10), _group(10, 10, "sensor.water"), 0.35, slack
        )

    def it_allows_short_events_a_few_minutes_of_slack(self):
        assert is_similar(_group(4, 0), _group(4, 2), 0.35, 3 * 60_000)
