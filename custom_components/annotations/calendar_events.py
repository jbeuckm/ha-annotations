"""Annotations as calendar events, and calendar edits back to annotation
fields. Pure, so it is tested without Home Assistant."""

from __future__ import annotations

from datetime import date, datetime, time, timedelta, tzinfo
from typing import Any

from .pricing import usage_text

# Calendar events need an end after the start; a moment shows as one minute.
POINT_MINUTES = 1


def to_event(
    annotation: dict[str, Any],
    zone: tzinfo,
    names: dict[str, str] | None = None,
    units: dict[str, str] | None = None,
) -> dict[str, Any]:
    start = datetime.fromtimestamp(annotation["start"] / 1000, zone)
    end = (
        datetime.fromtimestamp(annotation["end"] / 1000, zone)
        if annotation["end"] is not None
        else start + timedelta(minutes=POINT_MINUTES)
    )
    lines = [annotation["note"]] if annotation["note"] else []
    if annotation["tags"]:
        lines.append("Tags: " + ", ".join(annotation["tags"]))
    if annotation["entity_ids"]:
        lines.append("Entities: " + ", ".join(annotation["entity_ids"]))
    used = usage_text(annotation, names or {}, units or {})
    if used:
        # What each meter used, and what it cost at the Energy prices.
        lines.append("Used: " + used)
    return {
        "uid": annotation["id"],
        "summary": annotation["label"],
        "start": start,
        "end": end,
        "description": "\n".join(lines) or None,
    }


def _ms(value: datetime | date, zone: tzinfo) -> int:
    if not isinstance(value, datetime):
        value = datetime.combine(value, time(0), zone)
    elif value.tzinfo is None:
        value = value.replace(tzinfo=zone)
    return int(value.timestamp() * 1000)


def from_event(event: dict[str, Any], zone: tzinfo) -> dict[str, Any]:
    """Calendar fields (summary, dtstart, dtend, description) to annotation
    fields. 'Tags:' and 'Entities:' lines in the description are read back,
    so an edit in the Calendar panel keeps them; the 'Used:' line is
    dropped."""
    fields: dict[str, Any] = {}
    if "summary" in event:
        fields["label"] = event["summary"]
    start = event.get("dtstart")
    end = event.get("dtend")
    if start is not None:
        fields["start_ms"] = _ms(start, zone)
    if end is not None:
        end_ms = _ms(end, zone)
        point = start is not None and end_ms - fields["start_ms"] <= (
            POINT_MINUTES * 60_000
        )
        fields["end_ms"] = None if point else end_ms
    if "description" in event:
        note: list[str] = []
        for line in (event.get("description") or "").splitlines():
            lower = line.strip().lower()
            if lower.startswith("tags:"):
                fields["tags"] = line.split(":", 1)[1]
            elif lower.startswith("used:"):
                continue  # computed when read, never saved as a note
            elif lower.startswith("entities:"):
                fields["entity_ids"] = [
                    e.strip() for e in line.split(":", 1)[1].split(",") if e.strip()
                ]
            else:
                note.append(line)
        fields["note"] = "\n".join(note).strip()
    return fields


def resolve_entities(entries: list[str], names: dict[str, str]) -> list[str]:
    """Entity ids for an 'Entities:' line, which people type by name too
    ("Gas meter"). `names` maps entity ids to friendly names; an entry that
    is neither is kept as typed, to be refused with its name."""
    by_name = {name.casefold(): entity_id for entity_id, name in names.items()}
    out = []
    for entry in entries:
        if entry in names:
            out.append(entry)
        else:
            out.append(by_name.get(entry.casefold(), entry))
    return out
