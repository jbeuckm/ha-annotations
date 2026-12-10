"""Websocket commands for the panel and card."""

from __future__ import annotations

from datetime import UTC, datetime
from functools import partial
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError

from .const import DOMAIN, KEY_PROMPTER, MAX_LABEL, MAX_NOTE
from .manager import (
    async_create,
    async_delete,
    async_import,
    async_list,
    async_propose,
    async_update,
    get_store,
)


@callback
def async_register(hass: HomeAssistant) -> None:
    for command in (
        ws_list,
        ws_create,
        ws_update,
        ws_delete,
        ws_labels,
        ws_propose,
        ws_import,
        ws_pending,
        ws_answer,
        ws_dismiss,
        ws_watched,
        ws_set_watched,
    ):
        websocket_api.async_register_command(hass, command)


def _prompter(hass: HomeAssistant):
    prompter = hass.data.get(DOMAIN, {}).get(KEY_PROMPTER)
    if prompter is None:
        raise HomeAssistantError("Annotations is not set up")
    return prompter


_FIELDS = {
    vol.Optional("end_ms"): vol.Any(None, int),
    vol.Optional("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
    vol.Optional("note"): vol.All(str, vol.Length(max=MAX_NOTE)),
    vol.Optional("tags"): [str],
    vol.Optional("entity_ids"): vol.All([str], vol.Length(min=1)),
    vol.Optional("color"): vol.Any(None, str),
    # The amount the panel measured or snapped to, e.g. 12 ft³ on a gas meter.
    vol.Optional("amount"): vol.Any(None, vol.Coerce(float)),
}


async def _run(connection, msg: dict, coro, key: str | None) -> None:
    try:
        result = await coro
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], {key: result} if key else {})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/list",
        vol.Optional("start_ms"): int,
        vol.Optional("end_ms"): int,
        vol.Optional("entity_ids"): [str],
        vol.Optional("label"): str,
        vol.Optional("tag"): str,
        vol.Optional("limit", default=200): vol.All(int, vol.Range(min=1, max=2000)),
    }
)
@websocket_api.async_response
async def ws_list(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    filters = {
        key: msg[key]
        for key in ("start_ms", "end_ms", "entity_ids", "label", "tag", "limit")
        if key in msg
    }
    await _run(connection, msg, async_list(hass, **filters), "annotations")


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/create",
        vol.Required("start_ms"): int,
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
        vol.Required("entity_ids"): vol.All([str], vol.Length(min=1)),
        **{k: v for k, v in _FIELDS.items() if str(k) not in ("label", "entity_ids")},
    }
)
@websocket_api.async_response
async def ws_create(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    data = {k: v for k, v in msg.items() if k not in ("id", "type")}
    await _run(connection, msg, async_create(hass, data), "annotation")


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update",
        vol.Required("annotation_id"): str,
        vol.Optional("start_ms"): int,
        **_FIELDS,
    }
)
@websocket_api.async_response
async def ws_update(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    changes = {k: v for k, v in msg.items() if k not in ("id", "type", "annotation_id")}
    await _run(
        connection,
        msg,
        async_update(hass, msg["annotation_id"], changes),
        "annotation",
    )


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/delete", vol.Required("annotation_id"): str}
)
@websocket_api.async_response
async def ws_delete(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(connection, msg, async_delete(hass, msg["annotation_id"]), None)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/labels"})
@websocket_api.async_response
async def ws_labels(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    try:
        store = get_store(hass)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "not_loaded", str(err))
        return
    labels = await hass.async_add_executor_job(store.labels)
    tags = await hass.async_add_executor_job(store.tags)
    connection.send_result(msg["id"], {"labels": labels, "tags": tags})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/propose",
        vol.Required("entity_id"): str,
        vol.Required("start_ms"): int,
        vol.Required("end_ms"): int,
        vol.Optional("around_ms"): int,
    }
)
@websocket_api.async_response
async def ws_propose(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Snap a rough selection to the change inside it."""

    def when(ms: int) -> datetime:
        return datetime.fromtimestamp(ms / 1000, UTC)

    around = msg.get("around_ms", (msg["start_ms"] + msg["end_ms"]) // 2)
    await _run(
        connection,
        msg,
        async_propose(
            hass,
            msg["entity_id"],
            when(msg["start_ms"]),
            when(msg["end_ms"]),
            when(around),
        ),
        "spans",
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/import",
        vol.Required("items"): vol.All(list, vol.Length(max=5000)),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_import(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Import annotations once (e.g. from Data Points); repeats are skipped
    by source_id."""
    await _run(connection, msg, async_import(hass, msg["items"]), "result")


async def _pending_list(hass: HomeAssistant) -> list[dict]:
    prompter = _prompter(hass)
    items = await hass.async_add_executor_job(prompter.store.open_pending)
    for item in items:
        item["description"] = prompter.describe(item)
        item["suggestions"] = await prompter.async_suggest(item)
        item["labels"] = await prompter.async_quick_labels(item)
    return items


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/pending"})
@websocket_api.async_response
async def ws_pending(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(connection, msg, _pending_list(hass), "pending")


async def _answer(hass: HomeAssistant, msg: dict) -> dict:
    return await _prompter(hass).async_answer(
        msg["pending_id"], msg["label"], msg.get("note")
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/answer",
        vol.Required("pending_id"): str,
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
        vol.Optional("note"): vol.All(str, vol.Length(max=MAX_NOTE)),
    }
)
@websocket_api.async_response
async def ws_answer(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(connection, msg, _answer(hass, msg), "annotation")


async def _dismiss(hass: HomeAssistant, pending_id: str) -> None:
    await _prompter(hass).async_dismiss(pending_id)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/dismiss", vol.Required("pending_id"): str}
)
@websocket_api.async_response
async def ws_dismiss(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(connection, msg, _dismiss(hass, msg["pending_id"]), None)


async def _watched(hass: HomeAssistant) -> list[dict]:
    return await hass.async_add_executor_job(get_store(hass).watched)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/watched"})
@websocket_api.async_response
async def ws_watched(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(connection, msg, _watched(hass), "watched")


async def _set_watched(hass: HomeAssistant, msg: dict) -> list[dict]:
    store = get_store(hass)
    await hass.async_add_executor_job(
        partial(
            store.set_watched,
            msg["entity_id"],
            msg.get("enabled"),
            msg.get("min_steps"),
            clear_min_steps="min_steps" in msg and msg["min_steps"] is None,
        )
    )
    return await hass.async_add_executor_job(store.watched)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_watched",
        vol.Required("entity_id"): str,
        vol.Optional("enabled"): bool,
        vol.Optional("min_steps"): vol.Any(
            None, vol.All(vol.Coerce(float), vol.Range(min=1, max=100))
        ),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_set_watched(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(connection, msg, _set_watched(hass, msg), "watched")
