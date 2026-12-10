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
from homeassistant.components.frontend import add_extra_js_url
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
    CONF_SIDEBAR,
    DB_FILENAME,
    DEFAULT_SIDEBAR,
    DOMAIN,
    FRONTEND_URL,
    KEY_DATAPOINTS,
    KEY_PROMPTER,
    KEY_STORE,
    MAX_LABEL,
    MAX_NOTE,
    PANEL_COMPONENT,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL_PATH,
)
from .dp_sync import DatapointsSync
from .manager import async_annotate_change, async_create, async_delete, async_update
from .runtime import Prompter
from .store import AnnotationStore

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.CALENDAR, Platform.EVENT, Platform.TODO]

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
ANNOTATE_CHANGE_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("label"): vol.All(cv.string, vol.Length(min=1, max=MAX_LABEL)),
        vol.Optional("when", default="just now"): cv.string,
        vol.Optional("note"): vol.All(cv.string, vol.Length(max=MAX_NOTE)),
        vol.Optional("tags"): vol.All(cv.ensure_list, [cv.string]),
    }
)


def _ms(value) -> int:
    from homeassistant.util import dt as dt_util  # noqa: PLC0415

    return int(dt_util.as_utc(value).timestamp() * 1000)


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
    hass.services.async_register(
        DOMAIN,
        "annotate_change",
        handle_annotate_change,
        schema=ANNOTATE_CHANGE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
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
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def _async_reload(hass: HomeAssistant, entry: ConfigEntry) -> None:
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
    return True
