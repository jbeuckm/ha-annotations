"""Annotations: label what happened on your entities, over a span or at a time.

Nothing is created automatically. You pick an entity, mark a span on its
history (or ask the assistant to find the usage you mean), and save a label.
Annotations can be made and seen in Home Assistant's own screens: Calendar,
To-do ("What was that?"), Logbook, History (the event entity), Assist,
notifications, and services for scripts, automations and dashboard buttons.
"""

from __future__ import annotations

from pathlib import Path

import voluptuous as vol
from homeassistant.components import panel_custom
from homeassistant.components.frontend import add_extra_js_url, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED, Platform
from homeassistant.core import (
    CoreState,
    HomeAssistant,
    ServiceCall,
    SupportsResponse,
    callback,
)
from homeassistant.helpers import config_validation as cv

from . import websocket_api
from .const import (
    CONF_DETECT,
    CONF_GUESSES,
    CONF_MORE_INFO,
    CONF_SIDEBAR,
    CONF_SUGGEST_STARTERS,
    DB_FILENAME,
    DEFAULT_MORE_INFO,
    DEFAULT_SIDEBAR,
    DOMAIN,
    FRONTEND_URL,
    KEY_DATAPOINTS,
    KEY_PROMPTER,
    KEY_SETUP_OPTIONS,
    KEY_STORE,
    MAX_LABEL,
    MAX_NOTE,
    MORE_INFO_URL,
    PANEL_COMPONENT,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL_PATH,
)
from .costs import async_totals
from .dp_sync import DatapointsSync
from .manager import async_annotate_change, async_create, async_delete, async_update
from .runtime import Prompter
from .store import AnnotationStore

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [
    Platform.BUTTON,
    Platform.CALENDAR,
    Platform.EVENT,
    Platform.TEXT,
    Platform.TODO,
]

_FIELDS = {
    vol.Optional("end"): cv.datetime,
    vol.Optional("note"): vol.All(cv.string, vol.Length(max=MAX_NOTE)),
    vol.Optional("tags"): vol.All(cv.ensure_list, [cv.string]),
    vol.Optional("color"): cv.string,
}
CREATE_SCHEMA = vol.Schema(
    {
        # Without entities it is a general annotation ("on holiday").
        vol.Optional("entity_id", default=list): cv.entity_ids,
        vol.Required("label"): vol.All(cv.string, vol.Length(min=1, max=MAX_LABEL)),
        vol.Optional("start"): cv.datetime,
        **_FIELDS,
    }
)
UPDATE_SCHEMA = vol.Schema(
    {
        vol.Required("annotation_id"): cv.string,
        vol.Optional("entity_id"): cv.entity_ids,
        vol.Optional("label"): vol.All(cv.string, vol.Length(min=1, max=MAX_LABEL)),
        vol.Optional("start"): cv.datetime,
        **_FIELDS,
    }
)
DELETE_SCHEMA = vol.Schema({vol.Required("annotation_id"): cv.string})
ADD_SCHEMA = vol.Schema(
    {
        vol.Required("label"): vol.All(cv.string, vol.Length(min=1, max=MAX_LABEL)),
        # None: a general annotation ("guests arrived").
        vol.Optional("entity_id", default=list): cv.entity_ids,
        vol.Optional("start"): cv.datetime,
        vol.Optional("end"): cv.datetime,
        # "20 minutes ago", "at 3", "this morning": when it happened.
        vol.Optional("when"): cv.string,
        # How long it lasted: a span ending at `end` (or now), or starting
        # at `start` when that is given.
        vol.Optional("duration"): cv.time_period,
        vol.Optional("note"): vol.All(cv.string, vol.Length(max=MAX_NOTE)),
        vol.Optional("tags"): vol.All(cv.ensure_list, [cv.string]),
        # A one-off isn't learned from: no suggestions, no Library entry.
        vol.Optional("one_off", default=False): cv.boolean,
    }
)
ANNOTATE_CHANGE_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("label"): vol.All(cv.string, vol.Length(min=1, max=MAX_LABEL)),
        vol.Optional("when", default="just now"): cv.string,
        vol.Optional("note"): vol.All(cv.string, vol.Length(max=MAX_NOTE)),
        vol.Optional("tags"): vol.All(cv.ensure_list, [cv.string]),
    }
)


