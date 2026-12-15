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
        "usage": usage_items(
            [
                {
                    "entity_id": "sensor.water_meter",
                    "key": "water",
                    "unit": "gal",
                    "amount": gal,
                    "cost": cost,
                    "currency": "USD" if cost is not None else None,
                    "cost_meter": False,
                }
            ]
            if gal
            else []
        ),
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
    assert rows["shower"]["amounts"] == {"sensor.water_meter": 38}
    assert rows["shower"]["units"] == {"sensor.water_meter": "gal"}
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
    assert shower["change"]["amounts"]["sensor.water_meter"]["abs"] == pytest.approx(20)
    # Only last period: kept, at zero now.
    gone = rows["dishwasher"]
    assert gone["count"] == 0 and gone["change"]["count"]["pct"] == -100.0
    # Nothing before: no %.
    new = compare(now, {})[0]
    assert new["change"]["cost"]["pct"] is None


def part(entity_id, key, unit, amount, cost, **flags):
    return {
        "entity_id": entity_id,
        "key": key,
        "unit": unit,
        "amount": amount,
        "cost": cost,
        "currency": "USD" if cost is not None else None,
        "cost_meter": False,
        **flags,
    }


def it_shows_each_meter_and_costs_each_carrier_once():
    # The sauna on the solar gateway's power (at grid price), the grid
    # import meter and the grid cost meter: two kWh figures side by side,
    # one electricity cost, the cost meter's.
    items = usage_items(
        [
            part("sensor.gateway", "electricity", "kWh", 1.5, 0.18, grid_price=True),
            part("sensor.grid", "electricity", "kWh", 1.52, 0.19, source_meter=True),
            part("sensor.grid_cost", "electricity", "", None, 1.75, cost_meter=True),
            part("sensor.water", "water", "gal", 5, None),
        ]
    )
    assert items["meters"] == [
        {"entity_id": "sensor.gateway", "unit": "kWh", "amount": 1.5},
        {"entity_id": "sensor.grid", "unit": "kWh", "amount": 1.52},
        {"entity_id": "sensor.water", "unit": "gal", "amount": 5},
    ]
    by_key = {i["key"]: i for i in items["carriers"]}
    assert by_key["electricity"]["amount"] == 1.52
    assert by_key["electricity"]["cost"] == 1.75
    assert by_key["water"]["cost"] is None


def it_never_adds_kwh_from_two_meters():
    # The tester's row: gateway 1.5 kWh and grid 1.52 kWh, not 3.02 kWh.
    a = {
        "label": "Sauna",
        "start": 0,
        "created": 0,
        "entity_ids": ["sensor.gateway", "sensor.grid"],
        "usage": usage_items(
            [
                part(
                    "sensor.gateway", "electricity", "kWh", 1.5, 0.18, grid_price=True
                ),
                part(
                    "sensor.grid", "electricity", "kWh", 1.52, 0.19, source_meter=True
                ),
            ]
        ),
    }
    row = group([a], usage)["sauna"]
    assert row["amounts"] == {"sensor.gateway": 1.5, "sensor.grid": 1.52}
    # The Energy source meter's cost, once.
    assert row["cost"] == pytest.approx(0.19)
    # Without it, the power sensor's.
    alone = {
        **a,
        "usage": usage_items([part("sensor.gateway", "electricity", "kWh", 1.5, 0.18)]),
    }
    assert group([alone], usage)["sauna"]["cost"] == pytest.approx(0.18)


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
    return SimpleNamespace(hass=hass, store=store, series=series)


def totals(house, **kw):
    return asyncio.run(costs.async_totals(house.hass, **kw))


def it_totals_a_week_per_label_with_cost_and_comparison(house):
    found = totals(house, period="week")
    assert found["start"] == ms(DAY0)
    rows = {r["key"]: r for r in found["rows"]}
    assert rows["bath"]["label"] == "bath"
    assert rows["bath"]["count"] == 7
    assert rows["bath"]["amounts"] == {"sensor.water_meter": 140}
    assert found["units"] == {"sensor.water_meter": "gal"}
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
    # The 5 gal leak; the shower and bath are labeled.
    assert rest["amounts"] == {"sensor.water_meter": pytest.approx(5)}
    assert rest["cost"] == pytest.approx(0.05)
    assert rest["partial_since"] is None
    assert rest["previous"]["amounts"] == {"sensor.water_meter": pytest.approx(5)}


