"""Totals per label and period: the day, week and month (and a day across
a change of clocks), the comparison with the period before, labels in any
case, one-offs in or out, unlabeled use, and the service and LLM tool's
period words."""

from __future__ import annotations

import asyncio
from datetime import UTC, date, datetime
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest

from custom_components.annotations import costs, manager
from custom_components.annotations.llm_tools import totals_period
from custom_components.annotations.store import AnnotationStore
from custom_components.annotations.totals import (
    UNLABELED_KEY,
    compare,
    group,
    period_bounds,
    usage_items,
)

CHICAGO = ZoneInfo("America/Chicago")
M = 60_000
H = 60 * M


def local(*args) -> datetime:
    return datetime(*args, tzinfo=CHICAGO)


def ms(d: datetime) -> int:
    return int(d.timestamp() * 1000)


# ── periods ────────────────────────────────────────────────────────────────


def it_gives_a_day_and_the_day_before():
    start, end, prev_start, prev_end = period_bounds("day", local(2026, 12, 9, 15))
    assert (start, end) == (local(2026, 12, 9), local(2026, 12, 10))
    assert (prev_start, prev_end) == (local(2026, 12, 8), local(2026, 12, 9))


def it_starts_a_week_on_monday():
    start, end, prev_start, _ = period_bounds("week", local(2026, 12, 13, 9))
    assert start == local(2026, 12, 7) and start.weekday() == 0
    assert end == local(2026, 12, 14)
    assert prev_start == local(2026, 11, 30)


def it_gives_calendar_months_across_a_year():
    start, end, prev_start, prev_end = period_bounds("month", local(2027, 1, 20))
    assert (start, end) == (local(2027, 1, 1), local(2027, 2, 1))
    assert (prev_start, prev_end) == (local(2026, 12, 1), local(2027, 1, 1))


def it_keeps_midnight_across_a_change_of_clocks():
    # Clocks go back on 1 Nov 2026 in Chicago: that day is 25 hours.
    start, end, prev_start, prev_end = period_bounds("day", local(2026, 11, 1, 12))
    # (Same-zone datetimes subtract by wall clock, so compare instants.)
    assert ms(end) - ms(start) == 25 * H
    assert end.utcoffset() != start.utcoffset()
    assert (start.hour, end.hour) == (0, 0)
    assert ms(prev_end) - ms(prev_start) == 24 * H
    # And spring forward on 8 Mar 2026: 23 hours.
    start, end, *_ = period_bounds("day", local(2026, 3, 8, 12))
    assert ms(end) - ms(start) == 23 * H
    # A week across it is 7 days of local midnights, not 168 hours.
    start, end, *_ = period_bounds("week", local(2026, 10, 29))
    assert ms(end) - ms(start) == 7 * 24 * H + H


def it_takes_a_custom_period_and_one_as_long_before_it():
    start, end, prev_start, prev_end = period_bounds(
        "custom", local(2026, 12, 1), local(2026, 12, 1), local(2026, 12, 11)
    )
    assert prev_end == start and prev_start == local(2026, 11, 21)
    with pytest.raises(ValueError):
        period_bounds(
            "custom", local(2026, 12, 1), local(2026, 12, 2), local(2026, 12, 1)
        )


# ── grouping and comparing ─────────────────────────────────────────────────


def ann(label, gal=None, cost=None, one_off=False, created=0):
    return {
        "label": label,
        "start": created,
        "created": created,
        "one_off": one_off,
        "entity_ids": ["sensor.water_meter"] if gal else [],
        "usage": [
            {
                "key": "water",
                "unit": "gal",
                "amount": gal,
                "cost": cost,
                "currency": "USD" if cost is not None else None,
            }
        ]
        if gal
        else [],
    }


def usage(a):
    return a["usage"]


def it_groups_labels_in_any_case_as_first_written():
    rows = group(
        [ann("Shower", 20, 0.25, created=1), ann("shower", 18, 0.22, created=2)],
        usage,
    )
    assert list(rows) == ["shower"]
    assert rows["shower"]["label"] == "Shower"
    assert rows["shower"]["count"] == 2
    assert rows["shower"]["amounts"] == {"gal": 38}
    assert rows["shower"]["cost"] == pytest.approx(0.47)


