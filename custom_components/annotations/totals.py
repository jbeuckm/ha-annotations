"""Totals per label over a period, compared with the period before. Pure:
no Home Assistant imports.

Labels are grouped as everywhere else (case and spacing don't count). An
annotation counts in the period it starts in. Its usage is each meter's
amount, per meter: a solar gateway's power and the grid import meter both
measure the sauna, so their kWh are shown side by side, never added. Its
cost and use count each energy carrier once, from the meter that prices it:
the label's chosen meter, else the most specific (`specific.rank`).
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, time, timedelta
from typing import Any

from .model import first_spelling, label_key
from .specific import pick

PERIODS = ("day", "week", "month", "custom")
UNLABELED_KEY = "__unlabeled__"


def _midnight(day: datetime) -> datetime:
    return datetime.combine(day.date(), time(0), day.tzinfo)


def _month(day: datetime, months: int) -> datetime:
    index = day.year * 12 + day.month - 1 + months
    return datetime(index // 12, index % 12 + 1, 1, tzinfo=day.tzinfo)


def period_bounds(
    period: str,
    anchor: datetime,
    start: datetime | None = None,
    end: datetime | None = None,
) -> tuple[datetime, datetime, datetime, datetime]:
    """(start, end, previous start, previous end) of the day, week (from
    Monday) or month holding `anchor`, in its time zone, midnight to
    midnight: a day across a change to or from summer time is 23 or 25
    hours. A custom period is [start, end), and the one before it is as
    long, just before."""
    if period == "custom":
        if start is None or end is None or end <= start:
            raise ValueError("A custom period needs a start before its end")
        return start, end, start - (end - start), start
    day = _midnight(anchor)
    if period == "day":
        first, after, before = day, day + timedelta(days=1), day - timedelta(days=1)
    elif period == "week":
        first = day - timedelta(days=day.weekday())
        after, before = first + timedelta(days=7), first - timedelta(days=7)
    elif period == "month":
        first = _month(day, 0)
        after, before = _month(day, 1), _month(day, -1)
    else:
        raise ValueError(f"Unknown period: {period}")
    # Wall-clock arithmetic keeps midnight; normalise each to its own offset.
    fix = lambda d: datetime.combine(d.date(), time(0), anchor.tzinfo)  # noqa: E731
    return fix(first), fix(after), fix(before), fix(first)


def usage_items(
    parts: list[dict[str, Any]], chosen: str | None = None
) -> dict[str, list[dict[str, Any]]]:
    """One annotation's usage from its parts, each {entity_id, key (its
    energy carrier, or itself), unit, amount, cost, currency, cost_meter,
    source_meter, grid_price, specific}: `meters`, each meter's amount
    [{entity_id, unit, amount}]; and `carriers`, one figure per carrier
    [{key, unit, amount, cost, currency, entity_id}] from the meter that
    prices it (`specific.rank`: the label's `chosen` meter, else the most
    specific), so a device and the whole house aren't both counted."""
    meters = [
        {"entity_id": p["entity_id"], "unit": p["unit"], "amount": p["amount"]}
        for p in parts
        if not p.get("cost_meter") and p.get("amount") is not None and p["unit"]
    ]
    groups: dict[str, list[dict[str, Any]]] = {}
    for part in parts:
        groups.setdefault(part["key"], []).append(part)
    carriers = []
    for key, items in groups.items():
        metered = [i for i in items if not i.get("cost_meter") and i.get("amount")]
        costed = [i for i in items if i.get("cost") is not None]
        priced = pick(costed, chosen) if costed else None
        if priced is not None and not priced.get("cost_meter") and priced["amount"]:
            best = priced
        else:
            best = pick(metered, chosen) if metered else None
        counted = priced or best
        carriers.append(
            {
                "key": key,
                "unit": best["unit"] if best else "",
                "amount": best["amount"] if best else None,
                "cost": priced["cost"] if priced else None,
                "currency": priced["currency"] if priced else None,
                "entity_id": counted["entity_id"] if counted else None,
            }
        )
    return {"meters": meters, "carriers": carriers}


def _add(row: dict[str, Any], usage: dict[str, list[dict[str, Any]]]) -> None:
    for item in usage["meters"]:
        entity_id = item["entity_id"]
        row["amounts"][entity_id] = row["amounts"].get(entity_id, 0.0) + item["amount"]
        row["units"][entity_id] = item["unit"]
    carriers = usage["carriers"]
    for item in carriers:
        if item.get("entity_id") and (item["cost"] is not None or item["amount"]):
            priced_by = row.setdefault("priced_by", {})
            priced_by[item["entity_id"]] = priced_by.get(item["entity_id"], 0) + 1
    costs = [i for i in carriers if i["cost"] is not None]
    if any(i["amount"] for i in carriers) and not costs:
        row["unpriced"] += 1
    for item in costs:
        if row["currency"] in (None, item["currency"]):
            row["currency"] = item["currency"]
            row["cost"] = (row["cost"] or 0.0) + item["cost"]