TOTALS_SCHEMA = vol.Schema(
    {
        vol.Optional("period", default="week"): vol.In(
            ["day", "week", "month", "custom"]
        ),
        vol.Optional("date"): cv.date,
        vol.Optional("start"): cv.datetime,
        vol.Optional("end"): cv.datetime,
        vol.Optional("label"): cv.string,
        vol.Optional("include_one_offs", default=True): cv.boolean,
        vol.Optional("compare", default="previous"): vol.In(["previous", "elapsed"]),
    }
)

COMPARE_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): cv.entity_ids,
        vol.Required("start"): cv.datetime,
        vol.Required("end"): cv.datetime,
        vol.Optional("against", default="previous"): vol.In(
            ["previous", "week", "month", "year", "custom"]
        ),
        vol.Optional("compare_start"): cv.datetime,
        vol.Optional("elapsed", default=True): cv.boolean,
    }
)


def compare_args(data: dict, zone) -> dict:
    """`annotations.compare` service data as async_compare arguments, times
    without a zone in Home Assistant's."""

    def ms(value):
        if value.tzinfo is None:
            value = value.replace(tzinfo=zone)
        return int(value.timestamp() * 1000)

    return {
        "entity_ids": list(data["entity_id"]),
        "start_ms": ms(data["start"]),
        "end_ms": ms(data["end"]),
        "against": data.get("against", "previous"),
        "custom_start_ms": ms(data["compare_start"])
        if data.get("compare_start") is not None
        else None,
        "elapsed": data.get("elapsed", True),
    }


def totals_args(data: dict, zone) -> dict:
    """`annotations.totals` service data as async_totals arguments: `date`
    (a day in the period) at noon in Home Assistant's zone, and a custom
    period's `start` and `end` in ms."""
    from datetime import datetime, time  # noqa: PLC0415

    args: dict = {
        "period": data.get("period", "week"),
        "include_one_offs": data.get("include_one_offs", True),
        "label": data.get("label") or None,
        "compare": data.get("compare", "previous"),
    }
    if data.get("date") is not None:
        noon = datetime.combine(data["date"], time(12), zone)
        args["anchor_ms"] = int(noon.timestamp() * 1000)
    for key in ("start", "end"):
        if data.get(key) is not None:
            value = data[key]
            if value.tzinfo is None:
                value = value.replace(tzinfo=zone)
            args[f"{key}_ms"] = int(value.timestamp() * 1000)
    return args


def _ms(value) -> int:
    from homeassistant.util import dt as dt_util  # noqa: PLC0415

    return int(dt_util.as_utc(value).timestamp() * 1000)


def add_span(data: dict, now) -> tuple[int, int | None]:
    """The span `annotations.add` saves, in ms: `start`/`end`, or `when`
    ("20 minutes ago"), with `duration`; a moment now when none are given.
    `now` is a timezone-aware local datetime."""
    from .when import parse_when  # noqa: PLC0415

    start = data.get("start")
    end = data.get("end")
    duration = data.get("duration")
    if start is None and data.get("when"):
        start = parse_when(data["when"], now)[2]
    if duration is not None:
        if start is not None and end is None:
            end = start + duration
        elif start is None:
            end = end or now
            start = end - duration
    if start is None:
        # A moment now is saved to the minute it is shown at.
        start = now.replace(second=0, microsecond=0)
    start_ms = _ms(start)
    end_ms = _ms(end) if end is not None else None
    if end_ms is not None and end_ms < start_ms:
        start_ms, end_ms = end_ms, start_ms
    if end_ms == start_ms:
        end_ms = None
    return start_ms, end_ms