def it_includes_or_leaves_out_one_offs():
    found = [ann("plumber", 40, 0.5, one_off=True), ann("shower", 20, 0.25)]
    assert set(group(found, usage)) == {"plumber", "shower"}
    assert group(found, usage)["plumber"]["one_offs"] == 1
    assert set(group(found, usage, include_one_offs=False)) == {"shower"}


def it_counts_use_without_a_price_as_unpriced():
    rows = group([ann("shower", 20, None), ann("shower", 20, 0.25)], usage)
    assert rows["shower"]["unpriced"] == 1
    assert rows["shower"]["cost"] == pytest.approx(0.25)


def it_compares_with_the_previous_period():
    now = group([ann("shower", 30, 0.30), ann("shower", 30, 0.30)], usage)
    before = group(
        [ann("shower", 40, 0.40), ann("Dishwasher", 3, 0.04)],
        usage,
    )
    rows = {r["key"]: r for r in compare(now, before)}
    shower = rows["shower"]
    assert shower["previous"]["count"] == 1
    assert shower["change"]["count"] == {"abs": 1, "pct": 100.0}
    assert shower["change"]["cost"] == {"abs": pytest.approx(0.2), "pct": 50.0}
    assert shower["change"]["amounts"]["gal"]["abs"] == pytest.approx(20)
    # Only last period: kept, at zero now.
    gone = rows["dishwasher"]
    assert gone["count"] == 0 and gone["change"]["count"]["pct"] == -100.0
    # Nothing before: no %.
    new = compare(now, {})[0]
    assert new["change"]["cost"]["pct"] is None


def it_counts_one_figure_per_source():
    items = usage_items(
        [
            {"key": "el", "unit": "kWh", "amount": 10.2, "cost": 1.22,
             "currency": "USD", "cost_meter": False},
            {"key": "el", "unit": "kWh", "amount": 10.5, "cost": 1.26,
             "currency": "USD", "cost_meter": False},
            {"key": "el", "unit": "", "amount": None, "cost": 1.75,
             "currency": "USD", "cost_meter": True},
            {"key": "water", "unit": "gal", "amount": 5, "cost": None,
             "currency": None, "cost_meter": False},
        ]
    )  # fmt: skip
    by_key = {i["key"]: i for i in items}
    assert by_key["el"]["amount"] == 10.5 and by_key["el"]["cost"] == 1.75
    assert by_key["water"]["cost"] is None


# ── end to end over a store ────────────────────────────────────────────────

WATER = {
    "device_class": "water",
    "state_class": "total_increasing",
    "unit_of_measurement": "gal",
}
POWER = {"device_class": "power", "unit_of_measurement": "W"}
DAY0 = local(2026, 12, 7)  # a Monday


def water_series():
    """10 gal at 07:00 and 20 gal at 21:00 each day for two weeks, and a
    leak of 5 gal at 03:00 nobody annotated."""
    out, value = [(ms(local(2026, 11, 29)), 1000.0)], 1000.0
    for day in range(-7, 7):
        base = ms(DAY0) + day * 24 * H
        for hour, gal in ((3, 5), (7, 10), (21, 20)):
            value += gal
            out.append((base + hour * H + 10 * M, value))
    return out


