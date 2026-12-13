"""Annotations tools for Home Assistant's administrative LLM API."""

from __future__ import annotations

from typing import TYPE_CHECKING

from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN, KEY_STORE

if TYPE_CHECKING:
    from homeassistant.components.llm import LLMTools
    from homeassistant.helpers.llm import LLMContext

PROMPT = (
    "Annotations record what happened on the user's sensors. Never save one the "
    "user has not confirmed.\n"
    "- 'What was that?': call annotations__pending, read the newest change back "
    "(its description) with its best guess from looks_like when there is one "
    "('Looks like your shower'; for source 'typical' say 'maybe'), and when the user says what it was call "
    "annotations__answer with its id and their label.\n"
    "- When the user explains a change they noticed ('the gas just now was my "
    "shower', 'that power spike at 3 was the dryer', 'the temperature drop this "
    "morning was the window'): call annotations__find_change with their words "
    "for the sensor and the time. Read the best candidate back (its "
    "description), ask 'Save as <label>?', and only on yes call "
    "annotations__create with that span. If the candidate has changed_with "
    "(other meters that changed at the same time, like water with the gas "
    "for a shower), say so and save it on all of its entity_ids.\n"
    "- Notes about the household rather than a sensor ('note that we were "
    "away from Friday to Sunday', 'guests are staying this weekend', 'I "
    "changed the furnace filter today'): annotations__note with a short "
    "label and the period in the user's words, then read back the period "
    "it saved. Nothing on a sensor needs finding for these.\n"
    "- 'What did I annotate today?': annotations__list. 'Change that to "
    "laundry' or 'delete that': annotations__update or annotations__delete; "
    "'that' is the most recent annotation (annotation_id 'last').\n"
    "- 'What was that at 3 on the gas?' without saying what it was: "
    "annotations__find_change, then offer its looks_like guess and ask.\n"
    "- 'What do you know about my gas meter?' or 'what uses water?': "
    "annotations__known_changes.\n"
    "- 'How much did showers cost this week?', 'what did the sauna use last "
    "month?': annotations__totals with the period in their words and the "
    "label; say the cost and how it compares with the period before. No "
    "cost means no price is set in the Energy dashboard: say so, don't "
    "estimate one."
)


@callback
def async_get_tools(
    hass: HomeAssistant, llm_context: LLMContext, api_id: str
) -> LLMTools | None:
    """Contribute to the HA 2026.11+ administrator tool set only."""
    if api_id != "homeassistant" or KEY_STORE not in hass.data.get(DOMAIN, {}):
        return None
    from homeassistant.components.llm import LLMTools  # noqa: PLC0415

    from .llm_tools import create_tools  # noqa: PLC0415

    return LLMTools(tools=create_tools(), prompt=PROMPT)
