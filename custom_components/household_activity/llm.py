"""Household Activity tools for Home Assistant's administrative LLM API."""

from __future__ import annotations

from typing import TYPE_CHECKING

from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN, KEY_RUNTIME

if TYPE_CHECKING:
    from homeassistant.components.llm import LLMTools
    from homeassistant.helpers.llm import LLMContext


@callback
def async_get_tools(
    hass: HomeAssistant, llm_context: LLMContext, api_id: str
) -> LLMTools | None:
    """Contribute to the HA 2026.11+ administrator tool set only."""
    if api_id != "homeassistant" or KEY_RUNTIME not in hass.data.get(DOMAIN, {}):
        return None
    from homeassistant.components.llm import LLMTools  # noqa: PLC0415

    from .llm_tools import create_tools  # noqa: PLC0415

    return LLMTools(
        tools=create_tools(),
        prompt=(
            "household_activity lists usage events found on the household's meters "
            "that nobody has labelled yet. When the user asks what is waiting to be "
            "labelled, or says what an unexplained event was, call "
            "list_unlabelled_events. To label one, call the household_activity."
            "label_event service with its event_id and the user's label."
        ),
    )
