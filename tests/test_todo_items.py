"""Tests for answering "What was that?" from Home Assistant's To-do list."""

from __future__ import annotations

from custom_components.annotations.todo_items import (
    decide,
    item_description,
    item_summary,
)

ORIGINAL = item_summary("12 ft³ on Gas, 10:06–10:18")


class DescribeTodoItems:
    def it_asks_the_question_with_the_change(self):
        assert ORIGINAL == "What was that? 12 ft³ on Gas, 10:06–10:18"

    def it_lists_the_best_guesses_and_how_to_answer(self):
        text = item_description(
            [
                {"label": "shower", "confidence": 0.78, "source": "yours"},
                {"label": "furnace cycle", "confidence": 0.2, "source": "typical"},
            ]
        )
        assert text.startswith("Looks like: shower (78%), maybe furnace cycle (20%).")
        assert "Rename this item" in text

    def it_saves_a_renamed_item_with_that_label(self):
        assert decide(ORIGINAL, "  shower ", completed=False) == ("answer", "shower")
        assert decide(ORIGINAL, "shower", completed=True) == ("answer", "shower")

    def it_dismisses_an_item_checked_off_unchanged(self):
        assert decide(ORIGINAL, ORIGINAL, completed=True) == ("dismiss",)

    def it_does_nothing_for_other_edits(self):
        assert decide(ORIGINAL, ORIGINAL, completed=False) is None
        assert decide(ORIGINAL, ORIGINAL + " hmm", completed=False) is None
        assert decide(ORIGINAL, "", completed=False) is None


def it_puts_the_time_first_so_a_short_title_still_shows_it():
    assert (
        item_summary("12 ft³ on Gas meter", "7:56–8:05 PM")
        == "What was that? 7:56–8:05 PM · 12 ft³ on Gas meter"
    )