@pytest.fixture
def house(tmp_path, monkeypatch):
    store = AnnotationStore(str(tmp_path / "a.db"))
    states = {
        "sensor.water_meter": SimpleNamespace(
            entity_id="sensor.water_meter", attributes=WATER, name="Water meter"
        ),
        "sensor.house_power": SimpleNamespace(
            entity_id="sensor.house_power", attributes=POWER, name="House power"
        ),
    }

    async def run(fn, *args):
        return fn(*args)

    hass = SimpleNamespace(
        data={manager.DOMAIN: {}},
        states=SimpleNamespace(get=states.get, async_all=lambda: list(states.values())),
        async_add_executor_job=run,
        config=SimpleNamespace(currency="USD"),
    )
    series = {"sensor.water_meter": water_series()}

    async def points(_hass, entity_id, start, end):
        lo, hi = start.timestamp() * 1000, end.timestamp() * 1000
        found = series.get(entity_id, [])
        return [p for p in found if p[0] <= lo][-1:] + [
            p for p in found if lo < p[0] <= hi
        ]

    async def prefs(_hass):
        return {
            "energy_sources": [
                {
                    "type": "water",
                    "stat_energy_from": "sensor.water_meter",
                    "stat_cost": None,
                    "entity_energy_price": None,
                    "number_energy_price": 0.01,
                }
            ]
        }

    monkeypatch.setattr(manager, "_async_points", points)
    monkeypatch.setattr(manager, "get_store", lambda _h: store)
    monkeypatch.setattr(costs, "async_energy_prefs", prefs)
    monkeypatch.setattr(
        manager,
        "dt_util",
        SimpleNamespace(
            get_default_time_zone=lambda: CHICAGO,
            now=lambda: local(2026, 12, 13, 12),
            utc_from_timestamp=lambda s: datetime.fromtimestamp(s, UTC),
        ),
    )
    for day in range(-7, 7):
        base = ms(DAY0) + day * 24 * H
        for hour, gal, label in ((7, 10, "Shower"), (21, 20, "bath")):
            if day >= 0 and label == "bath" and day % 2:
                label = "Bath"  # case doesn't split it
            store.create(
                {
                    "label": label,
                    "entity_ids": ["sensor.water_meter"],
                    "start_ms": base + hour * H,
                    "end_ms": base + hour * H + 20 * M,
                    "amount": gal,
                    "one_off": label == "Shower" and day == 6,
                }
            )
    store.create({"label": "Guests", "start_ms": ms(DAY0) + 2 * H, "entity_ids": []})
    return SimpleNamespace(hass=hass, store=store)


def totals(house, **kw):
    return asyncio.run(costs.async_totals(house.hass, **kw))


def it_totals_a_week_per_label_with_cost_and_comparison(house):
    found = totals(house, period="week")
    assert found["start"] == ms(DAY0)
    rows = {r["key"]: r for r in found["rows"]}
    assert rows["bath"]["label"] == "bath"
    assert rows["bath"]["count"] == 7
    assert rows["bath"]["amounts"] == {"gal": 140}
    assert rows["bath"]["cost"] == pytest.approx(1.4)
    assert rows["shower"]["count"] == 7 and rows["shower"]["one_offs"] == 1
    assert rows["shower"]["previous"]["count"] == 7
    assert rows["shower"]["change"]["cost"]["pct"] == 0
    assert rows["guests"]["count"] == 1 and rows["guests"]["cost"] is None


def it_leaves_one_offs_out_when_asked(house):
    found = totals(house, period="week", include_one_offs=False)
    shower = next(r for r in found["rows"] if r["key"] == "shower")
    assert shower["count"] == 6
    assert shower["change"]["count"]["abs"] == -1


def it_shows_the_meters_unlabeled_use(house):
    found = totals(house, period="day", anchor_ms=ms(local(2026, 12, 9, 12)))
    rest = found["rows"][-1]
    assert rest["key"] == UNLABELED_KEY and rest["label"] == "Unlabeled"
    # The 5 gal leak; the shower and bath are labelled.
    assert rest["amounts"] == {"gal": pytest.approx(5)}
    assert rest["cost"] == pytest.approx(0.05)
    assert rest["previous"]["amounts"] == {"gal": pytest.approx(5)}


def it_totals_one_label_without_unlabeled(house):
    found = totals(house, period="week", label="BATH")
    assert [r["key"] for r in found["rows"]] == ["bath"]


# ── service and voice periods ──────────────────────────────────────────────


def it_reads_period_words_for_the_llm_tool():
    now = local(2026, 12, 13, 12)
    assert totals_period("this week", now) == {"period": "week", "anchor_ms": ms(now)}
    assert totals_period("yesterday", now)["period"] == "day"
    last = totals_period("last month", now)
    assert datetime.fromtimestamp(last["anchor_ms"] / 1000, CHICAGO).month == 11
    custom = totals_period("from friday to sunday", now)
    assert custom["period"] == "custom"
    assert custom["end_ms"] - custom["start_ms"] == 3 * 24 * H


def it_reads_the_services_date_and_custom_times():
    from custom_components.annotations import totals_args  # noqa: PLC0415

    args = totals_args({"period": "day", "date": date(2026, 11, 1)}, CHICAGO)
    assert args["anchor_ms"] == ms(local(2026, 11, 1, 12))
    args = totals_args(
        {
            "period": "custom",
            "start": datetime(2026, 12, 1),
            "end": datetime(2026, 12, 2),
        },
        CHICAGO,
    )
    assert args["end_ms"] - args["start_ms"] == 24 * H
