"""What an entity with no state right now was, as last known.

Right after Home Assistant restarts, a meter whose integration hasn't loaded
yet (a radio meter read every few minutes, say) has no state. Its use is
still in the recorder, so the panel and Totals keep it, from its last
recorded state, else its long-term statistics' metadata, else the entity
registry."""

from __future__ import annotations

import contextlib
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

_ERRORS = (
    HomeAssistantError,
    LookupError,
    ValueError,
    TypeError,
    AttributeError,
    RuntimeError,
    ImportError,
)
# Enough recent states to get past "unavailable" and "unknown" ones.
_LAST_STATES = 6
_NOT_A_READING = ("unavailable", "unknown", "")


def no_reading(state: Any) -> bool:
    """No reading now: no state, or Home Assistant's stand-in after a
    restart ("unavailable", restored from the entity registry, often with
    no unit) until the entity's integration has loaded."""
    return state is None or getattr(state, "state", None) in _NOT_A_READING


def _number(value: Any) -> bool:
    try:
        float(value)
    except (TypeError, ValueError):
        return False
    return True


async def _async_last_states(hass: HomeAssistant, entity_id: str) -> list[Any]:
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415
    from homeassistant.components.recorder.history import (  # noqa: PLC0415
        get_last_state_changes,
    )

    found = await get_instance(hass).async_add_executor_job(
        get_last_state_changes, hass, _LAST_STATES, entity_id
    )
    return list((found or {}).get(entity_id) or [])


async def _async_metadata(hass: HomeAssistant, entity_id: str) -> dict[str, Any]:
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415
    from homeassistant.components.recorder.statistics import (  # noqa: PLC0415
        get_metadata,
    )

    meta = await get_instance(hass).async_add_executor_job(
        lambda: get_metadata(hass, statistic_ids={entity_id})
    )
    return dict((meta or {}).get(entity_id, (None, {}))[1] or {})


def _registry(hass: HomeAssistant, entity_id: str) -> dict[str, Any]:
    """Unit, device class, state class and name from the entity registry."""
    from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

    entry = er.async_get(hass).async_get(entity_id)
    if entry is None:
        return {}

    def text(*names: str) -> str | None:
        for name in names:
            value = getattr(entry, name, None)
            if isinstance(value, str) and value:
                return value
        return None

    capabilities = getattr(entry, "capabilities", None)
    found = {
        "friendly_name": text("name", "original_name"),
        "unit_of_measurement": text("unit_of_measurement"),
        "device_class": text("device_class", "original_device_class"),
        "state_class": capabilities.get("state_class")
        if isinstance(capabilities, dict)
        else None,
    }
    return {k: v for k, v in found.items() if isinstance(v, str) and v}


async def async_last_known(
    hass: HomeAssistant, entity_id: str
) -> dict[str, Any] | None:
    """{entity_id, state, attributes, last_changed (ms)} as last known: the
    last recorded reading and its attributes; what's missing from them
    filled from the statistics' metadata (unit, a running total or not),
    then the entity registry. None when nothing is known of it."""
    attributes: dict[str, Any] = {}
    state: str | None = None
    changed: float | None = None
    # Home Assistant's stand-in after a restart ("unavailable", from the
    # registry, often with no unit) is recorded too: a reading's own
    # attributes first, a stand-in's only when there are none.
    standin: dict[str, Any] = {}
    with contextlib.suppress(*_ERRORS):
        for found in reversed(await _async_last_states(hass, entity_id)):
            value = getattr(found, "state", None)
            reading = (
                isinstance(value, str)
                and value not in _NOT_A_READING
                and _number(value)
            )
            if state is None and reading:
                state = str(value)
                last = getattr(found, "last_changed", None)
                changed = last.timestamp() * 1000 if last is not None else None
            attrs = dict(getattr(found, "attributes", None) or {})
            if not (attrs.get("unit_of_measurement") or attrs.get("state_class")):
                continue
            if reading and not attributes:
                attributes = attrs
            elif not reading and not standin:
                standin = attrs
            if state is not None and attributes:
                break
    attributes = attributes or standin
    with contextlib.suppress(*_ERRORS):
        if not attributes.get("unit_of_measurement") or not attributes.get(
            "state_class"
        ):
            meta = await _async_metadata(hass, entity_id)
            if meta:
                unit = meta.get("statistics_unit_of_measurement")
                if unit and not attributes.get("unit_of_measurement"):
                    attributes["unit_of_measurement"] = unit
                if not attributes.get("state_class"):
                    attributes["state_class"] = (
                        "total_increasing" if meta.get("has_sum") else "measurement"
                    )
    with contextlib.suppress(*_ERRORS):
        for key, value in _registry(hass, entity_id).items():
            attributes.setdefault(key, value)
    if not attributes and state is None:
        return None
    return {
        "entity_id": entity_id,
        "state": state if state is not None else "unknown",
        "attributes": attributes,
        "last_changed": changed,
    }


async def async_recall(
    hass: HomeAssistant, entity_ids: list[str] | None = None
) -> dict[str, dict[str, Any]]:
    """For each entity the panel may show that has no state now, what it
    was as last known (`async_last_known`): those asked for, the Energy
    dashboard's meters, those with annotations, the favourites and those
    watched. {entity_id: {state, attributes, last_changed}}."""
    from .costs import async_energy_prefs  # noqa: PLC0415
    from .manager import get_store  # noqa: PLC0415
    from .pricing import source_meters  # noqa: PLC0415

    wanted: set[str] = set(entity_ids or [])
    with contextlib.suppress(*_ERRORS):
        wanted |= source_meters(await async_energy_prefs(hass))
    with contextlib.suppress(*_ERRORS):
        store = get_store(hass)
        rows = await hass.async_add_executor_job(store.entity_activity)
        wanted |= {r["entity_id"] for r in rows}
        wanted |= set(await hass.async_add_executor_job(store.favourites))
        watched = await hass.async_add_executor_job(store.watched)
        wanted |= {r["entity_id"] for r in watched}
    out: dict[str, dict[str, Any]] = {}
    for entity_id in sorted(wanted):
        # A statistic only ("xcel:gas") is no entity.
        if not isinstance(entity_id, str) or "." not in entity_id.split(":")[0]:
            continue
        # A live reading wins; Home Assistant's stand-in after a restart
        # ("unavailable", restored from the entity registry, often with no
        # unit) does not.
        if not no_reading(hass.states.get(entity_id)):
            continue
        found = await async_last_known(hass, entity_id)
        if found is not None:
            out[entity_id] = found
    return out
