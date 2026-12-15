"""Tests for spoken time phrases."""

from __future__ import annotations

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from custom_components.annotations.when import parse_when

ZONE = ZoneInfo("America/Chicago")
NOW = datetime(2026, 1, 15, 16, 10, tzinfo=ZONE)


def at(hour, minute=0, day=15):
    return datetime(2026, 1, day, hour, minute, tzinfo=ZONE)


class DescribeParseWhen:
    @pytest.mark.parametrize("phrase", [None, "", "just now", "Just now.", "recently"])
    def it_reads_just_now_as_the_last_hour(self, phrase):
        assert parse_when(phrase, NOW) == (NOW - timedelta(hours=1), NOW, NOW)

    def it_reads_minutes_and_hours_ago(self):
        start, end, around = parse_when("20 minutes ago", NOW)
        assert around == NOW - timedelta(minutes=20)
        assert start <= around <= end <= NOW
        assert parse_when("two hours ago", NOW)[2] == NOW - timedelta(hours=2)
        assert parse_when("an hour ago", NOW)[2] == NOW - timedelta(hours=1)

    def it_reads_a_bare_hour_as_the_most_recent_one(self):
        assert parse_when("at 3", NOW)[2] == at(15)
        assert parse_when("at 5", NOW)[2] == at(5)

    def it_reads_a_bare_small_hour_as_the_afternoon(self):
        # Said at 1:37 pm, "at 3" is yesterday's 3 pm, not 3 am today.
        early = datetime(2026, 1, 15, 13, 37, tzinfo=ZONE)
        assert parse_when("at 3", early)[2] == at(15, day=14)
        assert parse_when("the power spike at 3", early)[2] == at(15, day=14)
        assert parse_when("at 3am", early)[2] == at(3)
        assert parse_when("at 11", early)[2] == at(11)

    def it_reads_clock_times_with_minutes_and_meridiem(self):
        assert parse_when("around 5:20", NOW)[2] == at(5, 20)
        assert parse_when("at 3pm", NOW)[2] == at(15)
        assert parse_when("at 9 am", NOW)[2] == at(9)
        assert parse_when("around 11pm", NOW)[2] == at(23, day=14)

    def it_gives_a_window_around_a_clock_time(self):
        start, end, around = parse_when("at 3", NOW)
        assert start < around < end
        assert end - start == timedelta(minutes=90)

    def it_reads_parts_of_the_day(self):
        start, end, around = parse_when("this morning", NOW)
        assert (start, end) == (at(5), at(12))
        assert around == at(8, 30)
        start, end, _ = parse_when("this afternoon", NOW)
        assert (start, end) == (at(12), NOW)

    def it_reads_yesterday(self):
        start, end, _ = parse_when("yesterday evening", NOW)
        assert (start, end) == (at(17, day=14), at(22, day=14))
        start, end, _ = parse_when("yesterday", NOW)
        assert (start, end) == (at(0, day=14), at(0, day=15))
        assert parse_when("yesterday at 3pm", NOW)[2] == at(15, day=14)

    def it_reads_last_night_and_today(self):
        start, end, _ = parse_when("last night", NOW)
        assert (start, end) == (at(20, day=14), at(4))
        assert parse_when("today", NOW)[:2] == (at(0), NOW)


MONDAY_EVENING = datetime(2026, 12, 14, 18, 7, tzinfo=ZONE)


class DescribeTonight:
    def it_reads_tonight_as_this_evening_not_last_night(self):
        # "night" inside "tonight" is not last night (Sunday 8 pm).
        start, end, _ = parse_when("tonight", MONDAY_EVENING)
        assert start == datetime(2026, 12, 14, 17, 0, tzinfo=ZONE)
        assert end == MONDAY_EVENING
