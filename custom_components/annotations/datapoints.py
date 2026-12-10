"""Data Points (hass_datapoints) notes ↔ annotations, field for field.

Pure: no Home Assistant imports, so it is tested on its own.

A Data Points note has a message (up to 10,000 characters), an annotation
(its longer text), entity, device, area and label ids, an icon, a colour,
tags, a timestamp and an optional end. An annotation has a label of at most
64 characters, a note, tags, entities and a colour.

- message → label: its first line, cut to 64 characters. When that is not
  the whole message, the full message starts the note, so nothing is lost.
- annotation → note (after the full message, if any); the same text as
  the message is not repeated.
- device, area and label ids and the icon have no annotation field. The last
  synced note is kept beside the mapping, and a note going back to Data
  Points takes them (and any text or tags the annotation had to shorten)
  from it, so a round trip keeps them.
"""

from __future__ import annotations

import hashlib
import json
import re
import uuid
from datetime import UTC, datetime
from typing import Any

from .const import DATAPOINTS_SOURCE, MAX_ENTITIES, MAX_LABEL, MAX_NOTE, MAX_TAGS
from .model import clean_tags, clean_text

DEFAULT_ICON = "mdi:bookmark"
DEFAULT_COLOR = "#03a9f4"
_ENTITY_ID = re.compile(r"^[a-z0-9_]+\.[a-z0-9_]+$")
_HEX = re.compile(r"^#([0-9a-fA-F]{3,8})$")
_ELLIPSIS = "…"


def to_ms(value: str | None) -> int | None:
    """An ISO timestamp (UTC if it has no offset) as epoch ms, or None."""
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=UTC)
    return round(parsed.timestamp() * 1000)


def to_iso(ms: int | float | None) -> str | None:
    if ms is None:
        return None
    return datetime.fromtimestamp(ms / 1000, UTC).isoformat()


def label_of(message: str) -> str:
    """A message's first line, cut to fit a label."""
    first = next((line for line in message.splitlines() if line.strip()), "")
    label = clean_text(first)
    if len(label) > MAX_LABEL:
        label = label[: MAX_LABEL - 1].rstrip() + _ELLIPSIS
    return label


def color_of(value: Any) -> str | None:
    """A Data Points colour (#rgb, #rrggbb or with alpha) as #rrggbb."""
    match = _HEX.match(str(value or ""))
    if not match:
        return None
    digits = match.group(1)
    if len(digits) in (3, 4):
        digits = "".join(c * 2 for c in digits[:3])
    elif len(digits) in (6, 8):
        digits = digits[:6]
    else:
        return None
    return f"#{digits.lower()}"


def source_id(note_id: str) -> str:
    return f"{DATAPOINTS_SOURCE}{note_id}"


def to_annotation(note: dict[str, Any]) -> dict[str, Any]:
    """A Data Points note as annotation fields (for create or update)."""
    message = str(note.get("message") or "").strip()
    text = str(note.get("annotation") or "").strip()
    tags = _tags(note.get("tags"))
    label = label_of(message) or (tags[0] if tags else "") or "Note"
    paragraphs = []
    if message and clean_text(message) != label:
        paragraphs.append(message)
    if text and text != message:
        paragraphs.append(text)
    start = to_ms(note.get("timestamp"))
    end = to_ms(note.get("end_timestamp"))
    return {
        "start_ms": start,
        "end_ms": end
        if end is not None and start is not None and end > start
        else None,
        "label": label,
        "note": "\n\n".join(paragraphs)[:MAX_NOTE],
        "tags": tags,
        "entity_ids": [
            e
            for e in (str(e).strip().lower() for e in note.get("entity_ids") or [])
            if _ENTITY_ID.match(e)
        ][:MAX_ENTITIES],
        "color": color_of(note.get("color")),
        "source_id": source_id(str(note["id"])),
    }


def _tags(value: Any) -> list[str]:
    try:
        return clean_tags(value)
    except ValueError:
        return clean_tags(list(value)[:MAX_TAGS])


def _shown(annotation: dict[str, Any]) -> dict[str, Any]:
    """The fields of an annotation that sync."""
    return {
        "start": annotation.get("start"),
        "end": annotation.get("end"),
        "label": annotation.get("label"),
        "note": annotation.get("note") or "",
        "tags": list(annotation.get("tags") or []),
        "entity_ids": sorted(annotation.get("entity_ids") or []),
        "color": annotation.get("color"),
    }


def _as_shown(fields: dict[str, Any]) -> dict[str, Any]:
    return _shown(
        {**fields, "start": fields.get("start_ms"), "end": fields.get("end_ms")}
    )