def it_heads_totals_with_each_meters_whole_use(house):
    found = totals(house, period="day", anchor_ms=ms(local(2026, 12, 9, 12)))
    # Shower 10 + bath 20 + the 5 gal leak: labeled and not, all of it.
    assert found["meters"] == [
        {
            "entity_id": "sensor.water_meter",
            "kind": "water",
            "unit": "gal",
            "now": {
                "amount": pytest.approx(35),
                "cost": pytest.approx(0.35),
                "currency": "USD",
                "partial_since": None,
                "hourly": False,
                "from_ms": None,
                "approx": None,
                "gap": None,
            },
            "previous": {
                "amount": pytest.approx(35),
                "cost": pytest.approx(0.35),
                "currency": "USD",
                "partial_since": None,
                "hourly": False,
                "from_ms": None,
                "approx": None,
                "gap": None,
            },
        }
    ]
    # Not left on the Unlabeled row.
    assert "meters" not in found["rows"][-1]


def it_orders_the_headline_by_kind():
    from custom_components.annotations.costs import headline

    entry = {"amount": 1.0, "unit": "x", "cost": None, "currency": None}
    found = headline(
        {
            "sensor.water": {**entry, "kind": "water"},
            "sensor.gas": {**entry, "kind": "gas"},
            "sensor.grid": {**entry, "kind": "electricity"},
        },
        {"sensor.old": {**entry, "kind": None}},
    )
    assert [m["entity_id"] for m in found] == [
        "sensor.grid",
        "sensor.gas",
        "sensor.water",
        "sensor.old",
    ]
    assert found[-1]["now"] is None and found[0]["previous"] is None


def it_keeps_the_headlines_costs_finer_than_cents_to_add_them_up():
    from custom_components.annotations.costs import headline

    # Three meters at $1.294 each: $3.88 in all, as the Unlabeled row of a
    # period with no labels rounds it, not 3 × $1.29 = $3.87.
    entry = {"amount": 1.0, "unit": "x", "cost": 1.294, "currency": "USD"}
    found = headline(
        {
            "sensor.water": {**entry, "kind": "water"},
            "sensor.gas": {**entry, "kind": "gas"},
            "sensor.grid": {**entry, "kind": "electricity"},
        },
        {},
    )
    assert round(sum(m["now"]["cost"] for m in found), 2) == round(3 * 1.294, 2)


def it_prices_unlabeled_use_where_it_can(house, monkeypatch):
    # A water price sensor whose history starts on Wednesday, Dec 9.
    since = ms(DAY0) + 2 * 24 * H
    house.series["sensor.water_price"] = [(since, 0.01)]

    async def prefs(_hass):
        return {
            "energy_sources": [
                {
                    "type": "water",
                    "stat_energy_from": "sensor.water_meter",
                    "stat_cost": None,
                    "entity_energy_price": "sensor.water_price",
                    "number_energy_price": None,
                }
            ]
        }

    monkeypatch.setattr(costs, "async_energy_prefs", prefs)
    found = totals(house, period="week")
    rest = found["rows"][-1]
    # 7 leaks of 5 gal: 5 since the price, 2 before it at the earliest
    # known price, marked ≈.
    assert rest["amounts"] == {"sensor.water_meter": pytest.approx(35)}
    assert rest["cost"] == pytest.approx(0.35)
    assert rest["partial_since"] is None
    assert rest["approx"] == "earliest"
    # The week before had no price at all: the earliest known price, ≈.
    assert rest["previous"]["cost"] == pytest.approx(0.35)
    meters = {m["entity_id"]: m for m in found["meters"]}
    assert meters["sensor.water_meter"]["previous"]["approx"] == "earliest"


