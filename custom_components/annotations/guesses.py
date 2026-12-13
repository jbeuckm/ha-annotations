"""Guesses for unlabeled changes: "Looks like: Shower?", offered only where
you are already looking (a change you tap or drag across, the unlabeled
list), from your own labels.

A guess is one of your labels with at least `MIN_EXAMPLES` labelled
examples on that meter (one-offs never count), matching well enough
(`MIN_CONFIDENCE`), and not one you said "No" to for that change. A guess
never saves anything: "Yes" fills in the editor and you still save. Pure.
"""

from __future__ import annotations

from typing import Any

from .model import label_key
from .priors import OWN_MIN_EXAMPLES

# Learned from at least this many of your labelled annotations on the meter.
MIN_EXAMPLES = OWN_MIN_EXAMPLES
# Offered from this confidence: lower than the chart's own marks (0.6), as
# it is only shown on a change you are looking at, with how sure it is.
MIN_CONFIDENCE = 0.35
LIKELY = 0.6
# Shown at most, best first.
MAX_GUESSES = 2
# A "No" is remembered for a change starting within this of the one said.
SAME_CHANGE_MS = 3 * 60_000
# At most this many "No"s are kept, the newest.
MAX_REJECTED = 2000


def likelihood(confidence: float) -> str:
    """ "likely" or "maybe"."""
    return "likely" if confidence >= LIKELY else "maybe"


def offerable(
    suggestions: list[dict[str, Any]],
    rejected: list[str] | None = None,
    entity_ids: list[str] | None = None,
    start_ms: float | None = None,
    starters: bool = False,
) -> list[dict[str, Any]]:
    """The guesses to offer for a change: your own labels learned from at
    least MIN_EXAMPLES examples and at least MIN_CONFIDENCE alike, minus
    any said "No" to for this change, each with `likelihood`. Starter
    guesses only when that option is on (as before)."""
    out = []
    for s in suggestions:
        own = s.get("source") == "yours"
        if own:
            count = s.get("count", len(s.get("examples") or []))
            if count < MIN_EXAMPLES or s["confidence"] < MIN_CONFIDENCE:
                continue
        elif not starters:
            continue
        if (
            rejected
            and start_ms is not None
            and is_rejected(rejected, entity_ids or [], start_ms, s["label"])
        ):
            continue
        out.append({**s, "likelihood": likelihood(s["confidence"])})
    return out[:MAX_GUESSES]


def reject_key(entity_id: str, start_ms: float, label: str) -> str:
    return f"{entity_id}|{int(start_ms)}|{label_key(label)}"


def is_rejected(
    rejected: list[str], entity_ids: list[str], start_ms: float, label: str
) -> bool:
    """Whether "No" was said to `label` for a change starting near
    `start_ms` on any of `entity_ids`."""
    key = label_key(label)
    for item in rejected:
        entity_id, at, said = _split(item)
        if (
            said == key
            and entity_id in entity_ids
            and abs(at - start_ms) <= SAME_CHANGE_MS
        ):
            return True
    return False


def _split(item: str) -> tuple[str, float, str]:
    entity_id, at, label = (item.split("|", 2) + ["", "", ""])[:3]
    try:
        return entity_id, float(at), label
    except ValueError:
        return entity_id, float("nan"), label


def plural(label: str, count: int) -> str:
    """ "6 showers", "1 shower", "3 × Dryer at 3 am"."""
    if count == 1:
        return f"1 {label.lower() if label.isalpha() else label}"
    if label.isalpha():
        word = label.lower()
        return f"{count} {word if word.endswith('s') else word + 's'}"
    return f"{count} × {label}"


def reason(label: str, count: int, typical_amount: str | None, when: str | None) -> str:
    """ "like your 6 showers: ~15 ft³, mornings"."""
    parts = [p for p in (f"~{typical_amount}" if typical_amount else "", when) if p]
    head = f"like your {plural(label, count)}"
    return f"{head}: {', '.join(parts)}" if parts else head
