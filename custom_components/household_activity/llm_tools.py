"""LLM tools: read-only access to the unlabelled-event inbox."""

from __future__ import annotations

from datetime import datetime

import probatio as p
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, Unauthorized
from homeassistant.helpers import llm
from homeassistant.util import dt as dt_util

from .const import DOMAIN, KEY_RUNTIME, STATUS_NEW

LIST_UNLABELLED = p.Schema(
    {
        p.Optional(
            "limit",
            default=10,
            description="How many events to return, newest first.",
        ): p.All(int, p.Range(min=1, max=50)),
    }
)


def summarize(events: list[dict], units: dict[str, str], zone) -> list[dict]:
    """Events as the model sees them: local ISO times and per-meter amounts."""

    def iso(ms: float) -> str:
        return datetime.fromtimestamp(ms / 1000, zone).isoformat(timespec="seconds")

    return [
        {
            "event_id": event["id"],
            "start": iso(event["start"]),
            "end": iso(event["end"]),
            "meters": [
                {
                    "entity_id": entity_id,
                    "amount": round(meter["amount"], 3),
                    "unit": units.get(entity_id),
                }
                for entity_id, meter in sorted(event["meters"].items())
            ],
        }
        for event in events
    ]


class ActivityTool(llm.Tool):
    """Admin-only, read-only adapter around the store."""

    integration = DOMAIN

    def __init__(self, name, description, parameters, handler) -> None:
        self.name = f"{DOMAIN}__{name}"
        self.description = description
        self.parameters = parameters
        self._handler = handler
        self.annotations = llm.ToolAnnotations(
            read_only=True, destructive=False, idempotent=True, open_world=False
        )

    async def async_call(
        self,
        hass: HomeAssistant,
        tool_input: llm.ToolInput,
        llm_context: llm.LLMContext,
    ) -> llm.ToolResult:
        user_id = llm_context.context.user_id if llm_context.context else None
        user = await hass.auth.async_get_user(user_id) if user_id else None
        if user is None or not user.is_admin:
            raise Unauthorized
        runtime = hass.data.get(DOMAIN, {}).get(KEY_RUNTIME)
        if runtime is None:
            raise HomeAssistantError("Household Activity is not set up")
        try:
            args = self.parameters(tool_input.tool_args)
        except p.Invalid as err:
            raise HomeAssistantError(str(err)) from err
        return llm.ToolResult(data=await self._handler(hass, runtime, args))


async def _list_unlabelled(hass: HomeAssistant, runtime, args: dict) -> dict:
    events = await hass.async_add_executor_job(
        runtime.store.list, STATUS_NEW, args["limit"]
    )
    units = {}
    for entity_id in runtime.meters:
        state = hass.states.get(entity_id)
        if state is not None:
            units[entity_id] = state.attributes.get("unit_of_measurement")
    return {
        "events": summarize(events, units, dt_util.get_default_time_zone()),
        "count": len(events),
    }


def create_tools() -> list[llm.Tool]:
    return [
        ActivityTool(
            "list_unlabelled_events",
            "List usage events on the household's meters that have not been labelled "
            "yet, newest first, with their time span and amount per meter.",
            LIST_UNLABELLED,
            _list_unlabelled,
        )
    ]