def add_fields(data: dict, now) -> dict:
    """The annotation fields annotations.add creates from its call data."""
    start_ms, end_ms = add_span(data, now)
    return {
        "label": data["label"],
        "entity_ids": data.get("entity_id", []),
        "start_ms": start_ms,
        "end_ms": end_ms,
        "note": data.get("note", ""),
        "tags": data.get("tags", []),
        "one_off": bool(data.get("one_off", False)),
    }


def service_fields(data: dict) -> dict:
    """Service call data to store fields."""
    fields: dict = {}
    if "entity_id" in data:
        fields["entity_ids"] = data["entity_id"]
    for key in ("label", "note", "tags", "color"):
        if key in data:
            fields[key] = data[key]
    if "start" in data:
        fields["start_ms"] = _ms(data["start"])
    if "end" in data:
        fields["end_ms"] = _ms(data["end"])
    return fields


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Serve the frontend, register the panel, websocket API and services."""
    hass.data.setdefault(DOMAIN, {})
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                FRONTEND_URL,
                str(Path(__file__).parent / "frontend" / "annotations.js"),
                cache_headers=False,
            )
        ]
    )
    add_extra_js_url(hass, FRONTEND_URL)
    # Served always, loaded only when the option is on (see setup_entry).
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                MORE_INFO_URL,
                str(Path(__file__).parent / "frontend" / "annotations-more-info.js"),
                cache_headers=False,
            )
        ]
    )
    websocket_api.async_register(hass)

    async def handle_create(call: ServiceCall) -> dict:
        from homeassistant.util import dt as dt_util  # noqa: PLC0415

        fields = service_fields(call.data)
        fields.setdefault("start_ms", _ms(dt_util.utcnow()))
        return {"annotation": await async_create(hass, fields)}

    async def handle_update(call: ServiceCall) -> dict:
        data = dict(call.data)
        annotation_id = data.pop("annotation_id")
        updated = await async_update(hass, annotation_id, service_fields(data))
        return {"annotation": updated}

    async def handle_delete(call: ServiceCall) -> None:
        await async_delete(hass, call.data["annotation_id"])

    async def handle_annotate_change(call: ServiceCall) -> dict:
        return {
            "annotation": await async_annotate_change(
                hass,
                call.data["entity_id"],
                call.data["label"],
                call.data.get("when", "just now"),
                note=call.data.get("note", ""),
                tags=call.data.get("tags", []),
            )
        }

    hass.services.async_register(
        DOMAIN,
        "create",
        handle_create,
        schema=CREATE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        "update",
        handle_update,
        schema=UPDATE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(DOMAIN, "delete", handle_delete, schema=DELETE_SCHEMA)

    async def handle_add(call: ServiceCall) -> dict:
        from homeassistant.util import dt as dt_util  # noqa: PLC0415

        fields = add_fields(call.data, dt_util.now())
        # A span on meters is measured, as when saved in the panel.
        return {"annotation": await async_create(hass, fields, measure=True)}

    hass.services.async_register(
        DOMAIN,
        "add",
        handle_add,
        schema=ADD_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        "annotate_change",
        handle_annotate_change,
        schema=ANNOTATE_CHANGE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )

    async def handle_totals(call: ServiceCall) -> dict:
        from homeassistant.exceptions import (  # noqa: PLC0415
            ServiceValidationError,
        )
        from homeassistant.util import dt as dt_util  # noqa: PLC0415

        try:
            return await async_totals(
                hass, **totals_args(call.data, dt_util.get_default_time_zone())
            )
        except ValueError as err:
            raise ServiceValidationError(str(err)) from err

    hass.services.async_register(
        DOMAIN,
        "totals",
        handle_totals,
        schema=TOTALS_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )

    async def handle_compare(call: ServiceCall) -> dict:
        from homeassistant.exceptions import (  # noqa: PLC0415
            ServiceValidationError,
        )
        from homeassistant.util import dt as dt_util  # noqa: PLC0415

        from .compare import async_compare  # noqa: PLC0415

        try:
            return await async_compare(
                hass, **compare_args(call.data, dt_util.get_default_time_zone())
            )
        except ValueError as err:
            raise ServiceValidationError(str(err)) from err

    hass.services.async_register(
        DOMAIN,
        "compare",
        handle_compare,
        schema=COMPARE_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
    return True


async def _async_sidebar(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """The Annotations panel in the sidebar, unless turned off in options.
    Everything else works without it."""
    from homeassistant.components import frontend  # noqa: PLC0415

    if not entry.options.get(CONF_SIDEBAR, DEFAULT_SIDEBAR):
        return
    await panel_custom.async_register_panel(
        hass,
        webcomponent_name=PANEL_COMPONENT,
        frontend_url_path=PANEL_URL_PATH,
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=FRONTEND_URL,
        require_admin=False,
    )
    entry.async_on_unload(
        lambda: frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
    )


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Open the store and start the (opt-in) "what was that?" prompts."""
    store = await hass.async_add_executor_job(
        AnnotationStore, hass.config.path(DB_FILENAME)
    )
    prompter = Prompter(hass, store, dict(entry.options))
    data = hass.data.setdefault(DOMAIN, {})
    data[KEY_STORE] = store
    data[KEY_PROMPTER] = prompter
    # What the entry was set up with, to tell a change Settings makes from
    # one that needs a reload (see _async_reload).
    data[KEY_SETUP_OPTIONS] = dict(entry.options)
    # Kept in sync with Data Points whenever it is loaded; idle without it.
    datapoints = DatapointsSync(hass, store)
    data[KEY_DATAPOINTS] = datapoints
    await datapoints.async_start()

    @callback
    def start(_event=None) -> None:
        hass.async_create_task(prompter.async_start())

    # History is only complete once the recorder has started.
    if hass.state is CoreState.running:
        start()
    else:
        hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, start)
    await _async_sidebar(hass, entry)
    if entry.options.get(CONF_MORE_INFO, DEFAULT_MORE_INFO):
        # Opt-in: hooks into Home Assistant's more-info dialog.
        add_extra_js_url(hass, MORE_INFO_URL)
        entry.async_on_unload(lambda: remove_extra_js_url(hass, MORE_INFO_URL))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


