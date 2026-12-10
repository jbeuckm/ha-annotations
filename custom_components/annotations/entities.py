"""Find the entity a spoken phrase means ("the gas", "dryer power",
"living room temperature"). Pure: give it (entity_id, name, attributes)."""

from __future__ import annotations

import re
from typing import Any

_STOP = {"the", "my", "a", "an", "of", "in", "on", "usage", "use", "meter", "sensor"}
_NUMERIC_DOMAINS = ("sensor.", "number.", "input_number.")


def _words(text: str) -> set[str]:
    return {w for w in re.split(r"[^a-z0-9]+", text.lower()) if w and w not in _STOP}


def resolve_entity(
    query: str, candidates: list[tuple[str, str, dict[str, Any]]], limit: int = 3
) -> list[str]:
    """Entity ids best matching `query`, best first. An exact entity id wins.
    Words match the name, the entity id and the device class; numeric sensors
    with history are preferred, cumulative meters for usage words."""
    query = query.strip().lower()
    ids = {entity_id for entity_id, _n, _a in candidates}
    if query in ids:
        return [query]
    wanted = _words(query)
    if not wanted:
        return []
    usage_words = {"gas", "water", "energy", "electricity", "used", "consumption"}
    scored: list[tuple[float, str]] = []
    for entity_id, name, attributes in candidates:
        if not entity_id.startswith(_NUMERIC_DOMAINS):
            continue
        have = _words(name) | _words(entity_id)
        device_class = str(attributes.get("device_class") or "")
        have |= _words(device_class)
        hits = len(wanted & have)
        if not hits:
            continue
        score = hits / len(wanted)
        if attributes.get("state_class") in ("total", "total_increasing") and (
            wanted & usage_words or "usage" in query
        ):
            score += 0.25
        if attributes.get("unit_of_measurement"):
            score += 0.05
        scored.append((score, entity_id))
    scored.sort(key=lambda item: (-item[0], item[1]))
    return [entity_id for _s, entity_id in scored[:limit]]
