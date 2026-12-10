"""Operations shared by services, websocket commands and LLM tools."""

from __future__ import annotations

import contextlib
from datetime import datetime, timedelta
from functools import partial
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from .const import DOMAIN, EVENT_CHANGED, KEY_STORE
from .model import InvalidAnnotation
from .store import AnnotationStore
from .usage import propose_spans, states_to_points


def get_store(hass: HomeAssistant) -> AnnotationStore:
    store = hass.data.get(DOMAIN, {}).get(KEY_STORE)
    if store is None:
        raise HomeAssistantError("Annotations is not set up")
    return store


def _changed(hass: HomeAssistant, action: str, annotation_id: str) -> None:
    hass.bus.async_fire(EVENT_CHANGED, {"action": action, "id": annotation_id})


async def async_create(hass: HomeAssistant, data: dict[str, Any]) -> dict[str, Any]:
    store = get_store(hass)
    try:
        created = await hass.async_add_executor_job(store.create, data)
    except InvalidAnnotation as err:
        raise ServiceValidationError(str(err)) from err
    _changed(hass, "create", created["id"])
    await _async_logbook(hass, created)
    return created


async def _async_logbook(hass: HomeAssistant, annotation: dict[str, Any]) -> None:
    """A logbook line on the first entity, as Data Points does."""
    if not hass.services.has_service("logbook", "log"):
        return
    with contextlib.suppress(HomeAssistantError):
        await hass.services.async_call(
            "logbook",
            "log",
            {
                "name": "Annotation",
                "message": annotation["label"],
                "entity_id": annotation["entity_ids"][0],
                "domain": DOMAIN,
            },
            blocking=False,
        )


async def async_import(hass: HomeAssistant, items: list[dict]) -> dict[str, int]:
    store = get_store(hass)
    counts = await hass.async_add_executor_job(store.import_many, items)
    if counts["imported"]:
        _changed(hass, "import", "")
    return counts


async def async_update(
    hass: HomeAssistant, annotation_id: str, changes: dict[str, Any]
) -> dict[str, Any]:
    store = get_store(hass)
    try:
        updated = await hass.async_add_executor_job(
            store.update, annotation_id, changes
        )
    except KeyError as err:
        raise ServiceValidationError(f"Unknown annotation: {annotation_id}") from err
    except InvalidAnnotation as err:
        raise ServiceValidationError(str(err)) from err
    _changed(hass, "update", annotation_id)
    return updated


async def async_delete(hass: HomeAssistant, annotation_id: str) -> None:
    store = get_store(hass)
    if not await hass.async_add_executor_job(store.delete, annotation_id):
        raise ServiceValidationError(f"Unknown annotation: {annotation_id}")
    _changed(hass, "delete", annotation_id)


async def async_list(hass: HomeAssistant, **filters: Any) -> list[dict[str, Any]]:
    store = get_store(hass)
    return await hass.async_add_executor_job(partial(store.list, **filters))


async def async_propose(
    hass: HomeAssistant,
    entity_id: str,
    start: datetime,
    end: datetime,
    around: datetime,
    gap_minutes: float = 10,
) -> list[dict[str, Any]]:
    """Candidate spans for an apparent change on an entity, best first.
    Reads history with some margin around the window. Saves nothing."""
    state = hass.states.get(entity_id)
    if state is None:
        raise ServiceValidationError(f"Unknown entity: {entity_id}")
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415
    from homeassistant.components.recorder.history import (  # noqa: PLC0415
        state_changes_during_period,
    )

    margin = timedelta(hours=1)
    states = await get_instance(hass).async_add_executor_job(
        partial(
            state_changes_during_period,
            hass,
            start - margin,
            end + timedelta(minutes=10),
            entity_id,
            no_attributes=True,
            include_start_time_state=True,
        )
    )
    points = states_to_points(states.get(entity_id, []))
    return await hass.async_add_executor_job(
        partial(
            propose_spans,
            points,
            dict(state.attributes),
            (start.timestamp() * 1000, end.timestamp() * 1000),
            around.timestamp() * 1000,
            gap_minutes,
        )
    )