# Options the running integration reads each time it needs them (the panel's
# Settings tab sets these). Changing only these needs no reload, which would
# take the sidebar panel away and back and throw the open page out of it.
LIVE_OPTIONS = frozenset({CONF_DETECT, CONF_GUESSES, CONF_SUGGEST_STARTERS})


async def _async_reload(hass: HomeAssistant, entry: ConfigEntry) -> None:
    data = hass.data.get(DOMAIN, {})
    before = data.get(KEY_SETUP_OPTIONS)
    prompter = data.get(KEY_PROMPTER)
    after = dict(entry.options)
    if before is not None and prompter is not None:
        changed = {
            key
            for key in before.keys() | after.keys()
            if before.get(key) != after.get(key)
        }
        if changed <= LIVE_OPTIONS:
            data[KEY_SETUP_OPTIONS] = after
            prompter.options = after
            if CONF_DETECT in changed and prompter.enabled:
                hass.async_create_task(prompter.async_scan())
            return
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    data = hass.data.get(DOMAIN, {})
    prompter = data.pop(KEY_PROMPTER, None)
    if prompter is not None:
        prompter.async_stop()
    datapoints = data.pop(KEY_DATAPOINTS, None)
    if datapoints is not None:
        datapoints.async_stop()
    data.pop(KEY_STORE, None)
    data.pop(KEY_SETUP_OPTIONS, None)
    return True
