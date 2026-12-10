"""Household Activity: label household usage events and learn from them.

Phase 1: detect usage bumps on cumulative meters, list them in an inbox, and
save labels as Data Points range notes tagged with the activity.
"""

from __future__ import annotations

import logging
from pathlib import Path

import voluptuous as vol
from homeassistant.components import panel_custom
from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import (
    CoreState,
    HomeAssistant,
    ServiceCall,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv

from . import websocket_api
from .const import (
    DB_FILENAME,
    DOMAIN,
    FRONTEND_URL,
    KEY_RUNTIME,
    PANEL_COMPONENT,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL_PATH,
)
from .runtime import Runtime
from .store import EventStore

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

SERVICE_LABEL = "label_event"
SERVICE_IGNORE = "ignore_event"
SERVICE_SCAN = "scan"

LABEL_SCHEMA = vol.Schema(
    {
        vol.Required("event_id"): cv.string,
        vol.Required("label"): vol.All(cv.string, vol.Length(min=1, max=64)),
        vol.Optional("note"): vol.All(cv.string, vol.Length(max=500)),
    }
)
IGNORE_SCHEMA = vol.Schema({vol.Required("event_id"): cv.string})


def get_runtime(hass: HomeAssistant) -> Runtime:
    runtime = hass.data.get(DOMAIN, {}).get(KEY_RUNTIME)
    if runtime is None:
        raise ServiceValidationError("Household Activity is not set up")
    return runtime


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Serve the frontend, register the panel, websocket API and services."""
    hass.data.setdefault(DOMAIN, {})
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                FRONTEND_URL,
                str(Path(__file__).parent / "frontend" / "household-activity.js"),
                cache_headers=False,
            )
        ]
    )
    add_extra_js_url(hass, FRONTEND_URL)
    await panel_custom.async_register_panel(
        hass,
        webcomponent_name=PANEL_COMPONENT,
        frontend_url_path=PANEL_URL_PATH,
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=FRONTEND_URL,
        require_admin=False,
    )
    websocket_api.async_register(hass)

    async def handle_label(call: ServiceCall) -> dict:
        event = await get_runtime(hass).async_label(
            call.data["event_id"], call.data["label"], call.data.get("note")
        )
        return {"event": event}

    async def handle_ignore(call: ServiceCall) -> None:
        await get_runtime(hass).async_ignore(call.data["event_id"])

    async def handle_scan(call: ServiceCall) -> dict:
        created = await get_runtime(hass).async_scan()
        return {"new_events": len(created)}

    hass.services.async_register(
        DOMAIN,
        SERVICE_LABEL,
        handle_label,
        schema=LABEL_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_IGNORE, handle_ignore, schema=IGNORE_SCHEMA
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_SCAN,
        handle_scan,
        supports_response=SupportsResponse.OPTIONAL,
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Open the store and start scanning the configured meters."""
    store = await hass.async_add_executor_job(EventStore, hass.config.path(DB_FILENAME))
    runtime = Runtime(hass, store, {**entry.data, **entry.options})
    hass.data.setdefault(DOMAIN, {})[KEY_RUNTIME] = runtime

    @callback
    def start(_event=None) -> None:
        hass.async_create_task(runtime.async_start())

    # History is only complete once the recorder has started.
    if hass.state is CoreState.running:
        start()
    else:
        hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, start)
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def _async_reload(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    runtime: Runtime | None = hass.data.get(DOMAIN, {}).pop(KEY_RUNTIME, None)
    if runtime is not None:
        runtime.async_stop()
    return True
