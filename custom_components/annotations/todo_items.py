"""'What was that?' prompts as items on a Home Assistant to-do list, so they
can be answered from the To-do panel, a to-do card or by voice ("add …").
Pure helpers; the entity lives in todo.py.

Rename an item to what it was and it is saved as an annotation with that
label. Check it off (or delete it) without renaming and it is dismissed.
"""

from __future__ import annotations

from typing import Any

PREFIX = "What was that? "


def item_summary(description: str) -> str:
    return PREFIX + description


def item_description(suggestions: list[dict[str, Any]]) -> str:
    guesses = [
        f"{'maybe ' if s.get('source') == 'typical' else ''}{s['label']} "
        f"({round(s['confidence'] * 100)}%)"
        for s in suggestions
    ]
    lines = []
    if guesses:
        lines.append("Looks like: " + ", ".join(guesses) + ".")
    lines.append(
        "Rename this item to what it was to save it as an annotation, or "
        "check it off to dismiss it."
    )
    return "\n".join(lines)


def decide(original_summary: str, summary: str | None, completed: bool):
    """What an edit to an item means: ("answer", label), ("dismiss",) or
    None (nothing to do yet)."""
    text = " ".join((summary or "").split())
    if text and text != " ".join(original_summary.split()):
        # Edited the description but kept the question: not an answer.
        if text.startswith(PREFIX.strip()):
            return ("dismiss",) if completed else None
        return ("answer", text)
    return ("dismiss",) if completed else None
