"""Websocket commands for the inbox panel and card."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError

from .const import DOMAIN, KEY_RUNTIME, STATUSES


def _runtime(hass: HomeAssistant):
    return hass.data.get(DOMAIN, {}).get(KEY_RUNTIME)


@callback
def async_register(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_events)
    websocket_api.async_register_command(hass, ws_labels)
    websocket_api.async_register_command(hass, ws_label)
    websocket_api.async_register_command(hass, ws_ignore)
    websocket_api.async_register_command(hass, ws_similar)
    websocket_api.async_register_command(hass, ws_label_many)
    websocket_api.async_register_command(hass, ws_ignore_many)
    websocket_api.async_register_command(hass, ws_scan)
    websocket_api.async_register_command(hass, ws_config)


def _not_loaded(connection, msg) -> None:
    connection.send_error(msg["id"], "not_loaded", "Household Activity is not set up")


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/events",
        vol.Optional("status", default="new"): vol.Any(None, vol.In(STATUSES)),
        vol.Optional("limit", default=50): vol.All(int, vol.Range(min=1, max=500)),
        vol.Optional("start_ms"): int,
        vol.Optional("end_ms"): int,
    }
)
@websocket_api.async_response
async def ws_events(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    events = await hass.async_add_executor_job(
        runtime.store.list,
        msg["status"],
        msg["limit"],
        msg.get("start_ms"),
        msg.get("end_ms"),
    )
    connection.send_result(msg["id"], {"events": events})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/labels",
        vol.Optional("limit", default=20): vol.All(int, vol.Range(min=1, max=100)),
    }
)
@websocket_api.async_response
async def ws_labels(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    labels = await hass.async_add_executor_job(
        runtime.store.recent_labels, msg["limit"]
    )
    connection.send_result(msg["id"], {"labels": labels})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/label",
        vol.Required("event_id"): str,
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=64)),
        vol.Optional("note"): vol.All(str, vol.Length(max=500)),
    }
)
@websocket_api.async_response
async def ws_label(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    try:
        event = await runtime.async_label(
            msg["event_id"], msg["label"], msg.get("note")
        )
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "label_failed", str(err))
        return
    connection.send_result(msg["id"], {"event": event})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/ignore", vol.Required("event_id"): str}
)
@websocket_api.async_response
async def ws_ignore(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    try:
        event = await runtime.async_ignore(msg["event_id"])
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "ignore_failed", str(err))
        return
    connection.send_result(msg["id"], {"event": event})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/similar", vol.Required("event_id"): str}
)
@websocket_api.async_response
async def ws_similar(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    try:
        events = await runtime.async_similar(msg["event_id"])
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "similar_failed", str(err))
        return
    connection.send_result(msg["id"], {"events": events})


_IDS = vol.All([str], vol.Length(min=1, max=500))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/label_many",
        vol.Required("event_ids"): _IDS,
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=64)),
    }
)
@websocket_api.async_response
async def ws_label_many(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    try:
        done = await runtime.async_label_many(msg["event_ids"], msg["label"])
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "label_failed", str(err))
        return
    connection.send_result(msg["id"], {"labelled": done})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/ignore_many", vol.Required("event_ids"): _IDS}
)
@websocket_api.async_response
async def ws_ignore_many(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    done = await runtime.async_ignore_many(msg["event_ids"])
    connection.send_result(msg["id"], {"ignored": done})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/scan"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_scan(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    created = await runtime.async_scan()
    connection.send_result(msg["id"], {"new_events": len(created)})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/config"})
@websocket_api.async_response
async def ws_config(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    runtime = _runtime(hass)
    if runtime is None:
        _not_loaded(connection, msg)
        return
    connection.send_result(
        msg["id"],
        {
            "meters": runtime.meters,
            "gap_minutes": runtime.gap_minutes,
            "notify": runtime.notify_service is not None,
        },
    )
