"""Logbook (Activity) lines for annotations that say what was annotated.

`event.annotation`'s own entries only say "Created" or "Deleted"; these add
the label, the entities and the time to its activity."""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from .const import DOMAIN, EVENT_LOGGED

_VERBS = {"create": "created", "update": "changed", "delete": "deleted"}


def message(data: dict[str, Any], names: dict[str, str], zone) -> str | None:
    """'created “shower” on Water meter and Gas meter, 07:05–07:20'."""
    verb = _VERBS.get(data.get("action", ""))
    if verb is None or "label" not in data:
        return None

    def clock(ms: float) -> str:
        return datetime.fromtimestamp(ms / 1000, zone).strftime("%H:%M")

    entities = [names.get(e, e) for e in data.get("entity_ids") or []]
    on = ""
    if entities:
        on = " on " + (
            entities[0]
            if len(entities) == 1
            else ", ".join(entities[:-1]) + " and " + entities[-1]
        )
    span = clock(data["start"])
    if data.get("end") is not None and data["end"] != data["start"]:
        span += f"–{clock(data['end'])}"
    return f"{verb} “{data['label']}”{on}, {span}"


@callback
def async_describe_events(
    hass: HomeAssistant,
    async_describe_event: Callable[[str, str, Callable[[Event], dict]], None],
) -> None:
    @callback
    def describe(event: Event) -> dict[str, str]:
        data = event.data
        names = {}
        for entity_id in data.get("entity_ids") or []:
            state = hass.states.get(entity_id)
            names[entity_id] = state.name if state else entity_id
        text = message(data, names, dt_util.get_default_time_zone())
        described = {"name": "Annotation", "message": text or ""}
        entity_id = er.async_get(hass).async_get_entity_id(
            "event", DOMAIN, _unique_id(hass)
        )
        if entity_id:
            described["entity_id"] = entity_id
        return described

    async_describe_event(DOMAIN, EVENT_LOGGED, describe)


def _unique_id(hass: HomeAssistant) -> str:
    entries = hass.config_entries.async_entries(DOMAIN)
    return f"{entries[0].entry_id}_events" if entries else ""
