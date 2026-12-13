"""Compare any interval with a past one of the same length: the interval
before it, the same time last week, month or year, or one from a chosen
start. Per meter: what it used in each and the change in amount and cost.

The windows are pure (no Home Assistant imports); `async_compare` reads
history and prices through costs.Pricer.
"""

from __future__ import annotations

import calendar
import contextlib
from datetime import datetime, timedelta
from typing import Any

AGAINST = ("previous", "week", "month", "year", "custom")

# History read before a window, for the reading in force at its start.
LEAD_MS = 3_600_000


def _shift_months(day: datetime, months: int) -> datetime:
    """The same wall-clock time `months` earlier or later, its day clamped
    to the month's length (31 March less a month is 28 or 29 February)."""
    index = day.year * 12 + day.month - 1 + months
    year, month = index // 12, index % 12 + 1
    last = calendar.monthrange(year, month)[1]
    return day.replace(year=year, month=month, day=min(day.day, last))


def _wall(day: datetime) -> datetime:
    """`day`'s wall-clock time with its own UTC offset (after arithmetic
    across a change of clocks)."""
    if day.tzinfo is None:
        return day
    return datetime.combine(day.date(), day.timetz().replace(tzinfo=None), day.tzinfo)


def compare_window(
    start: datetime,
    end: datetime,
    against: str = "previous",
    custom_start: datetime | None = None,
) -> tuple[datetime, datetime]:
    """The past interval to compare [start, end) with. `previous` is as long
    and just before; `week`, `month` and `year` are the same wall-clock
    times a week, a calendar month or a year earlier; `custom` starts at
    `custom_start` and is as long."""
    if end <= start:
        raise ValueError("An interval needs a start before its end")
    length = end - start
    if against == "previous":
        return start - length, start
    if against == "week":
        return _wall(start - timedelta(days=7)), _wall(end - timedelta(days=7))
    if against == "month":
        return _shift_months(start, -1), _shift_months(end, -1)
    if against == "year":
        return _shift_months(start, -12), _shift_months(end, -12)
    if against == "custom":
        if custom_start is None:
            raise ValueError("A custom comparison needs its start")
        return custom_start, custom_start + length
    raise ValueError(f"Unknown comparison: {against}")


def change(now: float | None, before: float | None) -> dict[str, Any] | None:
    """{abs, pct}: now less before, and as a % of before (None from 0)."""
    if now is None or before is None:
        return None
    return {
        "abs": round(now - before, 4),
        "pct": round((now - before) / before * 100, 1) if before else None,
    }


def level_mean(
    points: list[tuple[float, float | None]], start_ms: float, end_ms: float
):
    """A level's (temperature, humidity) mean over [start, end], weighting
    each reading by how long it held; None without readings."""
    pts = [(t, v) for t, v in points if v is not None]
    if not pts:
        return None
    total = weight = 0.0
    value = None
    for t, v in pts:
        if t <= start_ms:
            value = v
    cursor = start_ms
    for t, v in pts:
        if t <= start_ms:
            continue
        if t >= end_ms:
            break
        if value is not None:
            total += value * (t - cursor)
            weight += t - cursor
        value, cursor = v, t
    if value is not None and end_ms > cursor:
        total += value * (end_ms - cursor)
        weight += end_ms - cursor
    return round(total / weight, 3) if weight else None


def row(
    entity_id: str,
    kind: str,
    unit: str,
    now: dict[str, Any],
    then: dict[str, Any],
) -> dict[str, Any]:
    """One entity's comparison: its amount (or a level's mean) and cost in
    each interval, and the change."""
    same_currency = (
        now.get("currency") is None
        or then.get("currency") is None
        or now.get("currency") == then.get("currency")
    )
    return {
        "entity_id": entity_id,
        "kind": kind,
        "unit": unit,
        "now": now,
        "then": then,
        "change": {
            "amount": change(now.get("amount"), then.get("amount")),
            "cost": change(now.get("cost"), then.get("cost"))
            if same_currency
            else None,
        },
    }


