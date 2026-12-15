"""Grouping "What was that?": similar pending changes as one row. Pure: no
Home Assistant imports.

A furnace, boiler, fridge or pool pump cycles: overnight one gas meter can
queue 17 near-identical burns. They are one row, "17 similar cycles
overnight · Gas meter", that opens to each of them and can be labelled at
once. Changes are similar when they lead on the same meter in the same way
(a gas meter's use, a power sensor's on/off), their size there and length
are alike (within a factor of `RATIO` of the group's median, after a
little slack for a meter's coarse steps), and each starts within `GAP_MS`
of the one before. A group never spans more than `SPAN_MS`.

The other meters a change came with don't split a group: in a real house a
furnace burn often overlaps a tap or the blower's power, so of 24 burns
some are "gas", some "gas + water", some "gas + power". Grouped by the
exact set of meters they made four rows of one furnace. Each change keeps
its own meters when labelled.

Nothing here answers or creates anything: it only arranges the queue.
"""

from __future__ import annotations

import hashlib
from datetime import datetime
from statistics import median
from typing import Any

# Alike: within this factor of the group's median size and length.
RATIO = 2.0
# Slack for meters that count in coarse steps (a gas meter in 2 ft³): a
# share of the median added to both sides before comparing.
SLACK = 0.15
# Each one starts within this long after the one before ends.
GAP_MS = 3 * 3_600_000
# And the whole group within this.
SPAN_MS = 24 * 3_600_000
# At least this many make a group.
MIN_GROUP = 2


def _size(item: dict[str, Any]) -> dict[str, float]:
    """Each meter's amount (one for a single change)."""
    if item.get("parts"):
        return {
            p["entity_id"]: abs(float(p.get("amount") or 0.0)) for p in item["parts"]
        }
    return {item["entity_id"]: abs(float(item.get("amount") or 0.0))}


def _lead(item: dict[str, Any]) -> dict[str, Any]:
    """The part a change leads on: its own meter, how it changed, how much
    and for how long."""
    entity_id = item["entity_id"]
    for part in item.get("parts") or []:
        if part["entity_id"] == entity_id:
            return {
                "entity_id": entity_id,
                "kind": part.get("kind") or item["kind"],
                "amount": abs(float(part.get("amount") or 0.0)),
                "length": part["end_ms"] - part["start_ms"],
            }
    return {
        "entity_id": entity_id,
        "kind": item["kind"],
        "amount": abs(float(item.get("amount") or 0.0)),
        "length": item["end"] - item["start"],
    }


def _alike(value: float, typical: float) -> bool:
    slack = SLACK * typical
    lo, hi = sorted((value + slack, typical + slack))
    if hi <= 0:
        return True
    return lo > 0 and hi / lo <= RATIO


def _fits(item: dict[str, Any], members: list[dict[str, Any]]) -> bool:
    mine = _lead(item)
    leads = [_lead(m) for m in members]
    return _alike(mine["amount"], median(m["amount"] for m in leads)) and _alike(
        mine["length"], median(m["length"] for m in leads)
    )


def meter_set(item: dict[str, Any]) -> tuple[str, ...]:
    return tuple(sorted(item.get("entity_ids") or [item["entity_id"]]))


def group_pending(items: list[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    """Pending changes as runs of similar ones, oldest first within each;
    a change like no other is a run of one. Runs newest first."""
    by_meters: dict[tuple[str, ...], list[dict[str, Any]]] = {}
    for item in items:
        lead = _lead(item)
        by_meters.setdefault((lead["kind"], lead["entity_id"]), []).append(item)
    runs: list[list[dict[str, Any]]] = []
    for found in by_meters.values():
        open_runs: list[list[dict[str, Any]]] = []
        for item in sorted(found, key=lambda i: i["start"]):
            home = None
            for run in open_runs:
                last = run[-1]
                if (
                    item["start"] - last["end"] <= GAP_MS
                    and item["end"] - run[0]["start"] <= SPAN_MS
                    and _fits(item, run)
                ):
                    home = run
                    break
            if home is None:
                open_runs.append([item])
            else:
                home.append(item)
        runs.extend(open_runs)
    runs.sort(key=lambda r: -max(i["end"] for i in r))
    return runs


def period_word(start_ms: float, end_ms: float, zone) -> str:
    """ "overnight", "this morning", "in the afternoon", "in the evening",
    or "" for a run across more of the day than that."""
    a = datetime.fromtimestamp(start_ms / 1000, zone)
    b = datetime.fromtimestamp(end_ms / 1000, zone)
    hours = (end_ms - start_ms) / 3_600_000
    if hours > 14:
        return ""

    def night(d: datetime) -> bool:
        return d.hour >= 21 or d.hour < 7

    if night(a) and night(b):
        return "overnight"
    if a.date() == b.date():
        if a.hour >= 5 and b.hour < 12:
            return "in the morning"
        if a.hour >= 12 and b.hour < 18:
            return "in the afternoon"
        if a.hour >= 17:
            return "in the evening"
    return ""


def group_id(members: list[dict[str, Any]]) -> str:
    """Stable while its members stay the same."""
    text = "|".join(sorted(m["id"] for m in members))
    return hashlib.sha1(text.encode(), usedforsecurity=False).hexdigest()[:12]


def summarize(
    members: list[dict[str, Any]],
    names: dict[str, str],
    units: dict[str, str],
    zone,
) -> dict[str, Any]:
    """One row for a run: {id, count, item_ids, entity_ids, start, end,
    amounts {entity: total}, units, period, title}. The title names the
    meter they lead on by its friendly name: "17 similar cycles overnight ·
    Gas meter"; `entity_ids` are every meter any of them is on, that one
    first."""
    lead = members[0]["entity_id"]
    entity_ids = [lead]
    for member in members:
        for entity_id in meter_set(member):
            if entity_id not in entity_ids:
                entity_ids.append(entity_id)
    amounts: dict[str, float] = {}
    for member in members:
        for entity_id, amount in _size(member).items():
            amounts[entity_id] = amounts.get(entity_id, 0.0) + amount
    start = min(m["start"] for m in members)
    end = max(m["end"] for m in members)
    count = len(members)
    noun = "cycles" if count >= 3 else "changes"
    period = period_word(start, end, zone)
    meters = names.get(lead, lead)
    title = f"{count} similar {noun}{f' {period}' if period else ''} · {meters}"
    return {
        "id": group_id(members),
        "count": count,
        "item_ids": [m["id"] for m in sorted(members, key=lambda m: m["start"])],
        "entity_ids": entity_ids,
        "start": start,
        "end": end,
        "amounts": {e: round(v, 3) for e, v in amounts.items()},
        "units": {e: units.get(e, "") for e in entity_ids},
        "period": period,
        "title": title,
    }