def it_compares_with_hourly_statistics_where_history_began_later(house, monkeypatch):
    # State history only from Wednesday, Dec 9; hourly statistics (a
    # running sum at each hour) go back to before last week.
    since = ms(DAY0) + 2 * 24 * H
    full = house.series["sensor.water_meter"]
    house.series["sensor.water_meter"] = [p for p in full if p[0] >= since]

    def held(t):
        value = None
        for at, v in full:
            if at <= t:
                value = v
        return value

    async def stat_rows(_hass, _entity_id, lo, hi):
        start = int(lo // H * H)
        return [
            {"start": t, "sum": held(t + H - 1), "state": None, "mean": None}
            for t in range(start, int(hi), H)
            if held(t + H - 1) is not None
        ]

    monkeypatch.setattr(manager, "_async_stat_rows", stat_rows)
    found = totals(house, period="week", compare="elapsed")
    meters = {m["entity_id"]: m for m in found["meters"]}
    water = meters["sensor.water_meter"]
    # Last week to the same point (Monday to Sunday noon): 6 days of 35 gal
    # and Sunday's morning 15, from the statistics, marked hourly.
    assert water["previous"]["amount"] == pytest.approx(6 * 35 + 15)
    assert water["previous"]["hourly"] is True
    assert water["previous"]["cost"] == pytest.approx(2.25)
    # The Unlabeled row has last week's figure: not "new".
    rest = next(r for r in found["rows"] if r.get("unlabeled"))
    assert rest["previous"]["amounts"] == {"sensor.water_meter": pytest.approx(35)}


def it_measures_from_where_statistics_begin_inside_the_period(house, monkeypatch):
    # No state history last week, and statistics only from last Thursday.
    since = ms(DAY0) + 2 * 24 * H
    begin = ms(DAY0) - 4 * 24 * H
    full = house.series["sensor.water_meter"]
    house.series["sensor.water_meter"] = [p for p in full if p[0] >= since]

    def held(t):
        value = None
        for at, v in full:
            if at <= t:
                value = v
        return value

    async def stat_rows(_hass, _entity_id, lo, hi):
        return [
            {"start": t, "sum": held(t + H - 1), "state": None, "mean": None}
            for t in range(max(int(lo // H * H), begin), int(hi), H)
        ]

    monkeypatch.setattr(manager, "_async_stat_rows", stat_rows)
    found = totals(house, period="week")
    water = {m["entity_id"]: m for m in found["meters"]}["sensor.water_meter"]
    assert water["previous"]["from_ms"] == pytest.approx(begin + H, abs=H)
    assert water["previous"]["hourly"] is True
    assert water["previous"]["amount"] > 0


def it_points_out_a_jump_in_unlabeled_use(house):
    # One reading 824 gal above the last on Thursday at 08:12.
    at = ms(DAY0) + 3 * 24 * H + 8 * H + 12 * M
    old = house.series["sensor.water_meter"]
    before = [v for t, v in old if t < at][-1]
    house.series["sensor.water_meter"] = sorted(
        [(t, v + 824 if t > at else v) for t, v in old] + [(at, before + 824)]
    )
    rest = totals(house, period="week")["rows"][-1]
    assert rest["jumps"] == [
        {"entity_id": "sensor.water_meter", "at": at, "amount": 824, "unit": "gal"}
    ]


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


def _utility_history(house, monkeypatch, until):
    """The water meter's readings only from Wednesday 03:10; before that,
    a utility's import kept as statistics ("util:water", with its own cost
    at 2¢ a gallon), up to `until`, as the Energy dashboard has it."""
    full = house.series["sensor.water_meter"]
    since = ms(DAY0) + 2 * 24 * H
    house.series["sensor.water_meter"] = [p for p in full if p[0] >= since]

    def held(t):
        value = None
        for at, v in full:
            if at <= t:
                value = v
        return value

    async def no_rows(*_a):
        return []

    async def sums(_hass, ids, lo, hi):
        ends = range(int(lo // H * H) + H, min(int(hi), until) + 1, H)
        out = {}
        for stat_id in ids:
            rate = 0.02 if stat_id.endswith("_cost") else 1.0
            out[stat_id] = [(t, rate * held(t - 1)) for t in ends if held(t - 1)]
        return out

    async def unit(_hass, _stat_id):
        return "gal"

    async def prefs(_hass):
        return {
            "energy_sources": [
                {
                    "type": "water",
                    "stat_energy_from": "sensor.water_meter",
                    "stat_cost": None,
                    "entity_energy_price": None,
                    "number_energy_price": 0.01,
                },
                {
                    "type": "water",
                    "stat_energy_from": "util:water",
                    "stat_cost": "util:water_cost",
                    "entity_energy_price": None,
                    "number_energy_price": None,
                },
            ]
        }

    monkeypatch.setattr(manager, "_async_stat_rows", no_rows)
    monkeypatch.setattr(costs, "_async_stat_sums", sums)
    monkeypatch.setattr(costs, "_async_stat_unit", unit)
    monkeypatch.setattr(costs, "async_energy_prefs", prefs)


def it_takes_a_meters_earlier_use_from_its_utility_statistics(house, monkeypatch):
    _utility_history(house, monkeypatch, until=ms(DAY0) + 2 * 24 * H + 3 * H)
    found = totals(house, period="week", compare="elapsed")
    water = {m["entity_id"]: m for m in found["meters"]}["sensor.water_meter"]
    # Last week to Sunday noon, wholly from the utility: 6 days of 35 gal
    # and Sunday morning's 15, at the utility's own cost (2¢), hourly.
    assert water["previous"]["amount"] == pytest.approx(6 * 35 + 15)
    assert water["previous"]["cost"] == pytest.approx(0.02 * (6 * 35 + 15))
    assert water["previous"]["hourly"] is True
    assert water["previous"]["from_ms"] is None
    assert water["previous"]["gap"] is None
    # This week: the utility to Wednesday 03:00 (70 gal at 2¢), the meter
    # from 03:10 on (170 gal at 1¢).
    assert water["now"]["from_ms"] is None
    assert water["now"]["gap"] is None
    assert water["now"]["amount"] == pytest.approx(70 + 170)
    assert water["now"]["cost"] == pytest.approx(1.40 + 1.70)


def it_says_hours_neither_source_has(house, monkeypatch):
    _utility_history(house, monkeypatch, until=ms(DAY0) + 24 * H)
    found = totals(house, period="week", compare="elapsed")
    water = {m["entity_id"]: m for m in found["meters"]}["sensor.water_meter"]
    assert water["now"]["gap"] == [
        ms(DAY0) + 24 * H,
        ms(DAY0) + 2 * 24 * H + 3 * H + 10 * M,
    ]


def it_keeps_a_meter_missing_from_the_state_machine(house, monkeypatch):
    # After a restart the water meter's integration hasn't loaded yet: no
    # state, but the recorder has its last attributes. Its use, its label
    # rows and the headline keep it.
    states = house.hass.states
    get = states.get
    states.get = lambda e: None if e == "sensor.water_meter" else get(e)
    asked = []

    async def last(_hass, entity_id):
        asked.append(entity_id)
        return dict(WATER) if entity_id == "sensor.water_meter" else {}

    monkeypatch.setattr(costs, "_async_last_attributes", last)
    found = totals(house, period="week")
    assert "sensor.water_meter" in asked
    assert [m["entity_id"] for m in found["meters"]] == ["sensor.water_meter"]
    shower = next(r for r in found["rows"] if r["label"] == "Shower")
    assert shower["amounts"]["sensor.water_meter"] > 0
    assert shower["cost"] is not None


def it_gives_no_change_against_a_lower_bound(house, monkeypatch):
    _utility_history(house, monkeypatch, until=ms(DAY0) + 24 * H)
    found = totals(house, period="week", compare="elapsed")
    rest = next(r for r in found["rows"] if r.get("unlabeled"))
    # This week has hours with no readings: at least, so not compared.
    assert rest["short"] is True
    assert rest["change"]["cost"] is None
    assert rest["change"]["amounts"] == {"sensor.water_meter": None}


def it_compares_so_far_to_the_same_time_of_day_across_a_change_of_clocks(house):
    # Clocks went back on 1 Nov 2026: November has a 25-hour day. Month so
    # far at 4:04 PM on Dec 14 is against Nov 14 at 4:04 PM, as the week
    # is against Dec 7 at 4:04 PM, not an hour earlier.
    now = ms(local(2026, 12, 14, 16, 4))
    month = totals(house, period="month", compare="elapsed", now_ms=now)
    assert month["so_far"] is True
    assert month["previous_end"] == ms(local(2026, 11, 14, 16, 4))
    week = totals(house, period="week", anchor_ms=now, compare="elapsed", now_ms=now)
    assert week["previous_end"] == ms(local(2026, 12, 7, 16, 4))
