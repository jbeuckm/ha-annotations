"""A "Mark now" button: one press notes that something happened at this
moment, on the entities chosen in the options (or as a general annotation
when none are). Label it later in the panel or the List."""

from __future__ import annotations

from homeassistant.components.button import ButtonEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import CONF_MARK_ENTITIES, CONF_MARK_LABEL, DEFAULT_MARK_LABEL
from .manager import async_create


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([MarkNow(entry)])


def mark_fields(options: dict, now_ms: int) -> dict:
    """The moment a press saves, from the options."""
    label = str(options.get(CONF_MARK_LABEL) or DEFAULT_MARK_LABEL).strip()
    return {
        "label": label or DEFAULT_MARK_LABEL,
        "entity_ids": list(options.get(CONF_MARK_ENTITIES) or []),
        "start_ms": now_ms,
        "end_ms": None,
        "note": "",
        "tags": ["marked"],
    }


class MarkNow(ButtonEntity):
    _attr_has_entity_name = True
    _attr_translation_key = "mark_now"
    _attr_icon = "mdi:map-marker-plus-outline"

    def __init__(self, entry: ConfigEntry) -> None:
        self._entry = entry
        self._attr_unique_id = f"{entry.entry_id}_mark_now"

    async def async_press(self) -> None:
        # To the minute, as it is shown (12:00, not 12:00:34).
        now = int(dt_util.utcnow().replace(second=0, microsecond=0).timestamp() * 1000)
        await async_create(self.hass, mark_fields(dict(self._entry.options), now))
