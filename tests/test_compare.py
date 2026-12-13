"""Compare any interval with a past one of the same length: the windows,
each meter's amount, cost and change, a level's mean, an interval in
progress compared so far, and Totals' "so far vs the same point"."""

from __future__ import annotations

import asyncio
from datetime import datetime

import pytest

from custom_components.annotations import costs
from custom_components.annotations.compare import (
    async_compare,
    change,
    compare_window,
    level_mean,
)
from tests.test_totals import CHICAGO, DAY0, H, M, house, local, ms  # noqa: F401

# ── windows ────────────────────────────────────────────────────────────────


def it_takes_the_interval_just_before():
    start, end = local(2026, 12, 9, 10), local(2026, 12, 9, 13)
    assert compare_window(start, end) == (local(2026, 12, 9, 7), start)


def it_takes_the_same_time_last_week_across_a_change_of_clocks():
    # 1 November 2026 is the first day of standard time in Chicago.
    start, end = local(2026, 11, 3, 7), local(2026, 11, 3, 8)
    s, e = compare_window(start, end, "week")
    assert (s.month, s.day, s.hour, e.hour) == (10, 27, 7, 8)
    assert s.utcoffset() != start.utcoffset()


def it_clamps_last_month_and_last_year_to_real_days():
    s, e = compare_window(local(2026, 3, 31), local(2026, 4, 1), "month")
    assert (s, e) == (local(2026, 2, 28), local(2026, 3, 1))
    s, _ = compare_window(local(2028, 2, 29), local(2028, 3, 1), "year")
    assert s == local(2027, 2, 28)


def it_takes_a_custom_start_as_long():
    start, end = local(2026, 12, 9), local(2026, 12, 10)
    assert compare_window(start, end, "custom", local(2026, 6, 1)) == (
        local(2026, 6, 1),
        local(2026, 6, 2),
    )
    with pytest.raises(ValueError):
        compare_window(start, end, "custom")
    with pytest.raises(ValueError):
        compare_window(end, start)
    with pytest.raises(ValueError):
        compare_window(start, end, "fortnight")


def it_gives_the_change_and_its_share():
    assert change(78, 66) == {"abs": 12, "pct": 18.2}
    assert change(5, 0) == {"abs": 5, "pct": None}
    assert change(None, 3) is None


def it_weights_a_level_by_how_long_it_held():
    points = [(0, 10.0), (30, 20.0), (90, None)]
    # 10 for 30, 20 for 60, then unavailable: held at 20 as last known.
    assert level_mean(points, 0, 90) == pytest.approx(
        (10 * 30 + 20 * 60) / 90, abs=1e-3
    )
    assert level_mean([], 0, 10) is None


# ── async_compare on the synthetic house ───────────────────────────────────


def run_compare(house, *args, **kw):  # noqa: F811
    return asyncio.run(async_compare(house.hass, *args, **kw))


def it_compares_a_day_with_the_day_before_with_cost(house):  # noqa: F811
    day = ms(local(2026, 12, 9))
    found = run_compare(house, ["sensor.water_meter"], day, day + 24 * H)
    assert found["compare_start"] == day - 24 * H
    assert found["so_far"] is False
    row = found["rows"][0]
    assert row["kind"] == "meter" and row["unit"] == "gal"
    # 5 + 10 + 20 gal a day at $0.01.
    assert row["now"]["amount"] == pytest.approx(35)
    assert row["then"]["amount"] == pytest.approx(35)
    assert row["now"]["cost"] == pytest.approx(0.35)
    assert row["change"]["amount"] == {"abs": 0, "pct": 0}


def it_compares_with_the_same_time_last_week(house):  # noqa: F811
    house.series["sensor.water_meter"].append(
        (ms(local(2026, 12, 9, 22)), house.series["sensor.water_meter"][-1][1] + 100)
    )
    house.series["sensor.water_meter"].sort()
    # The extra 100 gal lands after the last reading of the two weeks, so
    # put it in a day of its own: compare 22:00-23:00 on Wednesday.
    start = ms(local(2026, 12, 9, 21, 30))
    found = run_compare(house, ["sensor.water_meter"], start, start + H, "week")
    assert found["compare_start"] == start - 7 * 24 * H
    row = found["rows"][0]
    assert row["then"]["amount"] == pytest.approx(0)
    assert row["change"]["amount"]["pct"] is None
    # Nothing used then cost nothing, so the cost still compares.
    assert row["then"]["cost"] == 0
    assert row["change"]["cost"]["abs"] == pytest.approx(row["now"]["cost"])


