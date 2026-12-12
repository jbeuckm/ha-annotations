"""Suggest what a change was from the user's past annotations on the same
entity: nearest neighbours on amount, duration and time of day.

Pure. A first step toward a library of known changes; it only orders
suggestions and never saves anything.
"""

from __future__ import annotations

import math
from collections import defaultdict
from datetime import datetime
from typing import Any

_DAY_MINUTES = 1440


# Size decides most: a 0.6 kW draw is not a 6 kW sauna however long it ran,
# and 2 ft³ is not an 18 ft³ shower. Each doubling apart costs this much.
SIZE_WEIGHT = 2.0
# An example saved without a size can't be compared on it: it counts as
# this far off, so it never matches a sized change well.
UNKNOWN_SIZE = 1.2


def _features(start_ms: float, end_ms: float | None, amount: float | None, zone):
    end = end_ms if end_ms is not None else start_ms
    local = datetime.fromtimestamp(start_ms / 1000, zone)
    minute = local.hour * 60 + local.minute
    return (
        math.log2(abs(amount)) if amount else None,
        math.log1p(max(0.0, (end - start_ms) / 60_000)),
        minute,
    )


def _distance(a, b) -> float:
    total = 0.0
    if a[0] is not None and b[0] is not None:
        total += (SIZE_WEIGHT * (a[0] - b[0])) ** 2
    elif a[0] is not None or b[0] is not None:
        total += UNKNOWN_SIZE**2
    total += (a[1] - b[1]) ** 2
    # Time of day wraps, and counts less than size and length: a shower at
    # lunchtime is still a shower.
    minutes = abs(a[2] - b[2])
    minutes = min(minutes, _DAY_MINUTES - minutes)
    total += 0.05 * (minutes / 60) ** 2 / 4
    return math.sqrt(total)


def rank_labels(
    change: dict[str, Any],
    examples: list[dict[str, Any]],
    zone,
    limit: int = 3,
) -> list[dict[str, Any]]:
    """Labels best matching `change` ({start, end, amount}), each with a
    confidence and its closest examples' ids. `examples` are past annotations
    with {id, label, start, end, amount}; amount may be None."""
    if not examples:
        return []
    target = _features(change["start"], change.get("end"), change.get("amount"), zone)
    by_label: dict[str, list[tuple[float, str]]] = defaultdict(list)
    names: dict[str, str] = {}
    for example in examples:
        key = example["label"].lower()
        names.setdefault(key, example["label"])
        features = _features(
            example["start"], example.get("end"), example.get("amount"), zone
        )
        by_label[key].append((_distance(target, features), example["id"]))
    scored = []
    for key, distances in by_label.items():
        distances.sort()
        nearest = [d for d, _ in distances[:3]]
        score = sum(math.exp(-d) for d in nearest) / len(nearest)
        # More examples, more trust: three or more count fully.
        score *= min(1.0, 0.5 + len(distances) / 6)
        scored.append((score, key, [i for _, i in distances[:3]]))
    scored.sort(key=lambda item: -item[0])
    return [
        {"label": names[key], "confidence": round(score, 2), "examples": ids}
        for score, key, ids in scored[:limit]
    ]
