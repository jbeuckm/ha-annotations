"""Tests for finding the change a user means, and for detection."""

from __future__ import annotations

from datetime import time

from custom_components.annotations.detect import (
    describe,
    detect_changes,
    encode_action,
    in_quiet_hours,
    meter_step,
    parse_action,
)
from custom_components.annotations.usage import change_runs, propose_spans

MIN = 60_000
GAS = {"state_class": "total_increasing", "device_class": "gas"}
TEMP = {"state_class": "measurement", "device_class": "temperature"}


def _furnace_morning():
    """2 ft³ ticks every 20 min, and a 12 ft³ shower from minute 66 to 78."""
    ticks = sorted([*range(0, 180, 20), 66, 68, 70, 72, 74, 76, 78])
    return [(minute * MIN, 1000.0 + 2 * (i + 1)) for i, minute in enumerate(ticks)]


def _temperature():
    """Flat at 21, drops to 17 from minute 60 to 80, recovers by 140."""
    pts = [(m * MIN, 21.0) for m in range(0, 60, 10)]
    pts += [(m * MIN, 21.0 - (m - 60) / 5) for m in range(62, 82, 2)]
    pts += [(m * MIN, 17.0 + (m - 80) / 15) for m in range(85, 145, 5)]
    return pts


class DescribeChangeRuns:
    def it_finds_a_sustained_drop_and_recovery(self):
        runs = change_runs(_temperature())
        drop = min(runs, key=lambda r: r["change"])
        assert drop["kind"] == "drop"
        assert drop["start"] == 50 * MIN
        assert drop["end"] == 80 * MIN
        assert round(drop["change"], 1) == -4.0
        assert any(r["kind"] == "rise" and r["change"] > 3 for r in runs)

    def it_ignores_small_reversals_inside_a_move(self):
        pts = [(0, 0.0), (1, 5.0), (2, 4.5), (3, 10.0), (4, 10.0)]
        [run] = change_runs(pts)
        assert (run["start"], run["end"], run["change"]) == (0, 3, 10.0)


class DescribeProposeSpans:
    def it_picks_the_usage_nearest_now_on_a_meter(self):
        pts = _furnace_morning()
        [best, *_] = propose_spans(pts, GAS, (60 * MIN, 120 * MIN), 80 * MIN)
        assert best["kind"] == "usage"
        assert (best["start_ms"], best["end_ms"]) == (60 * MIN, 80 * MIN)
        assert best["amount"] == 18

    def it_picks_the_biggest_change_in_a_long_window(self):
        pts = _temperature()
        [best, *_] = propose_spans(pts, TEMP, (0, 150 * MIN), 75 * MIN)
        assert best["kind"] in ("drop", "rise")
        assert abs(best["change"]) > 3


class DescribeDetectChanges:
    def it_skips_furnace_ticks_and_keeps_the_shower(self):
        found = detect_changes(
            _furnace_morning(),
            GAS,
            since_ms=0,
            now_ms=300 * MIN,
            settle_ms=10 * MIN,
            min_steps=3,
            gap_minutes=10,
            min_share=0.25,
        )
        assert [(c["start_ms"] // MIN, c["amount"]) for c in found] == [(60, 18)]

    def it_waits_for_a_change_to_settle(self):
        found = detect_changes(
            _furnace_morning(), GAS, 0, 82 * MIN, 10 * MIN, 3, 10, 0.25
        )
        assert found == []

    def it_finds_level_drops(self):
        found = detect_changes(
            _temperature(), TEMP, 0, 300 * MIN, 10 * MIN, 3, 10, 0.25
        )
        assert [c["kind"] for c in found] == ["drop", "rise"]

    def it_uses_the_meter_step(self):
        assert meter_step(_furnace_morning()) == 2


class DescribeHelpers:
    def it_knows_quiet_hours_across_midnight(self):
        assert in_quiet_hours(time(23), time(22), time(7))
        assert in_quiet_hours(time(6, 59), time(22), time(7))
        assert not in_quiet_hours(time(7), time(22), time(7))
        assert in_quiet_hours(time(13), time(12), time(14))
        assert not in_quiet_hours(time(13), time(9), time(9))

    def it_round_trips_notification_actions(self):
        assert parse_action(encode_action("p1", "label", "hot shower")) == (
            "p1",
            "label",
            "hot shower",
        )
        assert parse_action(encode_action("p1", "dismiss")) == ("p1", "dismiss", None)
        assert parse_action("OTHER|p1|label|x") is None
        assert parse_action("ANNOTATIONS|p1|label") is None

    def it_describes_changes(self):
        from zoneinfo import ZoneInfo

        zone = ZoneInfo("UTC")
        usage = {"kind": "usage", "amount": 12, "start": 0, "end": 12 * MIN}
        assert describe(usage, "Gas", "ft³", zone) == "12 ft³ on Gas, 00:00–00:12"
        drop = {"kind": "drop", "amount": -3.5, "start": 0, "end": 0}
        assert describe(drop, "Office", "°C", zone) == "Office dropped 3.5 °C, 00:00"


def it_writes_a_12_hour_clock_when_the_home_uses_one():
    from datetime import UTC, datetime

    from custom_components.annotations.detect import clock_span

    start = datetime(2026, 12, 8, 19, 56, tzinfo=UTC).timestamp() * 1000
    assert clock_span(start, start + 9 * 60_000, UTC, hour12=True) == "7:56–8:05 PM"
    assert clock_span(start, start + 9 * 60_000, UTC) == "19:56–20:05"
    noon = start - 8 * 3_600_000
    assert clock_span(noon, start, UTC, hour12=True) == "11:56 AM–7:56 PM"