def it_compares_an_interval_in_progress_so_far(house):  # noqa: F811
    # "Now" is Sunday 13 December 12:00; the day is half over.
    day = ms(local(2026, 12, 13))
    found = run_compare(house, ["sensor.water_meter"], day, day + 24 * H)
    assert found["so_far"] is True
    assert found["end"] == ms(local(2026, 12, 13, 12))
    assert found["compare_end"] == day - 12 * H
    row = found["rows"][0]
    # Before noon: the 5 gal leak and the 10 gal shower, both days.
    assert row["now"]["amount"] == pytest.approx(15)
    assert row["then"]["amount"] == pytest.approx(15)
    whole = run_compare(house, ["sensor.water_meter"], day, day + 24 * H, elapsed=False)
    assert whole["so_far"] is False and whole["compare_end"] == day


def it_skips_entities_it_doesnt_know(house):  # noqa: F811
    day = ms(local(2026, 12, 9))
    found = run_compare(house, ["sensor.nope"], day, day + H)
    assert found["rows"] == []


# ── Totals: so far vs the same point ───────────────────────────────────────


def it_compares_a_week_in_progress_with_the_same_part_of_last_week(house):  # noqa: F811
    whole = asyncio.run(costs.async_totals(house.hass, period="week"))
    so_far = asyncio.run(
        costs.async_totals(house.hass, period="week", compare="elapsed")
    )
    assert whole["so_far"] is False and so_far["so_far"] is True
    assert so_far["compare"] == "elapsed"
    # Monday 00:00 to Sunday 12:00 of the week before.
    assert so_far["previous_end"] == ms(local(2026, 12, 6, 12))
    bath = {r["key"]: r for r in so_far["rows"]}["bath"]
    # Last week's Sunday bath at 21:00 is after that point.
    assert bath["previous"]["count"] == 6
    assert {r["key"]: r for r in whole["rows"]}["bath"]["previous"]["count"] == 7


def it_compares_a_finished_week_whole_either_way(house):  # noqa: F811
    last_week = ms(local(2026, 12, 2, 12))
    found = asyncio.run(
        costs.async_totals(
            house.hass, period="week", anchor_ms=last_week, compare="elapsed"
        )
    )
    assert found["so_far"] is False
    assert found["previous_end"] == ms(DAY0) - 7 * 24 * H


def it_refuses_an_unknown_totals_comparison(house):  # noqa: F811
    with pytest.raises(ValueError):
        asyncio.run(costs.async_totals(house.hass, compare="sideways"))


_ = (CHICAGO, M, datetime)


# ── service and voice ──────────────────────────────────────────────────────


def it_reads_the_service_data():
    from custom_components.annotations import compare_args  # noqa: PLC0415

    args = compare_args(
        {
            "entity_id": ["sensor.gas"],
            "start": datetime(2026, 12, 9, 10),
            "end": datetime(2026, 12, 9, 12),
            "against": "custom",
            "compare_start": datetime(2026, 12, 1, 10),
        },
        CHICAGO,
    )
    assert args == {
        "entity_ids": ["sensor.gas"],
        "start_ms": ms(local(2026, 12, 9, 10)),
        "end_ms": ms(local(2026, 12, 9, 12)),
        "against": "custom",
        "custom_start_ms": ms(local(2026, 12, 1, 10)),
        "elapsed": True,
    }


def it_reads_an_interval_in_words_for_the_llm_tool():
    from custom_components.annotations.llm_tools import interval  # noqa: PLC0415

    now = local(2026, 12, 13, 12)
    assert interval("this week", now) == (ms(DAY0), ms(local(2026, 12, 14)))
    assert interval("yesterday", now) == (
        ms(local(2026, 12, 12)),
        ms(local(2026, 12, 13)),
    )
