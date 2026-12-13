"""Validation for annotation fields. Pure: no Home Assistant imports.

An annotation is a label over a time span, or at a point in time when it has
no end, usually on one or more entities. One made in the Calendar panel may
have no entities until they are linked later. Times are epoch milliseconds.
"""

from __future__ import annotations

import re
from typing import Any

from .const import MAX_ENTITIES, MAX_LABEL, MAX_NOTE, MAX_TAGS

_ENTITY_ID = re.compile(r"^[a-z0-9_]+\.[a-z0-9_]+$")
FIELDS = (
    "start_ms",
    "end_ms",
    "label",
    "note",
    "tags",
    "entity_ids",
    "color",
    "source_id",
    "amount",
    "parts",
    "one_off",
)


class InvalidAnnotation(ValueError):
    """A field is missing or out of range."""


def display_name(entity_id: str, state: Any) -> str:
    """An entity's name as the panel shows it: its friendly name, with a
    device-derived "gas_meter Reading" read as "gas meter Reading"."""
    attrs = getattr(state, "attributes", None) or {}
    name = attrs.get("friendly_name") or getattr(state, "name", None)
    return str(name).replace("_", " ") if name else entity_id


def clean_text(value: Any) -> str:
    return " ".join(str(value or "").split())


def label_key(label: Any) -> str:
    """A label as it is grouped and matched: case and spacing don't count,
    so "Shower" and "shower" are one known change."""
    return " ".join(str(label or "").split()).lower()


def first_spelling(annotations: list[dict[str, Any]]) -> str:
    """The label as it was first written, from annotations that share it
    (whatever their case): how it is shown, and how a new one is saved."""
    first = min(
        annotations, key=lambda a: (a.get("created") or a.get("start") or 0, a["start"])
    )
    return first["label"]


def learnable(annotations: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Annotations the library learns from: not one-offs ("Don't learn from
    this": the plumber's visit, a broken pipe), which stay out of the
    Library, guesses and merges."""
    return [a for a in annotations if not a.get("one_off")]


def clean_tags(tags: Any) -> list[str]:
    if tags is None:
        return []
    if isinstance(tags, str):
        tags = tags.split(",")
    out: list[str] = []
    seen: set[str] = set()
    for tag in tags:
        clean = clean_text(tag)
        if clean and clean.lower() not in seen:
            seen.add(clean.lower())
            out.append(clean[:MAX_LABEL])
    if len(out) > MAX_TAGS:
        raise InvalidAnnotation(f"At most {MAX_TAGS} tags")
    return out


def clean_entity_ids(entity_ids: Any) -> list[str]:
    if isinstance(entity_ids, str):
        entity_ids = [entity_ids]
    out: list[str] = []
    for entity_id in entity_ids or []:
        entity_id = str(entity_id).strip().lower()
        if not _ENTITY_ID.match(entity_id):
            raise InvalidAnnotation(f"Not an entity id: {entity_id}")
        if entity_id not in out:
            out.append(entity_id)
    if len(out) > MAX_ENTITIES:
        raise InvalidAnnotation(f"At most {MAX_ENTITIES} entities")
    return out


def clean_parts(value: Any, entity_ids: list[str]) -> dict[str, dict]:
    """Per-entity parts of an annotation: how much each entity changed and
    over which span, {entity_id: {amount, start_ms, end_ms}}. Parts for
    entities not on the annotation are dropped."""
    if not value:
        return {}
    if isinstance(value, list):
        value = {p.get("entity_id"): p for p in value if isinstance(p, dict)}
    if not isinstance(value, dict):
        raise InvalidAnnotation("Parts are {entity_id: {amount, start_ms, end_ms}}")
    out: dict[str, dict] = {}
    for entity_id, part in value.items():
        if entity_id not in entity_ids or not isinstance(part, dict):
            continue

        def num(key: str, cast=float, part=part, entity_id=entity_id):
            raw = part.get(key)
            if raw is None:
                return None
            try:
                return cast(raw)
            except (TypeError, ValueError) as err:
                raise InvalidAnnotation(f"Part {entity_id}: bad {key}") from err

        out[entity_id] = {
            "amount": num("amount"),
            "start_ms": num("start_ms", int),
            "end_ms": num("end_ms", int),
        }
    return out


def validate(data: dict[str, Any], current: dict[str, Any] | None = None) -> dict:
    """Clean `data` into stored fields. With `current`, it is a partial update
    and missing fields keep their current values."""
    unknown = set(data) - set(FIELDS)
    if unknown:
        raise InvalidAnnotation(f"Unknown fields: {', '.join(sorted(unknown))}")
    merged = {**(current or {}), **data}
    label = clean_text(merged.get("label"))
    if not label:
        raise InvalidAnnotation("A label is required")
    if len(label) > MAX_LABEL:
        raise InvalidAnnotation(f"Labels are at most {MAX_LABEL} characters")
    note = str(merged.get("note") or "").strip()
    if len(note) > MAX_NOTE:
        raise InvalidAnnotation(f"Notes are at most {MAX_NOTE} characters")
    if merged.get("start_ms") is None:
        raise InvalidAnnotation("A start time is required")
    start = int(merged["start_ms"])
    end = merged.get("end_ms")
    end = None if end is None else int(end)
    if end is not None and end < start:
        raise InvalidAnnotation("The end is before the start")
    if end == start:
        end = None
    color = merged.get("color") or None
    if color is not None and not re.match(r"^#[0-9a-fA-F]{6}$", str(color)):
        raise InvalidAnnotation("Colors are #rrggbb")
    source_id = merged.get("source_id") or None
    if source_id is not None and len(str(source_id)) > 128:
        raise InvalidAnnotation("Source ids are at most 128 characters")
    amount = merged.get("amount")
    amount = None if amount is None else float(amount)
    entity_ids = clean_entity_ids(merged.get("entity_ids"))
    parts = clean_parts(merged.get("parts"), entity_ids)
    if amount is not None and entity_ids and entity_ids[0] not in parts:
        parts[entity_ids[0]] = {"amount": amount, "start_ms": None, "end_ms": None}
    if amount is None and entity_ids and entity_ids[0] in parts:
        amount = parts[entity_ids[0]]["amount"]
    return {
        "one_off": bool(merged.get("one_off")),
        "parts": parts,
        "amount": amount,
        "source_id": None if source_id is None else str(source_id),
        "start_ms": start,
        "end_ms": end,
        "label": label,
        "note": note,
        "tags": clean_tags(merged.get("tags")),
        "entity_ids": entity_ids,
        "color": color,
    }
