"""Logbook (Activity) lines for annotations that say what was annotated.

`event.annotation`'s own entries only say "Created" or "Deleted"; these add
the label, the entities and the time to its activity."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.util import dt as dt_util

from .const import DOMAIN, EVENT_LOGGED, HOUR12_COUNTRIES
from .detect import clock_span
from .model import display_name

_VERBS = {"create": "created", "update": "changed", "delete": "deleted"}


def message(
    data: dict[str, Any], names: dict[str, str], zone, hour12: bool = False
) -> str | None:
    """'created “shower” on Water meter and Gas meter, 07:05–07:20', or
    '7:05–7:20 AM' on a 12-hour clock."""
    verb = _VERBS.get(data.get("action", ""))
    if verb is None or "label" not in data:
        return None

    entities = [names.get(e, e) for e in data.get("entity_ids") or []]
    on = ""
    if entities:
        on = " on " + (
            entities[0]
            if len(entities) == 1
            else ", ".join(entities[:-1]) + " and " + entities[-1]
        )
    span = clock_span(data["start"], data.get("end"), zone, hour12)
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
            names[entity_id] = display_name(entity_id, state)
        # The clock the integration's other text (notifications, to-do
        # items) uses: HA keeps 12/24 h per user in the browser, so the
        # home's country decides.
        country = getattr(hass.config, "country", None)
        hour12 = isinstance(country, str) and country.upper() in HOUR12_COUNTRIES
        text = message(data, names, dt_util.get_default_time_zone(), hour12)
        described = {"name": "Annotation", "message": text or ""}
        if data.get("entity_id"):
            described["entity_id"] = data["entity_id"]
        return described

    async_describe_event(DOMAIN, EVENT_LOGGED, describe)
