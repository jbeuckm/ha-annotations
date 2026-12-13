"""A text entity for a quick note from anywhere: set it (a dashboard's
entities card, a phone widget, the Companion app, an automation's
text.set_value) and a general annotation is made at that moment, labelled
with what was typed."""

from __future__ import annotations

from homeassistant.components.text import TextEntity, TextMode
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.restore_state import RestoreEntity
from homeassistant.util import dt as dt_util

from .const import MAX_LABEL, MAX_NOTE
from .manager import async_create


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([QuickNote(entry)])


def note_fields(text: str) -> dict | None:
    """A typed note as an annotation's label and note: the first line (cut
    to the label's length) is the label; the rest, or the whole text when
    it was cut, is the note. None for nothing but spaces."""
    text = text.strip()
    if not text:
        return None
    first, _, rest = text.partition("\n")
    first = first.strip()
    label = first[:MAX_LABEL].rstrip()
    note = rest.strip()
    if len(first) > MAX_LABEL:
        # Cut: the whole of it is kept as the note.
        note = text
    return {"label": label, "note": note[:MAX_NOTE]}


class QuickNote(TextEntity, RestoreEntity):
    """Shows the last note; setting it saves a new general annotation."""

    _attr_has_entity_name = True
    _attr_translation_key = "quick_note"
    _attr_icon = "mdi:note-edit-outline"
    _attr_mode = TextMode.TEXT
    _attr_native_min = 0
    _attr_native_max = 255
    _attr_should_poll = False

    def __init__(self, entry: ConfigEntry) -> None:
        self._attr_unique_id = f"{entry.entry_id}_quick_note"
        self._attr_native_value = ""

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        if last is not None and last.state not in ("unknown", "unavailable"):
            self._attr_native_value = last.state

    async def async_set_value(self, value: str) -> None:
        fields = note_fields(value)
        if fields is not None:
            now = dt_util.utcnow()
            await async_create(
                self.hass,
                {
                    **fields,
                    "entity_ids": [],
                    "start_ms": int(now.timestamp() * 1000),
                    "end_ms": None,
                    "tags": ["quick note"],
                },
            )
        self._attr_native_value = value
        self.async_write_ha_state()
