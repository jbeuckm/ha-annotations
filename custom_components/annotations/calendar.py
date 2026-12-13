"""A calendar of annotations, so they show, and can be made and edited, in
Home Assistant's Calendar panel and calendar cards."""

from __future__ import annotations

import contextlib
from datetime import datetime
from typing import Any

from homeassistant.components.calendar import (
    CalendarEntity,
    CalendarEntityFeature,
    CalendarEvent,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .calendar_events import from_event, resolve_entities, to_event
from .const import EVENT_CHANGED
from .costs import async_with_costs
from .manager import async_create, async_delete, async_list, async_update
from .model import display_name


def _event(
    annotation: dict[str, Any], hass: HomeAssistant | None = None
) -> CalendarEvent:
    names: dict[str, str] = {}
    units: dict[str, str] = {}
    for entity_id in annotation.get("entity_ids") or []:
        state = hass.states.get(entity_id) if hass is not None else None
        if state is not None:
            names[entity_id] = display_name(entity_id, state)
            units[entity_id] = str(state.attributes.get("unit_of_measurement") or "")
    data = to_event(annotation, dt_util.get_default_time_zone(), names, units)
    return CalendarEvent(**data)


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([AnnotationsCalendar(entry)], update_before_add=True)


class AnnotationsCalendar(CalendarEntity):
    """All annotations as events."""

    _attr_has_entity_name = True
    _attr_name = "Annotations"
    _attr_icon = "mdi:tag-text-outline"
    _attr_supported_features = (
        CalendarEntityFeature.CREATE_EVENT
        | CalendarEntityFeature.UPDATE_EVENT
        | CalendarEntityFeature.DELETE_EVENT
    )

    def __init__(self, entry: ConfigEntry) -> None:
        self._attr_unique_id = f"{entry.entry_id}_calendar"
        self._current: CalendarEvent | None = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()

        @callback
        def changed(_event: Event) -> None:
            self.async_schedule_update_ha_state(True)

        self.async_on_remove(self.hass.bus.async_listen(EVENT_CHANGED, changed))

    @property
    def event(self) -> CalendarEvent | None:
        return self._current

    async def async_update(self) -> None:
        """The annotation going on now, else the latest one."""
        now = int(dt_util.utcnow().timestamp() * 1000)
        latest = await async_list(self.hass, end_ms=now, limit=1)
        self._current = _event(latest[0]) if latest else None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        found = await async_list(
            hass,
            start_ms=int(start_date.timestamp() * 1000),
            end_ms=int(end_date.timestamp() * 1000),
            limit=2000,
        )
        # What each cost, at the Energy prices; computed now, not stored.
        with contextlib.suppress(HomeAssistantError, LookupError, ValueError):
            found = await async_with_costs(hass, found)
        return [_event(a, hass) for a in sorted(found, key=lambda a: a["start"])]

    def _fields(self, event: dict[str, Any]) -> dict[str, Any]:
        if event.get("rrule"):
            raise HomeAssistantError(
                "An annotation can't repeat. Make one for each time instead."
            )
        fields = from_event(event, dt_util.get_default_time_zone())
        if "entity_ids" in fields:
            names = {s.entity_id: s.name for s in self.hass.states.async_all()}
            fields["entity_ids"] = resolve_entities(fields["entity_ids"], names)
        return fields

    async def async_create_event(self, **kwargs: Any) -> None:
        fields = self._fields(kwargs)
        fields.setdefault("entity_ids", [])
        await async_create(self.hass, fields, measure=True)

    async def async_update_event(
        self,
        uid: str,
        event: dict[str, Any],
        recurrence_id: str | None = None,
        recurrence_range: str | None = None,
    ) -> None:
        await async_update(self.hass, uid, self._fields(event), measure=True)

    async def async_delete_event(
        self,
        uid: str,
        recurrence_id: str | None = None,
        recurrence_range: str | None = None,
    ) -> None:
        await async_delete(self.hass, uid)