def group(
    annotations: list[dict[str, Any]],
    usage: Callable[[dict[str, Any]], dict[str, list[dict[str, Any]]]],
    include_one_offs: bool = True,
) -> dict[str, dict[str, Any]]:
    """Rows by label key: {label, count, one_offs, amounts {meter: total},
    units {meter: unit}, cost, currency, unpriced (annotations with use but
    no price), why (the reason one has no price), entity_ids}."""
    by_key: dict[str, list[dict[str, Any]]] = {}
    for annotation in annotations:
        if annotation.get("one_off") and not include_one_offs:
            continue
        by_key.setdefault(label_key(annotation["label"]), []).append(annotation)
    rows = {}
    for key, found in by_key.items():
        row: dict[str, Any] = {
            "key": key,
            "label": first_spelling(found),
            "count": len(found),
            "one_offs": sum(1 for a in found if a.get("one_off")),
            "amounts": {},
            "cost": None,
            "currency": None,
            "unpriced": 0,
            "why": None,
            "units": {},
            "entity_ids": sorted({e for a in found for e in a.get("entity_ids") or []}),
        }
        for annotation in found:
            _add(row, usage(annotation))
            if row["why"] is None and annotation.get("cost_missing"):
                row["why"] = next(iter(annotation["cost_missing"].values()))
        rows[key] = row
    return rows


def _change(now: float | None, before: float | None) -> dict[str, Any] | None:
    if now is None and before is None:
        return None
    now, before = now or 0.0, before or 0.0
    return {
        "abs": round(now - before, 4),
        "pct": round((now - before) / before * 100, 1) if before else None,
    }


def _round(row: dict[str, Any]) -> dict[str, Any]:
    out = dict(row)
    out["amounts"] = {u: round(v, 3) for u, v in row["amounts"].items()}
    if row.get("cost") is not None:
        out["cost"] = round(row["cost"], 2)
    return out


def compare(
    current: dict[str, dict[str, Any]], previous: dict[str, dict[str, Any]]
) -> list[dict[str, Any]]:
    """Each label's row with its previous period's figures and the change,
    absolute and in % (None when there was nothing before). Labels only in
    the previous period are kept, with zero now. Costliest first, then
    most often; Unlabeled last."""
    out = []
    for key in list(current) + [k for k in previous if k not in current]:
        before = previous.get(key)
        row = current.get(key) or {
            **before,
            "count": 0,
            "one_offs": 0,
            "amounts": {},
            "cost": None,
            "unpriced": 0,
            "why": None,
            "partial_since": None,
            "jumps": [],
        }
        row = _round(row)
        prev = _round(before) if before else None
        row["previous"] = (
            {
                k: prev.get(k)
                for k in (
                    "count",
                    "amounts",
                    "cost",
                    "currency",
                    "partial_since",
                    "hourly",
                    "short",
                )
            }
            if prev
            else {
                "count": 0,
                "amounts": {},
                "cost": None,
                "currency": None,
                "partial_since": None,
                "hourly": None,
            }
        )
        row["units"] = {**(before or {}).get("units", {}), **row.get("units", {})}
        meters = set(row["amounts"]) | set(row["previous"]["amounts"])
        # Like for like only: a side measured over part of the period
        # (readings begin late, or hours with none) or priced for part of
        # it is a lower bound, and no change is worked out against it.
        short = bool(row.get("short") or row["previous"].get("short"))
        partial = bool(row.get("partial_since") or row["previous"]["partial_since"])
        row["change"] = {
            "count": _change(row["count"], row["previous"]["count"]),
            "cost": _change(row["cost"], row["previous"]["cost"])
            if not short
            and not partial
            and (
                row["currency"] in (None, row["previous"]["currency"])
                or row["previous"]["currency"] is None
            )
            else None,
            "amounts": {
                u: None
                if short
                else _change(row["amounts"].get(u), row["previous"]["amounts"].get(u))
                for u in sorted(meters)
            },
        }
        out.append(row)
    out.sort(
        key=lambda r: (
            r["key"] == UNLABELED_KEY,
            -(r["cost"] or 0),
            -r["count"],
            r["label"].lower(),
        )
    )
    return out
