"""An event entity that fires when an annotation is created, changed or
deleted: it shows in History and the Logbook, and automations can trigger on
it ("when an annotation labelled dryer is created …")."""

from __future__ import annotations

from homeassistant.components.event import EventEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import DOMAIN, EVENT_CHANGED, KEY_STORE

EVENT_TYPES = ["created", "updated", "deleted", "renamed", "imported"]
_ACTIONS = {
    "create": "created",
    "update": "updated",
    "delete": "deleted",
    "rename": "renamed",
    "import": "imported",
}


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([AnnotationEvents(entry)])


def event_data(annotation: dict | None, annotation_id: str) -> dict:
    """Attributes for an annotation event, times in local ISO 8601."""
    if annotation is None:
        return {"annotation_id": annotation_id}
    zone = dt_util.get_default_time_zone()

    def iso(ms):
        if ms is None:
            return None
        return dt_util.utc_from_timestamp(ms / 1000).astimezone(zone).isoformat()

    return {
        "annotation_id": annotation["id"],
        "label": annotation["label"],
        "entity_ids": annotation["entity_ids"],
        "start": iso(annotation["start"]),
        "end": iso(annotation["end"]),
        "tags": annotation["tags"],
    }


class AnnotationEvents(EventEntity):
    _attr_has_entity_name = True
    _attr_translation_key = "annotation"
    _attr_icon = "mdi:tag-text-outline"
    _attr_event_types = EVENT_TYPES

    def __init__(self, entry: ConfigEntry) -> None:
        self._attr_unique_id = f"{entry.entry_id}_events"

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(self.hass.bus.async_listen(EVENT_CHANGED, self._changed))

    async def _changed(self, event: Event) -> None:
        kind = _ACTIONS.get(event.data.get("action", ""))
        if kind is None:
            return
        annotation_id = event.data.get("id", "")
        annotation = None
        store = self.hass.data.get(DOMAIN, {}).get(KEY_STORE)
        if store is not None and annotation_id and kind in ("created", "updated"):
            annotation = await self.hass.async_add_executor_job(
                store.get, annotation_id
            )
        self._trigger_event(kind, event_data(annotation, annotation_id))
        self.async_write_ha_state()
