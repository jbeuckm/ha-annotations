"""One measure for a span everywhere (the editor, List, Totals, Compare),
with one boundary rule; and, where state history doesn't reach back, the
hourly long-term statistics instead, marked ≈ hourly when the interval
isn't whole hours."""

from __future__ import annotations

import asyncio

import pytest

from custom_components.annotations import costs, manager
from custom_components.annotations.compare import async_compare
from custom_components.annotations.usage import (
    EDGE_MS,
    covers,
    in_span,
    measure_span,
    stat_points,
)
from tests.test_totals import WATER, H, M, house, local, ms  # noqa: F401

POWER = {"device_class": "power", "unit_of_measurement": "W"}


def it_counts_a_reading_just_past_the_end_second():
    assert in_span(1000 + 200, 0, 1000)
    assert not in_span(1000 + EDGE_MS + 1, 0, 1000)
    points = [(-60_000, 100.0), (30_000, 106.0), (60_000, 112.0), (90_200, 118.0)]
    assert measure_span(points, WATER, 0, 90_000) == {"amount": 18.0}


def shower_after_the_end(house):  # noqa: F811
    """Three 6 gal steps 12:01, 12:05 and 0.2 s after a span saved as
    12:00–12:08:00 on Saturday 12 December."""
    series = house.series["sensor.water_meter"]
    start = ms(local(2026, 12, 12, 12))
    steps = [start + M, start + 5 * M, start + 8 * M + 200]
    for i, (t, v) in enumerate(series):
        if t > start:
            series[i] = (t, v + 18)
    base = max(v for t, v in series if t <= start)
    series.extend((t, base + 6 * (n + 1)) for n, t in enumerate(steps))
    series.sort()
    return start, start + 8 * M


def it_measures_the_same_in_the_editor_list_and_compare(house):  # noqa: F811
    start, end = shower_after_the_end(house)
    hass = house.hass
    # The editor (and List estimates, and a save) measure over the span.
    assert (
        asyncio.run(manager.async_measure(hass, "sensor.water_meter", start, end)) == 18
    )
    parts = asyncio.run(
        manager.async_parts_over_span(hass, ["sensor.water_meter"], start, end)
    )
    assert parts["sensor.water_meter"]["span"]["amount"] == 18
    # Compare over the same span, and its cost at $0.01/gal.
    found = asyncio.run(async_compare(hass, ["sensor.water_meter"], start, end, "week"))
    now = found["rows"][0]["now"]
    assert now["amount"] == 18
    assert now["cost"] == pytest.approx(0.18)
    assert "hourly" not in now


def it_totals_the_same_amount(house):  # noqa: F811
    start, end = shower_after_the_end(house)
    house.store.create(
        {
            "label": "Noon shower",
            "entity_ids": ["sensor.water_meter"],
            "start_ms": start,
            "end_ms": end,
        }
    )
    found = asyncio.run(
        costs.async_totals(house.hass, period="day", anchor_ms=start, unlabeled=False)
    )
    row = next(r for r in found["rows"] if r["key"] == "noon shower")
    assert row["amounts"] == {"sensor.water_meter": 18}
    assert row["cost"] == pytest.approx(0.18)


# ── hourly statistics where history doesn't reach back ─────────────────────


def hourly_rows(series, lo, hi):
    """Hourly statistics of a meter: each hour's `sum` at its end."""
    rows, first = [], series[0][1]
    for begin in range(int(lo // H * H), int(hi), H):
        upto = [v for t, v in series if t < begin + H]
        if upto:
            rows.append({"start": begin, "sum": upto[-1] - first, "state": upto[-1]})
    return rows


def with_late_history(house, monkeypatch, stats=True):  # noqa: F811
    """State history from Wednesday 9 December only; statistics from the
    start, as the recorder keeps them."""
    full = list(house.series["sensor.water_meter"])
    cut = ms(local(2026, 12, 9))
    house.series["sensor.water_meter"] = [p for p in full if p[0] >= cut]

    async def rows(_hass, entity_id, lo, hi):
        if not stats or entity_id != "sensor.water_meter":
            return []
        return hourly_rows(full, lo, hi)

    monkeypatch.setattr(manager, "_async_stat_rows", rows)


def it_makes_statistics_into_points_the_measure_reads():
    rows = [
        {"start": 0, "sum": 0.0},
        {"start": H, "sum": 10.0},
        {"start": 2 * H, "sum": 10.0, "state": 99.0},
    ]
    points = stat_points(rows, WATER)
    assert covers(points, H) and not covers(points, 0)
    # The hour 1–2 used 10; whole hours measure exactly.
    assert measure_span(points, WATER, H, 2 * H) == {"amount": 10.0}
    assert measure_span(points, WATER, 2 * H, 3 * H) == {"amount": 0.0}
    power = stat_points([{"start": 0, "mean": 1000.0}, {"start": H, "mean": 0}], POWER)
    assert measure_span(power, POWER, 0, 2 * H)["amount"] == pytest.approx(1000)


def it_compares_last_week_from_statistics(house, monkeypatch):  # noqa: F811
    with_late_history(house, monkeypatch)
    start = ms(local(2026, 12, 12, 7))
    found = asyncio.run(
        async_compare(house.hass, ["sensor.water_meter"], start, start + H, "week")
    )
    row = found["rows"][0]
    # The 07:10 shower, 10 gal, both weeks; whole hours, so exact.
    assert row["now"]["amount"] == pytest.approx(10)
    assert row["then"]["amount"] == pytest.approx(10)
    assert row["then"]["cost"] == pytest.approx(0.10)
    assert "hourly" not in row["then"]
    assert row["change"]["amount"] == {"abs": 0, "pct": 0}


def it_marks_statistics_hourly_when_the_interval_isnt_whole_hours(
    house,  # noqa: F811
    monkeypatch,
):
    with_late_history(house, monkeypatch)
    start = ms(local(2026, 12, 12, 7, 5))
    found = asyncio.run(
        async_compare(house.hass, ["sensor.water_meter"], start, start + H, "week")
    )
    row = found["rows"][0]
    assert row["then"]["hourly"] is True
    assert "hourly" not in row["now"]
    assert row["then"]["amount"] == pytest.approx(10)


def it_says_nothing_when_there_is_truly_nothing(house, monkeypatch):  # noqa: F811
    with_late_history(house, monkeypatch, stats=False)
    start = ms(local(2026, 12, 12, 7))
    found = asyncio.run(
        async_compare(house.hass, ["sensor.water_meter"], start, start + H, "week")
    )
    row = found["rows"][0]
    assert row["now"]["amount"] == pytest.approx(10)
    assert row["then"]["amount"] is None
    assert row["change"]["amount"] is None


def it_totals_last_weeks_unlabeled_from_statistics(house, monkeypatch):  # noqa: F811
    with_late_history(house, monkeypatch)
    found = asyncio.run(costs.async_totals(house.hass, period="week"))
    unlabeled = next(r for r in found["rows"] if r.get("unlabeled"))
    # Last week's leaks: 5 gal a night, 7 nights, from the statistics.
    assert unlabeled["previous"]["amounts"] == {"sensor.water_meter": 35}
    assert unlabeled["previous"]["cost"] == pytest.approx(0.35)
    assert not unlabeled["previous"]["hourly"]


def it_leaves_last_weeks_unlabeled_out_without_statistics(house, monkeypatch):  # noqa: F811
    with_late_history(house, monkeypatch, stats=False)
    found = asyncio.run(costs.async_totals(house.hass, period="week"))
    unlabeled = next(r for r in found["rows"] if r.get("unlabeled"))
    assert unlabeled["previous"]["amounts"] == {}
