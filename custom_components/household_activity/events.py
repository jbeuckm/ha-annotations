"""Pure helpers: history to points, grouping bumps into events, notification
action ids and the Data Points note for a labelled event.

No Home Assistant imports, so everything here is unit tested directly.
Times are epoch milliseconds unless a name says otherwise.
"""

from __future__ import annotations

from datetime import datetime, tzinfo
from typing import Any

from .const import ACTION_PREFIX

_UNUSABLE = {"unknown", "unavailable", "none", ""}


def _to_ms(value: Any) -> float:
    if isinstance(value, datetime):
        return value.timestamp() * 1000
    return float(value)


def states_to_points(states: list[Any]) -> list[tuple[float, float | None]]:
    """Turn recorder states into ``(ms, value)`` points.

    Accepts State-like objects (``.state`` and ``.last_changed``) or dicts with
    ``state`` and ``last_changed``/``lu``. Unusable states become ``None`` so
    the bump finder treats them as gaps rather than as readings.
    """
    points: list[tuple[float, float | None]] = []
    for item in states:
        if isinstance(item, dict):
            raw = item.get("state")
            when = item.get("last_changed", item.get("lu"))
        else:
            raw = getattr(item, "state", None)
            when = getattr(item, "last_changed", None)
        if when is None:
            continue
        ms = _to_ms(when)
        if raw is None or str(raw).strip().lower() in _UNUSABLE:
            points.append((ms, None))
            continue
        try:
            points.append((ms, float(raw)))
        except (TypeError, ValueError):
            points.append((ms, None))
    points.sort(key=lambda point: point[0])
    return points


def settled(bumps: list[dict[str, Any]], now_ms: float, settle_ms: float) -> list:
    """Drop bumps that may still be running (ended within ``settle_ms``)."""
    return [bump for bump in bumps if now_ms - bump["end"] >= settle_ms]


def group_bumps(
    bumps_by_meter: dict[str, list[dict[str, Any]]], slack_ms: float
) -> list[dict[str, Any]]:
    """Merge bumps on any meters that overlap (within ``slack_ms``) into events.

    Each event is ``{"start", "end", "meters": {entity_id: {"amount", "start",
    "end"}}}``. Two bumps on the same meter inside one event are summed. Events
    come back oldest first.
    """
    flat = [
        (bump["start"], bump["end"], entity_id, bump)
        for entity_id, bumps in bumps_by_meter.items()
        for bump in bumps
    ]
    flat.sort(key=lambda item: (item[0], item[1], item[2]))
    events: list[dict[str, Any]] = []
    for start, end, entity_id, bump in flat:
        current = events[-1] if events else None
        if current is None or start > current["end"] + slack_ms:
            current = {"start": start, "end": end, "meters": {}}
            events.append(current)
        current["end"] = max(current["end"], end)
        meter = current["meters"].get(entity_id)
        if meter is None:
            current["meters"][entity_id] = {
                "amount": bump["amount"],
                "start": start,
                "end": end,
            }
        else:
            meter["amount"] += bump["amount"]
            meter["start"] = min(meter["start"], start)
            meter["end"] = max(meter["end"], end)
    return events


def spans_overlap(
    a_start: float, a_end: float, b_start: float, b_end: float, slack_ms: float
) -> bool:
    """True when two spans overlap or are within ``slack_ms`` of each other."""
    return a_start <= b_end + slack_ms and b_start <= a_end + slack_ms


def encode_action(event_id: str, label: str | None = None) -> str:
    """Notification action id for labelling (or, without a label, ignoring)."""
    if label is None:
        return f"{ACTION_PREFIX}|{event_id}|ignore"
    return f"{ACTION_PREFIX}|{event_id}|label|{label}"


def parse_action(action: str) -> tuple[str, str, str | None] | None:
    """Return ``(event_id, "label"|"ignore", label)`` or None if not ours."""
    parts = action.split("|", 3)
    if len(parts) < 3 or parts[0] != ACTION_PREFIX or not parts[1]:
        return None
    if parts[2] == "ignore" and len(parts) == 3:
        return parts[1], "ignore", None
    if parts[2] == "label" and len(parts) == 4 and parts[3].strip():
        return parts[1], "label", parts[3].strip()
    return None


def normalize_label(label: str) -> str:
    """Trim and collapse whitespace; labels are matched case-insensitively."""
    return " ".join(label.split())


def record_payload(
    event: dict[str, Any], label: str, zone: tzinfo, note: str | None = None
) -> dict[str, Any]:
    """Service data for ``hass_datapoints.record`` that stores the label as a
    range note tagged with the activity and linked to the event's meters."""

    def iso(ms: float) -> str:
        return datetime.fromtimestamp(ms / 1000, zone).isoformat(timespec="seconds")

    payload: dict[str, Any] = {
        "message": label,
        "date": iso(event["start"]),
        "tags": [label],
        "entity_ids": sorted(event["meters"]),
        "icon": "mdi:tag-outline",
    }
    if event["end"] > event["start"]:
        payload["end_date"] = iso(event["end"])
    if note:
        payload["annotation"] = note
    return payload


def describe_event(
    event: dict[str, Any], names: dict[str, str], units: dict[str, str], zone: tzinfo
) -> str:
    """One line for a notification: "Gas meter 18 ft³, 17:21–17:33"."""
    start = datetime.fromtimestamp(event["start"] / 1000, zone)
    end = datetime.fromtimestamp(event["end"] / 1000, zone)
    amounts = []
    for entity_id in sorted(event["meters"]):
        amount = event["meters"][entity_id]["amount"]
        unit = units.get(entity_id, "")
        text = f"{names.get(entity_id, entity_id)} {round(amount, 2):g}"
        amounts.append(f"{text} {unit}".rstrip())
    span = f"{start:%H:%M}–{end:%H:%M}" if end > start else f"{start:%H:%M}"
    return f"{', '.join(amounts)}, {span}"


def meter_step(points: list[tuple[float, float | None]]) -> float | None:
    """The meter's resolution: its smallest positive change between readings."""
    step: float | None = None
    previous: float | None = None
    for _t, value in points:
        if value is None:
            continue
        if previous is not None:
            diff = round(value - previous, 9)
            if diff > 0 and (step is None or diff < step):
                step = diff
        previous = value
    return step


def is_significant(
    group: dict[str, Any],
    steps: dict[str, float],
    min_steps: float,
    min_duration_ms: float,
) -> bool:
    """Big enough to ask about: long enough, and on some meter at least
    `min_steps` of that meter's increments. A meter with no known step passes."""
    if group["end"] - group["start"] < min_duration_ms:
        return False
    for entity_id, seen in group["meters"].items():
        step = steps.get(entity_id)
        if not step or seen["amount"] >= min_steps * step - 1e-9:
            return True
    return False


def _close(a: float, b: float, tolerance: float) -> bool:
    if a == b:
        return True
    if a <= 0 or b <= 0:
        return False
    return max(a, b) / min(a, b) <= 1 + tolerance


def is_similar(
    a: dict[str, Any],
    b: dict[str, Any],
    tolerance: float,
    duration_slack_ms: float,
) -> bool:
    """Same meters, amounts within `tolerance` of each other, and durations
    within `tolerance` or `duration_slack_ms`, whichever is looser."""
    if set(a["meters"]) != set(b["meters"]):
        return False
    for entity_id, seen in a["meters"].items():
        if not _close(seen["amount"], b["meters"][entity_id]["amount"], tolerance):
            return False
    da = a["end"] - a["start"]
    db = b["end"] - b["start"]
    return abs(da - db) <= max(duration_slack_ms, tolerance * max(da, db))