async def async_compare(
    hass,
    entity_ids: list[str],
    start_ms: int,
    end_ms: int,
    against: str = "previous",
    custom_start_ms: int | None = None,
    elapsed: bool = True,
    now_ms: int | None = None,
) -> dict[str, Any]:
    """Each entity over [start, end) beside a past interval of the same
    length. With `elapsed` (the default) an interval still in progress is
    compared only as far as it has got: so far against the same part of the
    past one."""
    from . import costs as _costs  # noqa: PLC0415
    from . import manager as _manager  # noqa: PLC0415
    from .bumps import detect_mode  # noqa: PLC0415
    from .pricing import amount_unit, is_cost_meter  # noqa: PLC0415
    from .usage import counter_usage, is_power, power_energy  # noqa: PLC0415

    zone = _manager.dt_util.get_default_time_zone()
    as_dt = lambda ms: datetime.fromtimestamp(ms / 1000, zone)  # noqa: E731
    ms = lambda d: int(d.timestamp() * 1000)  # noqa: E731
    now_ms = now_ms if now_ms is not None else ms(_manager.dt_util.now())
    past_start, past_end = compare_window(
        as_dt(start_ms),
        as_dt(end_ms),
        against,
        as_dt(custom_start_ms) if custom_start_ms is not None else None,
    )
    window = (start_ms, end_ms)
    before = (ms(past_start), ms(past_end))
    so_far = elapsed and start_ms < now_ms < end_ms
    if so_far:
        window = (start_ms, now_ms)
        before = (before[0], before[0] + (now_ms - start_ms))
    pricer = _costs.Pricer(hass, await _costs.async_energy_prefs(hass))

    async def measure(entity_id: str, attrs: dict, lo: int, hi: int):
        points = await pricer.series(entity_id, lo - LEAD_MS, hi)
        if detect_mode(attrs) == "counter":
            clean = [(t, v) for t, v in points if v is not None]
            amount = counter_usage(clean, lo, hi) if clean else None
            kind = "money" if is_cost_meter(attrs) else "meter"
        elif is_power(attrs):
            found = power_energy(points, lo, hi)
            amount = found["energy"] if found else None
            kind = "power"
        else:
            return "level", {"mean": level_mean(points, lo, hi)}
        out: dict[str, Any] = {"amount": None if amount is None else round(amount, 4)}
        cost = None
        source = pricer.source_for(entity_id)
        if amount:
            if kind == "meter" and source and source.get("meter") == entity_id:
                with contextlib.suppress(*_costs._ERRORS):  # noqa: SLF001
                    found = await _costs._async_meter_cost(  # noqa: SLF001
                        pricer, source, clean, lo, hi
                    )
                    # Priced reading by reading; one with use before its
                    # price's history is only a lower bound: priced whole
                    # below instead.
                    if found is not None and found[2] is None:
                        cost = {"cost": found[0], "currency": found[1]}
            if cost is None:
                with contextlib.suppress(*_costs._ERRORS):  # noqa: SLF001
                    cost = await pricer.part(entity_id, amount, lo, hi)
        elif amount == 0 and source is not None and kind != "money":
            # Nothing used costs nothing.
            cost = {"cost": 0.0, "currency": pricer.currency}
        if cost is not None:
            out["cost"] = round(cost["cost"], 4)
            out["currency"] = cost["currency"]
            if cost.get("approx"):
                out["approx"] = cost["approx"]
        elif kind == "money" and amount is not None:
            out["cost"] = out["amount"]
        return kind, out

    rows = []
    for entity_id in entity_ids:
        attrs = pricer.attributes(entity_id)
        if not attrs:
            continue
        try:
            kind, now = await measure(entity_id, attrs, *window)
            _, then = await measure(entity_id, attrs, *before)
        except _costs._ERRORS:  # noqa: SLF001
            continue
        unit = (
            amount_unit(attrs)
            if kind != "level"
            else str(attrs.get("unit_of_measurement") or "")
        )
        if kind == "level":
            item = row(entity_id, kind, unit, now, then)
            item["change"]["amount"] = change(now.get("mean"), then.get("mean"))
            rows.append(item)
        else:
            rows.append(row(entity_id, kind, unit, now, then))
    return {
        "start": window[0],
        "end": window[1],
        "compare_start": before[0],
        "compare_end": before[1],
        "against": against,
        "so_far": so_far,
        "currency": pricer.currency,
        "rows": rows,
    }