def to_datapoints(
    annotation: dict[str, Any], previous: dict[str, Any] | None = None
) -> dict[str, Any]:
    """An annotation as Data Points fields (message, annotation, timestamp,
    end_timestamp, entity_ids, device_ids, area_ids, label_ids, icon, color,
    tags). `previous` is the note as last synced: what the annotation can't
    hold comes from it, and text it shortened is kept while unchanged."""
    before = _as_shown(to_annotation(previous)) if previous else None
    now = _shown(annotation)
    if before and (before["label"], before["note"]) == (now["label"], now["note"]):
        message = str(previous.get("message") or "")
        text = str(previous.get("annotation") or "")
    else:
        message, text = _split(now["label"], now["note"])
    tags = now["tags"]
    if before and before["tags"] == tags:
        tags = list(previous.get("tags") or [])
    color = now["color"]
    if before and before["color"] == color:
        color = previous.get("color") or color
    return {
        "message": message,
        "annotation": text,
        "timestamp": to_iso(annotation["start"]),
        "end_timestamp": to_iso(annotation.get("end")),
        "entity_ids": list(annotation.get("entity_ids") or []),
        "device_ids": list((previous or {}).get("device_ids") or []),
        "area_ids": list((previous or {}).get("area_ids") or []),
        "label_ids": list((previous or {}).get("label_ids") or []),
        "icon": (previous or {}).get("icon") or DEFAULT_ICON,
        "color": color or DEFAULT_COLOR,
        "tags": tags,
    }


def _split(label: str, note: str) -> tuple[str, str]:
    """Label and note to message and annotation text. A note that starts
    with the full text the label was cut from gives the message back."""
    note = note.strip()
    first, _, rest = note.partition("\n\n")
    if first and clean_text(first) != label and label_of(first) == label:
        return first, rest.strip() or first
    return label, note or label


def record_data(fields: dict[str, Any]) -> dict[str, Any]:
    """Data Points fields as `hass_datapoints.record` service data."""
    data: dict[str, Any] = {
        "message": fields["message"],
        "annotation": fields["annotation"],
        "date": fields["timestamp"],
        "entity_ids": fields["entity_ids"],
        "tags": fields["tags"],
    }
    if fields.get("end_timestamp"):
        data["end_date"] = fields["end_timestamp"]
    for key in ("device_ids", "area_ids", "label_ids"):
        if fields.get(key):
            data[key] = fields[key]
    if fields.get("icon") and fields["icon"] != DEFAULT_ICON:
        data["icon"] = fields["icon"]
    if fields.get("color") and fields["color"] != DEFAULT_COLOR:
        data["color"] = fields["color"]
    return data


def update_kwargs(fields: dict[str, Any]) -> dict[str, Any]:
    """Data Points fields as keyword arguments to its store's
    async_update_event."""
    return {
        "message": fields["message"],
        "annotation": fields["annotation"],
        "entity_ids": fields["entity_ids"],
        "device_ids": fields["device_ids"],
        "area_ids": fields["area_ids"],
        "label_ids": fields["label_ids"],
        "icon": fields["icon"],
        "color": fields["color"],
        "timestamp": fields["timestamp"],
        "end_timestamp": fields["end_timestamp"],
        "clear_end": fields["end_timestamp"] is None,
        "tags": fields["tags"],
    }


def _hash(value: Any) -> str:
    raw = json.dumps(value, sort_keys=True, ensure_ascii=False, default=str)
    return hashlib.sha256(raw.encode()).hexdigest()[:24]


def annotation_hash(annotation: dict[str, Any]) -> str:
    return _hash(_shown(annotation))


def note_hash(note: dict[str, Any]) -> str:
    return _hash(
        {
            "start": to_ms(note.get("timestamp")),
            "end": to_ms(note.get("end_timestamp")),
            "message": note.get("message") or "",
            "annotation": note.get("annotation") or "",
            "tags": list(note.get("tags") or []),
            **{
                key: sorted(note.get(key) or [])
                for key in ("entity_ids", "device_ids", "area_ids", "label_ids")
            },
            "icon": note.get("icon") or DEFAULT_ICON,
            "color": note.get("color") or DEFAULT_COLOR,
        }
    )


def matches(note: dict[str, Any], annotation: dict[str, Any]) -> bool:
    """The note and the annotation say the same: same times and label."""
    fields = to_annotation(note)
    return (
        fields["start_ms"] == annotation.get("start")
        and fields["end_ms"] == annotation.get("end")
        and fields["label"].lower() == str(annotation.get("label") or "").lower()
    )


def export_id(annotation_id: str) -> str:
    """A stable Data Points id for an annotation not synced yet, so exporting
    twice gives the same ids."""
    try:
        return str(uuid.UUID(hex=annotation_id))
    except ValueError:
        return str(uuid.uuid5(uuid.NAMESPACE_URL, f"annotations:{annotation_id}"))


def export_note(
    annotation: dict[str, Any],
    note_id: str,
    previous: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """An annotation as a whole Data Points event, as its store keeps them."""
    return {
        "id": note_id,
        **to_datapoints(annotation, previous),
        "dev": False,
        "automation_id": (previous or {}).get("automation_id"),
    }
