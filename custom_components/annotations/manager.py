"""Operations shared by services, websocket commands and LLM tools."""

from __future__ import annotations

import contextlib
import logging
from datetime import datetime, timedelta
from functools import partial
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.util import dt as dt_util

from .bumps import detect_mode
from .const import (
    DEFAULT_MIN_POWER,
    DEFAULT_MIN_STEPS,
    DEFAULT_SUGGEST_STARTERS,
    DOMAIN,
    EVENT_CHANGED,
    EVENT_LOGGED,
    GAP_MINUTES,
    KEY_PROMPTER,
    KEY_STORE,
    LEVEL_MIN_SHARE,
)
from .detect import background, big_enough, covered, detect_changes
from .guesses import offerable
from .known import no_reading
from .library import build_library, suggest, without_starters
from .model import InvalidAnnotation, clean_entity_ids, display_name, label_key
from .store import AnnotationStore
from .together import (
    LAG_MS,
    SPAN_SLACK_MS,
    discount_missing,
    for_entity,
    group_changes,
    over_spans,
    own_parts,
    partners,
    suggest_group,
)
from .usage import (
    HOUR_MS,
    covers,
    history_window,
    hour_aligned,
    is_power,
    is_span_meter,
    measure_span,
    power_energy,
    propose_spans,
    stat_points,
    states_to_points,
)
from .when import parse_when

_LOGGER = logging.getLogger(__name__)


def get_store(hass: HomeAssistant) -> AnnotationStore:
    store = hass.data.get(DOMAIN, {}).get(KEY_STORE)
    if store is None:
        raise HomeAssistantError("Annotations is not set up")
    return store


# Background changes returned with the marked ones, at most.
MAX_BACKGROUND = 500


def starters_on(hass: HomeAssistant) -> bool:
    """Whether starter-library guesses are offered (an option, off by default)."""
    data = getattr(hass, "data", None) or {}
    prompter = data.get(DOMAIN, {}).get(KEY_PROMPTER)
    return prompter.suggest_starters if prompter else DEFAULT_SUGGEST_STARTERS


def _changed(
    hass: HomeAssistant,
    action: str,
    annotation_id: str,
    annotation: dict[str, Any] | None = None,
) -> None:
    data: dict[str, Any] = {"action": action, "id": annotation_id}
    if annotation is not None:
        # Carried so the logbook can say what was annotated.
        data |= {
            "label": annotation["label"],
            "entity_ids": annotation["entity_ids"],
            "start": annotation["start"],
            "end": annotation["end"],
        }
    hass.bus.async_fire(EVENT_CHANGED, data)
    if annotation is not None:
        # Its own event type, so the logbook shows these and not every
        # library or prompt change; with event.annotation's id, so they
        # show in its own activity too.
        logged = dict(data)
        events = _event_entity(hass)
        if events:
            logged["entity_id"] = events
        hass.bus.async_fire(EVENT_LOGGED, logged)


def _event_entity(hass: HomeAssistant) -> str | None:
    from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        return None
    return er.async_get(hass).async_get_entity_id(
        "event", DOMAIN, f"{entries[0].entry_id}_events"
    )


async def async_create(
    hass: HomeAssistant, data: dict[str, Any], measure: bool = False
) -> dict[str, Any]:
    """Save a new annotation. With `measure` (the user saving it in the
    panel or the calendar), a span's entities without an amount are measured
    from history first, so it is stored in one write. Services, the LLM,
    prompts and Data Points store only the amount they bring."""
    store = get_store(hass)
    data = await _async_spelled(hass, data)
    if measure:
        data = await _async_with_amounts(hass, data, None)
    try:
        created = await hass.async_add_executor_job(store.create, data)
    except InvalidAnnotation as err:
        raise ServiceValidationError(str(err)) from err
    _changed(hass, "create", created["id"], created)
    await _async_logbook(hass, created)
    await _async_close_answered(hass, created)
    return created


async def _async_spelled(
    hass: HomeAssistant, data: dict[str, Any], annotation_id: str | None = None
) -> dict[str, Any]:
    """`data` with its label as first written, when the label is already in
    use in another case: "shower" is saved as your "Shower". Labels already
    stored are left as they are, also when an annotation is saved again
    with its own label."""
    label = data.get("label")
    if not isinstance(label, str) or not label.strip():
        return data
    store = get_store(hass)
    if annotation_id is not None:
        current = await hass.async_add_executor_job(store.get, annotation_id)
        if current is not None and current["label"] == " ".join(label.split()):
            return data
    spelled = await hass.async_add_executor_job(store.spelling, label, annotation_id)
    if spelled is None or spelled == " ".join(label.split()):
        return data
    return {**data, "label": spelled}


async def _async_close_answered(hass: HomeAssistant, annotation: dict) -> None:
    prompter = hass.data.get(DOMAIN, {}).get(KEY_PROMPTER)
    if prompter is not None:
        await prompter.async_close_answered(annotation)


async def _async_logbook(hass: HomeAssistant, annotation: dict[str, Any]) -> None:
    """A logbook line on the first entity, as Data Points does. A general
    annotation (no entities) gets a line of its own."""
    if not hass.services.has_service("logbook", "log"):
        return
    message = annotation["label"]
    used = await _async_usage_text(hass, annotation)
    if used:
        message += f" · {used}"
    data = {"name": "Annotation", "message": message, "domain": DOMAIN}
    if annotation["entity_ids"]:
        data["entity_id"] = annotation["entity_ids"][0]
    with contextlib.suppress(HomeAssistantError):
        await hass.services.async_call("logbook", "log", data, blocking=False)


async def _async_usage_text(hass: HomeAssistant, annotation: dict[str, Any]) -> str:
    """ "Gas meter 18 ft³ · $0.21" for the logbook line: each meter's amount
    and its cost at the Energy prices, worked out now (not stored)."""
    from .costs import async_with_costs  # noqa: PLC0415
    from .pricing import usage_text  # noqa: PLC0415

    if annotation.get("end") is None or not annotation.get("entity_ids"):
        return ""
    priced = annotation
    with contextlib.suppress(HomeAssistantError, LookupError, ValueError, TypeError):
        priced = (await async_with_costs(hass, [annotation]))[0]
    names, units = {}, {}
    for entity_id in annotation["entity_ids"]:
        state = hass.states.get(entity_id)
        if state is not None:
            names[entity_id] = display_name(entity_id, state)
            units[entity_id] = str(state.attributes.get("unit_of_measurement") or "")
    return usage_text(priced, names, units)


async def async_import(hass: HomeAssistant, items: list[dict]) -> dict[str, int]:
    store = get_store(hass)
    counts = await hass.async_add_executor_job(store.import_many, items)
    if counts["imported"]:
        _changed(hass, "import", "")
    return counts


async def async_update(
    hass: HomeAssistant,
    annotation_id: str,
    changes: dict[str, Any],
    measure: bool = False,
) -> dict[str, Any]:
    """Change an annotation; every write moves its `updated` time. With
    `measure` (the user saving it), entities left without an amount are
    measured as on create."""
    store = get_store(hass)
    changes = await _async_spelled(hass, changes, annotation_id)
    if measure:
        current = await hass.async_add_executor_job(store.get, annotation_id)
        if current is not None:
            changes = await _async_with_amounts(hass, changes, current)
    try:
        updated = await hass.async_add_executor_job(
            store.update, annotation_id, changes
        )
    except KeyError as err:
        raise ServiceValidationError(f"Unknown annotation: {annotation_id}") from err
    except InvalidAnnotation as err:
        raise ServiceValidationError(str(err)) from err
    _changed(hass, "update", annotation_id, updated)
    await _async_close_answered(hass, updated)
    return updated


async def async_delete(hass: HomeAssistant, annotation_id: str) -> None:
    store = get_store(hass)
    gone = await hass.async_add_executor_job(store.get, annotation_id)
    if not await hass.async_add_executor_job(store.delete, annotation_id):
        raise ServiceValidationError(f"Unknown annotation: {annotation_id}")
    _changed(hass, "delete", annotation_id, gone)


async def async_list(
    hass: HomeAssistant, estimate: bool = False, **filters: Any
) -> list[dict[str, Any]]:
    store = get_store(hass)
    found = await hass.async_add_executor_job(partial(store.list, **filters))
    return await _async_estimated_and_priced(hass, found) if estimate else found


async def _async_estimated_and_priced(
    hass: HomeAssistant, found: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """With amounts measured for those saved without one, and what each
    cost at the Energy dashboard's prices: both computed now, not stored."""
    from .costs import async_with_costs  # noqa: PLC0415

    found = await async_with_estimates(hass, found)
    try:
        return await async_with_costs(hass, found)
    except (HomeAssistantError, LookupError, ValueError, TypeError) as err:
        _LOGGER.debug("No costs: %s", err)
        return found


async def async_one(hass: HomeAssistant, annotation_id: str) -> list[dict[str, Any]]:
    """One annotation by id, as a list (empty if there is none), with its
    estimates as the list gives them."""
    found = await hass.async_add_executor_job(get_store(hass).get, annotation_id)
    return await _async_estimated_and_priced(hass, [found]) if found else []


# A meter's run that reaches the edge of the history read for Snap is read
# further, an hour at a time, up to this much either side, so an EV charge
# tapped at its start snaps to the whole charge, not to what was read of it.
PROPOSE_REACH = timedelta(hours=6)


async def async_propose(
    hass: HomeAssistant,
    entity_id: str,
    start: datetime,
    end: datetime,
    around: datetime,
    gap_minutes: float = GAP_MINUTES,
) -> list[dict[str, Any]]:
    """Candidate spans for an apparent change on an entity, best first.
    Reads history with some margin around the window, and further while
    the best candidate runs into the edge of what was read. Saves nothing."""
    state = hass.states.get(entity_id)
    if state is None:
        raise ServiceValidationError(f"Unknown entity: {entity_id}")
    attributes = dict(state.attributes)
    lead = timedelta(hours=1)
    tail = timedelta(minutes=10)
    step = timedelta(hours=1)
    gap_ms = gap_minutes * 60_000
    while True:
        read_from, read_to = start - lead, end + tail
        points = await _async_points(hass, entity_id, read_from, read_to)
        spans = await hass.async_add_executor_job(
            partial(
                propose_spans,
                points,
                attributes,
                (start.timestamp() * 1000, end.timestamp() * 1000),
                around.timestamp() * 1000,
                gap_minutes,
            )
        )
        best = spans[0] if spans else None
        # Only a meter's run of increases is read on: a level's "rise" starts
        # wherever the read did, and is no run to follow.
        if best is None or best.get("kind") != "usage":
            return spans
        at_start = best["start_ms"] - read_from.timestamp() * 1000 <= gap_ms
        at_end = read_to.timestamp() * 1000 - best["end_ms"] <= gap_ms
        # A meter that ticks all the time runs into both edges: it has no
        # run of its own to find, so it is left as read.
        if at_start == at_end:
            return spans
        if at_end and tail < PROPOSE_REACH and read_to < dt_util.utcnow():
            tail += step
        elif at_start and lead < PROPOSE_REACH:
            lead += step
        else:
            return spans


async def _async_points(
    hass: HomeAssistant, entity_id: str, start: datetime, end: datetime
) -> list[tuple[float, float | None]]:
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415
    from homeassistant.components.recorder.history import (  # noqa: PLC0415
        state_changes_during_period,
    )

    states = await get_instance(hass).async_add_executor_job(
        partial(
            state_changes_during_period,
            hass,
            start,
            end,
            entity_id,
            no_attributes=True,
            include_start_time_state=True,
        )
    )
    return states_to_points(states.get(entity_id, []))


def _dt(ms: float) -> datetime:
    return dt_util.utc_from_timestamp(ms / 1000)


async def _async_stat_rows(
    hass: HomeAssistant, entity_id: str, start_ms: float, end_ms: float
) -> list[dict[str, Any]]:
    """An entity's hourly long-term statistics over [start, end] (the
    recorder keeps them long after it purges state history): rows of
    {start (ms), sum, state, mean}."""
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415
    from homeassistant.components.recorder.statistics import (  # noqa: PLC0415
        statistics_during_period,
    )

    found = await get_instance(hass).async_add_executor_job(
        statistics_during_period,
        hass,
        _dt(start_ms),
        _dt(end_ms),
        {entity_id},
        "hour",
        None,
        {"sum", "state", "mean"},
    )
    rows = []
    for row in (found or {}).get(entity_id, []):
        begin = row.get("start")
        rows.append(
            {
                "start": begin.timestamp() * 1000
                if isinstance(begin, datetime)
                else float(begin) * 1000,
                "sum": row.get("sum"),
                "state": row.get("state"),
                "mean": row.get("mean"),
            }
        )
    return rows


async def async_span_points(
    hass: HomeAssistant,
    entity_id: str,
    attributes: dict[str, Any],
    start_ms: float,
    end_ms: float,
    series=None,
    partial: bool = False,
) -> tuple[list[tuple[float, float | None]], bool]:
    """What to measure [start, end] from: state history over its
    `history_window`, or, where that doesn't reach back to the start, the
    hourly long-term statistics. (points, hourly): `hourly` says the
    statistics were used. `series(entity_id, lo, hi)` fetches history (a
    Pricer's cache), by default straight from the recorder. With
    `partial`, statistics that begin inside the span are used too (where
    history has nothing there): the span is then measured from their
    first hour."""
    lo, hi = history_window(start_ms, end_ms)
    if series is None:
        points = await _async_points(hass, entity_id, _dt(lo), _dt(hi))
    else:
        points = await series(entity_id, lo, hi)
    if covers(points, start_ms):
        return points, False
    first = start_ms // HOUR_MS * HOUR_MS - HOUR_MS
    with contextlib.suppress(
        ImportError,
        HomeAssistantError,
        LookupError,
        ValueError,
        TypeError,
        AttributeError,
        RuntimeError,
    ):
        rows = await _async_stat_rows(hass, entity_id, first, end_ms + HOUR_MS)
        stats = stat_points(rows, attributes)
        if covers(stats, start_ms):
            return stats, True
        inside = [t for t, _v in stats if start_ms <= t <= end_ms]
        if partial and inside and not any(start_ms <= t <= end_ms for t, _v in points):
            return stats, True
    return points, False


async def async_measure_span(
    hass: HomeAssistant,
    entity_id: str,
    start_ms: float,
    end_ms: float | None,
    series=None,
) -> dict[str, Any] | None:
    """An entity measured over a span by `measure_span`, from history or,
    before it, hourly statistics: {amount, ...}, with `hourly` when the
    statistics gave it and the span isn't whole hours (so it is ≈)."""
    if end_ms is None or end_ms <= start_ms:
        return None
    state = hass.states.get(entity_id)
    if state is not None:
        attributes = dict(state.attributes)
    else:
        # Not in the state machine now (its integration still starting
        # after a restart): as last recorded, so its use is still measured.
        from .costs import _async_last_attributes  # noqa: PLC0415

        attributes = {}
        with contextlib.suppress(
            HomeAssistantError,
            LookupError,
            ValueError,
            TypeError,
            ImportError,
            RuntimeError,
            AttributeError,
        ):
            attributes = await _async_last_attributes(hass, entity_id)
        if not attributes:
            return None
    points, hourly = await async_span_points(
        hass, entity_id, attributes, start_ms, end_ms, series
    )
    found = measure_span(points, attributes, start_ms, end_ms)
    if found is not None and hourly:
        found["statistics"] = True
        if not hour_aligned(start_ms, end_ms):
            found["hourly"] = True
    return found


async def async_measure(
    hass: HomeAssistant, entity_id: str, start_ms: float, end_ms: float | None
) -> float | None:
    """The size of the change on an entity over a span (async_measure_span)."""
    found = await async_measure_span(hass, entity_id, start_ms, end_ms)
    return None if found is None else found["amount"]


def _is_usage(attributes: dict[str, Any]) -> bool:
    """A meter or a power sensor: something used, with a change of its own
    to find (not a temperature that moved)."""
    return detect_mode(attributes) == "counter" or is_power(attributes)


async def async_min_steps(hass: HomeAssistant, entity_id: str) -> float:
    """The smallest change (in meter steps) worth finding on an entity."""
    prompter = (getattr(hass, "data", None) or {}).get(DOMAIN, {}).get(KEY_PROMPTER)
    default = prompter.min_steps if prompter else DEFAULT_MIN_STEPS
    watched = await hass.async_add_executor_job(get_store(hass).watched)
    for row in watched:
        if row["entity_id"] == entity_id and row.get("min_steps"):
            return float(row["min_steps"])
    return float(default)


async def async_power_stats(
    hass: HomeAssistant, entity_id: str, start_ms: float, end_ms: float
) -> dict[str, float] | None:
    """On a power sensor, {energy, average, peak} over a span (energy in the
    sensor's unit·h, power in its unit), from history."""
    state = hass.states.get(entity_id)
    if state is None or end_ms <= start_ms:
        return None
    points, _hourly = await async_span_points(
        hass, entity_id, dict(state.attributes), start_ms, end_ms
    )
    return power_energy(points, start_ms, end_ms)


def _overlaps(part: dict[str, Any], start_ms: float, end_ms: float) -> bool:
    """A part's own change may stand for the meter only if it overlaps the
    annotation's span (a little slack for a meter's reporting lag)."""
    return part["start_ms"] <= end_ms + OVERLAP_SLACK_MS and part["end_ms"] >= start_ms


# A meter that reports every couple of minutes shows a change this late.
OVERLAP_SLACK_MS = 2 * 60_000


async def async_own_parts(
    hass: HomeAssistant,
    entity_ids: list[str],
    start_ms: float,
    end_ms: float,
    anchor: dict[str, Any] | None = None,
) -> dict[str, dict[str, Any]]:
    """Each entity's own part of a change across several entities near a
    span, found the way changes together are and measured the way Snap
    measures (whole seconds and all): {entity_id: {amount, start_ms, end_ms,
    lag_ms, together}}, and on a power sensor its `average` and `peak`.

    - A gas or water meter's own change counts only if it overlaps the
      span; one that didn't change there gets amount 0 and no span ("no
      change"). Without a change of its own that overlaps, it is measured
      over the span.
    - An energy or cost meter (kWh, a lifetime total, a monetary total) is
      always measured over the annotation's span, or over the power
      sensor's part when there is one, never over a "change" of its own.
    - A power sensor is measured as energy: over the span when it is the
      only entity, else over its own run.
    - Anything else (a temperature) is measured over the span.

    `together` says it started with the others, as a change together
    would (and, on a power sensor, drew at least the minimum power)."""
    found: dict[str, list[dict[str, Any]]] = {}
    attributes: dict[str, dict[str, Any]] = {}
    alone = len(entity_ids) == 1
    for entity_id in entity_ids:
        state = hass.states.get(entity_id)
        attributes[entity_id] = dict(state.attributes) if state else {}
        attrs = attributes[entity_id]
        if (
            state is None
            or not _is_usage(attrs)
            or is_span_meter(attrs)
            or (alone and is_power(attrs))
        ):
            continue
        found[entity_id] = await _async_found(
            hass,
            entity_id,
            start_ms - 3_600_000,
            end_ms + 30 * 60_000,
            await async_min_steps(hass, entity_id),
        )
    picked = await hass.async_add_executor_job(
        partial(own_parts, found, start_ms, end_ms, anchor)
    )
    for entity_id, part in list(picked.items()):
        if part is not None and not _overlaps(part, start_ms, end_ms):
            picked[entity_id] = None
    power_span = next(
        (
            (p["start_ms"], p["end_ms"])
            for e, p in picked.items()
            if p is not None and is_power(attributes.get(e, {}))
        ),
        None,
    )
    minimum = await _async_min_power(hass)
    prompter = (getattr(hass, "data", None) or {}).get(DOMAIN, {}).get(KEY_PROMPTER)
    default = prompter.min_power if prompter else DEFAULT_MIN_POWER

    async def over(entity_id: str, start: float, end: float) -> dict[str, Any]:
        """Measured over a span: {amount} and a power sensor's stats."""
        out: dict[str, Any] = {"amount": None}
        with contextlib.suppress(HomeAssistantError, LookupError, ValueError):
            if is_power(attributes[entity_id]):
                stats = await async_power_stats(hass, entity_id, start, end)
                if stats is not None:
                    out = {
                        "amount": stats["energy"],
                        "average": stats["average"],
                        "peak": stats["peak"],
                    }
            else:
                out["amount"] = await async_measure(hass, entity_id, start, end)
        return out

    out: dict[str, dict[str, Any]] = {}
    for entity_id in entity_ids:
        attrs = attributes[entity_id]
        if entity_id not in found:
            span = (start_ms, end_ms)
            if is_span_meter(attrs) and power_span is not None:
                span = power_span
            out[entity_id] = {
                **(await over(entity_id, *span)),
                "start_ms": int(span[0]),
                "end_ms": int(span[1]),
                "together": False,
            }
            continue
        part = picked.get(entity_id)
        if part is None:
            measured = await over(entity_id, start_ms, end_ms)
            if measured.get("amount"):
                # Nothing of its own overlapping, but it did move over the
                # span (a slow or steady use): that is its amount.
                out[entity_id] = {
                    **measured,
                    "start_ms": int(start_ms),
                    "end_ms": int(end_ms),
                    "together": False,
                }
            else:
                out[entity_id] = {
                    "amount": 0.0,
                    "start_ms": None,
                    "end_ms": None,
                    "together": False,
                }
            continue
        measured = await over(entity_id, part["start_ms"], part["end_ms"])
        amount = (
            measured["amount"] if measured.get("amount") is not None else part["amount"]
        )
        sizable = bool(
            big_enough(
                [{"kind": part.get("kind"), "step": _draw(part)}],
                attrs,
                minimum.get(entity_id, default),
            )
        )
        out[entity_id] = {
            **measured,
            "amount": amount,
            "start_ms": int(part["start_ms"]),
            "end_ms": int(part["end_ms"]),
            "lag_ms": int(part.get("lag_ms", 0)),
            "together": bool(amount)
            and sizable
            and abs(part.get("lag_ms", 0)) <= LAG_MS,
        }
    return out


async def _async_over(
    hass: HomeAssistant, entity_id: str, start: float, end: float
) -> dict[str, Any]:
    """An entity measured over a span: {amount}, and on a power sensor its
    energy as the amount with the `average` and `peak` power."""
    state = hass.states.get(entity_id)
    out: dict[str, Any] = {"amount": None}
    if state is None:
        return out
    with contextlib.suppress(HomeAssistantError, LookupError, ValueError, TypeError):
        if is_power(dict(state.attributes)):
            stats = await async_power_stats(hass, entity_id, start, end)
            if stats is not None:
                out = {
                    "amount": stats["energy"],
                    "average": stats["average"],
                    "peak": stats["peak"],
                }
        else:
            out["amount"] = await async_measure(hass, entity_id, start, end)
    return out


async def async_parts_over_span(
    hass: HomeAssistant,
    entity_ids: list[str],
    start_ms: float,
    end_ms: float,
) -> dict[str, dict[str, Any]]:
    """Each entity's own change near a span, as `async_own_parts` finds it
    (for Snap, a hint, a change together), and what it used over the span
    itself, which is its amount on the annotation: `span` {amount, average,
    peak}. `beyond` says a ticked meter's own change runs past the span:
    {start_ms, end_ms} covering both, and `extra`, what extending adds
    ("Gas continued until 8:47 (+2 ft³)")."""
    own = await async_own_parts(hass, entity_ids, start_ms, end_ms)
    for entity_id in entity_ids:
        part = own.setdefault(entity_id, {"amount": None})
        part["span"] = await _async_over(hass, entity_id, start_ms, end_ms)
        part["beyond"] = None
        lo, hi = part.get("start_ms"), part.get("end_ms")
        if lo is None or hi is None or (lo >= start_ms and hi <= end_ms):
            continue
        wide = (min(lo, start_ms), max(hi, end_ms))
        whole = (await _async_over(hass, entity_id, *wide)).get("amount")
        inside = part["span"].get("amount")
        if whole is None or inside is None or whole - inside <= 1e-9:
            continue
        part["beyond"] = {
            "start_ms": int(wide[0]),
            "end_ms": int(wide[1]),
            "extra": round(whole - inside, 6),
        }
    return own


def _draw(part: dict[str, Any]) -> float:
    """Average draw over a part (W·h over hours), for the minimum power."""
    hours = (part["end_ms"] - part["start_ms"]) / 3_600_000
    return abs(part.get("amount") or 0) / hours if hours > 0 else 0.0


def _off_span(part: dict[str, Any], start: float, end: float) -> bool:
    """A part measured over a span other than the annotation's."""
    lo, hi = part.get("start_ms"), part.get("end_ms")
    return (lo is not None and abs(lo - start) > SPAN_SLACK_MS) or (
        hi is not None and abs(hi - end) > SPAN_SLACK_MS
    )


def _spanned(part: dict[str, Any] | None) -> bool:
    return (
        part is not None
        and part.get("start_ms") is not None
        and part.get("end_ms") is not None
        and part["end_ms"] > part["start_ms"]
    )


async def _async_with_amounts(
    hass: HomeAssistant, data: dict[str, Any], current: dict[str, Any] | None
) -> dict[str, Any]:
    """`data` with an amount for each entity of the span, from history, as
    Snap measures it. Only for a save the user makes; nothing here writes.
    Best effort: an entity without history stays unmeasured.

    On several entities each one is measured over the annotation's span
    (a meter that didn't move gets 0, "no change"), and its part keeps that
    span. Snap and a change together are what set the span to cover each
    meter's own change; saving never measures a meter over a span of its
    own."""
    cur = current or {}

    def field(key: str, stored: str) -> Any:
        return data[key] if key in data else cur.get(stored)

    start, end = field("start_ms", "start"), field("end_ms", "end")
    try:
        entity_ids = clean_entity_ids(field("entity_ids", "entity_ids"))
    except InvalidAnnotation:
        return data  # store.create / update reports it
    if start is None or end is None or end <= start or not entity_ids:
        return data
    moved = current is not None and (
        start != cur.get("start")
        or end != cur.get("end")
        or set(entity_ids) != set(cur.get("entity_ids") or [])
    )
    fresh = current is None or moved
    parts: dict[str, dict[str, Any]] = {}
    if not fresh and "parts" not in data:
        parts = {
            e: {"amount": p["amount"], "start_ms": p["start"], "end_ms": p["end"]}
            for e, p in (cur.get("parts") or {}).items()
            if e in entity_ids
        }
        if cur.get("amount") is not None and entity_ids[0] not in parts:
            parts[entity_ids[0]] = {
                "amount": cur["amount"],
                "start_ms": None,
                "end_ms": None,
            }
    given = data.get("parts") or {}
    if isinstance(given, dict):
        for entity_id, part in given.items():
            if entity_id in entity_ids and isinstance(part, dict):
                parts[entity_id] = {
                    "amount": part.get("amount"),
                    "start_ms": part.get("start_ms"),
                    "end_ms": part.get("end_ms"),
                }
    if data.get("amount") is not None and not _spanned(parts.get(entity_ids[0])):
        parts[entity_ids[0]] = {
            "amount": float(data["amount"]),
            "start_ms": None,
            "end_ms": None,
        }

    if len(entity_ids) == 1:
        entity_id = entity_ids[0]
        state = hass.states.get(entity_id)
        # A power sensor's amount is the energy over the span, measured from
        # its history whatever the panel sent (a tapped run's own energy
        # leaves out what else was running).
        power = fresh and state is not None and is_power(dict(state.attributes))
        if power or parts.get(entity_id, {}).get("amount") is None:
            with contextlib.suppress(
                HomeAssistantError, LookupError, ValueError, TypeError, AttributeError
            ):
                amount = await async_measure(hass, entity_id, start, end)
                if amount is not None:
                    parts[entity_id] = {
                        "amount": amount,
                        "start_ms": None,
                        "end_ms": None,
                    }
    else:
        # Every meter over the annotation's span, the one its band shows:
        # a cumulative meter's difference, a power sensor's energy. Snap
        # and a change together set the span to cover each one's change.
        for entity_id in entity_ids:
            part = parts.get(entity_id)
            kept = (
                not fresh
                and part is not None
                and part.get("amount") is not None
                and not _off_span(part, start, end)
            )
            if not kept:
                measured = None
                with contextlib.suppress(
                    HomeAssistantError, LookupError, ValueError, TypeError
                ):
                    measured = await async_measure(hass, entity_id, start, end)
                if measured is not None:
                    part = {"amount": measured}
                elif part is None or _off_span(part, start, end):
                    parts.pop(entity_id, None)
                    continue
            parts[entity_id] = {
                "amount": part["amount"],
                "start_ms": start,
                "end_ms": end,
            }
    if not parts:
        return data
    out = {**data, "parts": parts}
    if parts.get(entity_ids[0], {}).get("amount") is not None:
        out["amount"] = parts[entity_ids[0]]["amount"]
    return out


# Measured amounts for annotations saved without one, kept in memory only:
# (annotation id, updated, entity id) → amount. Never written to the store.
KEY_ESTIMATES = "estimates"
MAX_ESTIMATES_PER_CALL = 60


async def async_with_estimates(
    hass: HomeAssistant,
    annotations: list[dict[str, Any]],
    budget: int = MAX_ESTIMATES_PER_CALL,
) -> list[dict[str, Any]]:
    """Each span with an entity that has no amount gets `estimated`:
    {entity_id: amount} measured from history the way Snap measures it. The
    panel shows it as "≈18 ft³" and the library learns from it, but it is
    not saved: the annotation is unchanged until the user saves it."""
    data = getattr(hass, "data", None)
    if data is None:
        return annotations
    cache: dict[tuple, float | None] = data.setdefault(DOMAIN, {}).setdefault(
        KEY_ESTIMATES, {}
    )
    out = []
    for annotation in map(over_spans, annotations):
        if annotation.get("end") is None or not annotation.get("entity_ids"):
            out.append(annotation)
            continue
        estimated: dict[str, float] = {}
        for entity_id in annotation["entity_ids"]:
            if for_entity(annotation, entity_id).get("amount") is not None:
                continue
            key = (annotation["id"], annotation.get("updated"), entity_id)
            if key not in cache:
                if budget <= 0:
                    continue
                budget -= 1
                amount = None
                with contextlib.suppress(
                    HomeAssistantError, LookupError, ValueError, TypeError
                ):
                    amount = await async_measure(
                        hass, entity_id, annotation["start"], annotation["end"]
                    )
                if amount is None and no_reading(hass.states.get(entity_id)):
                    # Not known now: measured again next time, not kept as
                    # nothing for the rest of the session.
                    continue
                cache[key] = amount
            if cache[key] is not None:
                estimated[entity_id] = cache[key]
        out.append({**annotation, "estimated": estimated} if estimated else annotation)
    return out


def _attributes(hass: HomeAssistant) -> dict[str, dict[str, Any]]:
    return {
        state.entity_id: dict(state.attributes)
        for state in hass.states.async_all()
        if state.entity_id.split(".")[0] in ("sensor", "number", "input_number")
    }


async def async_library(hass: HomeAssistant) -> dict[str, Any]:
    store = get_store(hass)
    annotations = await hass.async_add_executor_job(partial(store.list, limit=5000))
    annotations = await async_with_estimates(hass, annotations)
    forgotten = await hass.async_add_executor_job(store.forgotten)
    modes = await hass.async_add_executor_job(store.prompt_modes)
    library = build_library(
        annotations,
        _attributes(hass),
        dt_util.get_default_time_zone(),
        forgotten,
        modes,
        await _async_min_power(hass),
    )
    await _async_typical_costs(hass, library)
    return library


async def _async_typical_costs(hass: HomeAssistant, library: dict[str, Any]) -> None:
    """Each known change's typical (median) amount priced at today's
    Energy price, as `typical_cost` {cost, currency}; none without one.

    A label on several meters of one carrier (an EV charge on the charger
    and on grid import) is priced from one of them, as everywhere else: its
    chosen meter, else the most specific. `prices` lists those labels, each
    {label, meters, automatic, chosen}; their other meters' known changes
    say `priced_from` instead of a second price."""
    from .costs import Pricer, async_energy_prefs, async_typical_cost  # noqa: PLC0415
    from .specific import label_meter  # noqa: PLC0415

    try:
        pricer = Pricer(hass, await async_energy_prefs(hass))
    except (HomeAssistantError, LookupError, ValueError, TypeError) as err:
        _LOGGER.debug("No prices for the library: %s", err)
        return
    store = get_store(hass)
    chosen = await hass.async_add_executor_job(store.price_meters)
    by_label: dict[str, list[dict[str, Any]]] = {}
    for known in library.get("known", []):
        by_label.setdefault(label_key(known["label"]), []).append(known)
    prices = []
    for key, items in by_label.items():
        # Per carrier: the label's meters that measure what it used.
        carriers: dict[str, list[dict[str, Any]]] = {}
        for known in items:
            entity_id = known["entity_id"]
            if not pricer.is_usage(entity_id):
                continue
            source = pricer.cost_source(entity_id) or pricer.source_for(entity_id)
            carrier = source["kind"] if source else f"entity:{entity_id}"
            carriers.setdefault(carrier, []).append(known)
        for group in carriers.values():
            meters = [k["entity_id"] for k in group]
            auto = label_meter(
                meters,
                pricer.tree,
                pricer.attributes,
                pricer._device,  # noqa: SLF001
                {k["entity_id"]: k["count"] for k in group},
            )
            pick = chosen.get(key) if chosen.get(key) in meters else auto
            if len(meters) > 1:
                prices.append(
                    {
                        "label": group[0]["label"],
                        "meters": meters,
                        "automatic": auto,
                        "chosen": chosen.get(key)
                        if chosen.get(key) in meters
                        else None,
                    }
                )
            for known in group:
                if known["entity_id"] != pick:
                    known["priced_from"] = pick
    library["prices"] = sorted(prices, key=lambda p: label_key(p["label"]))
    for known in library.get("known", []):
        median = (known.get("amount") or {}).get("median")
        if median is None or known.get("priced_from"):
            continue
        found = await async_typical_cost(hass, known["entity_id"], median, pricer)
        if found is not None:
            known["typical_cost"] = {
                "cost": found["cost"],
                "currency": found["currency"],
            }
            if found.get("grid_price"):
                known["typical_cost"]["grid_price"] = True


async def async_set_price_meter(
    hass: HomeAssistant, label: str, entity_id: str | None
) -> dict[str, str]:
    """Price a label from one of its meters, or automatically (None)."""
    found = await hass.async_add_executor_job(
        get_store(hass).set_price_meter, label, entity_id
    )
    _changed(hass, "library", "")
    return found


async def _async_min_power(hass: HomeAssistant) -> dict[str, float]:
    """Each watched sensor's minimum appliance size in W."""
    prompter = (getattr(hass, "data", None) or {}).get(DOMAIN, {}).get(KEY_PROMPTER)
    default = prompter.min_power if prompter else DEFAULT_MIN_POWER
    watched = await hass.async_add_executor_job(get_store(hass).watched)
    return {
        w["entity_id"]: default if w.get("min_power") is None else w["min_power"]
        for w in watched
    }


async def async_set_prompt_mode(
    hass: HomeAssistant, entity_id: str, label: str, mode: str | None
) -> None:
    await hass.async_add_executor_job(
        get_store(hass).set_prompt_mode, entity_id, label, mode
    )
    _changed(hass, "library", "")


async def async_suggest(
    hass: HomeAssistant,
    entity_id: str,
    start_ms: float,
    end_ms: float | None,
    amount: float | None = None,
    limit: int = 3,
    offer: bool = False,
) -> list[dict[str, Any]]:
    """What a change on an entity most looks like. Measures it if needed.
    With `offer`, the guesses the panel offers ("Looks like: Shower?"):
    your own labels from 3 examples, less strict on how alike, without
    any you said "No" to for this change (see guesses.offerable)."""
    state = hass.states.get(entity_id)
    attributes = dict(state.attributes) if state else {}
    if amount is None and end_ms is not None:
        with contextlib.suppress(HomeAssistantError, LookupError, ValueError):
            amount = await async_measure(hass, entity_id, start_ms, end_ms)
    store = get_store(hass)
    examples = await hass.async_add_executor_job(
        partial(store.list, entity_ids=[entity_id], limit=500)
    )
    forgotten = await hass.async_add_executor_job(store.forgotten)
    change = {"start": start_ms, "end": end_ms, "amount": amount}
    out = suggest(
        change,
        entity_id,
        examples,
        attributes,
        dt_util.get_default_time_zone(),
        forgotten,
        limit,
        starters=starters_on(hass),
    )
    out = await _async_discount(hass, entity_id, start_ms, end_ms, out, examples)
    if offer:
        rejected = await hass.async_add_executor_job(store.rejected_guesses)
        return offerable(out, rejected, [entity_id], start_ms, starters_on(hass))
    return without_starters(out, starters_on(hass))


async def _async_discount(
    hass: HomeAssistant,
    entity_id: str,
    start_ms: float,
    end_ms: float | None,
    out: list[dict[str, Any]],
    examples: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Less likely if the meters a label usually goes with did not change
    over the span (gas alone is not your shower if it always used water)."""
    mates = partners(entity_id, examples)
    if not mates or end_ms is None:
        return out
    changed: dict[str, float | None] = {}
    for other in mates:
        with contextlib.suppress(HomeAssistantError, LookupError, ValueError):
            if hass.states.get(other) is not None:
                changed[other] = await async_measure(hass, other, start_ms, end_ms)
    return discount_missing(out, entity_id, examples, _attributes(hass), changed)


async def _async_found(
    hass: HomeAssistant,
    entity_id: str,
    start_ms: float,
    end_ms: float,
    min_steps: float,
) -> list[dict[str, Any]]:
    state = hass.states.get(entity_id)
    if state is None:
        return []
    points = await _async_points(
        hass, entity_id, _dt(start_ms - 6 * 3_600_000), _dt(end_ms)
    )
    return [
        c
        for c in detect_changes(
            points,
            dict(state.attributes),
            since_ms=start_ms,
            now_ms=end_ms,
            settle_ms=0,
            min_steps=min_steps,
            gap_minutes=GAP_MINUTES,
            min_share=LEVEL_MIN_SHARE,
            step=None,
            small=True,
        )
        if c["start_ms"] >= start_ms
    ]


async def _async_group_suggestions(
    hass: HomeAssistant,
    group: dict[str, Any],
    annotations: list[dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    entity_ids = [p["entity_id"] for p in group["parts"]]
    store = get_store(hass)
    if annotations is None:
        annotations = await hass.async_add_executor_job(
            partial(store.list, entity_ids=entity_ids, limit=1000)
        )
    forgotten = await hass.async_add_executor_job(store.forgotten)
    states = _attributes(hass)
    zone = dt_util.get_default_time_zone()
    starters = starters_on(hass)
    single = {
        p["entity_id"]: suggest(
            {"start": p["start_ms"], "end": p["end_ms"], "amount": p.get("amount")},
            p["entity_id"],
            [a for a in annotations if p["entity_id"] in a["entity_ids"]],
            states.get(p["entity_id"], {}),
            zone,
            forgotten,
            starters=starters,
        )
        for p in group["parts"]
    }
    return without_starters(
        suggest_group(group, annotations, states, forgotten, single, starters=starters),
        starters,
    )


async def async_suggest_span(
    hass: HomeAssistant, entity_ids: list[str], start_ms: float, end_ms: float
) -> list[dict[str, Any]]:
    """What a span drawn across several entities most looks like, as one
    change: each entity by its own change near the span."""
    found = await async_own_parts(hass, entity_ids, start_ms, end_ms)
    parts = [
        {
            "entity_id": entity_id,
            "start_ms": part["start_ms"],
            "end_ms": part["end_ms"],
            "amount": part["amount"],
            "lag_ms": part.get("lag_ms", 0),
        }
        for entity_id, part in found.items()
        if part.get("amount") and part.get("start_ms") is not None
    ]
    if len(parts) < 2:
        return []
    group = {
        "start_ms": min(p["start_ms"] for p in parts),
        "end_ms": max(p["end_ms"] for p in parts),
        "parts": parts,
    }
    return await _async_group_suggestions(hass, group)


async def async_changes_together(
    hass: HomeAssistant,
    entity_ids: list[str],
    start_ms: float,
    end_ms: float,
    min_steps: dict[str, float],
    limit: int = 20,
) -> list[dict[str, Any]]:
    """Changes in a window where several of the entities changed together and
    none of them is annotated yet, each with what it looks like."""
    found = {
        e: await _async_found(hass, e, start_ms, end_ms, min_steps.get(e, 3))
        for e in entity_ids
    }
    # Appliances too small to ask about (a fridge cycle) are shown on their
    # own: one that happens to start with the furnace is not part of it.
    minimum = await _async_min_power(hass)
    prompter = hass.data.get(DOMAIN, {}).get(KEY_PROMPTER)
    default = prompter.min_power if prompter else DEFAULT_MIN_POWER
    sizable = {
        e: big_enough(
            changes,
            dict(state.attributes) if (state := hass.states.get(e)) else {},
            minimum.get(e, default),
        )
        for e, changes in found.items()
    }
    groups, _ = group_changes(sizable)
    store = get_store(hass)
    annotations = await hass.async_add_executor_job(
        partial(store.list, entity_ids=entity_ids, limit=1000)
    )

    def annotated(part: dict) -> bool:
        spans = [
            (a["start"], a["end"])
            for a in annotations
            if part["entity_id"] in a["entity_ids"]
        ]
        return covered(part, spans, found.get(part["entity_id"], []))

    out = []
    for group in groups:
        if any(annotated(p) for p in group["parts"]):
            continue
        out.append(
            {
                **group,
                "suggestions": await _async_group_suggestions(hass, group, annotations),
            }
        )
    return out[-limit:]


async def async_rename_label(
    hass: HomeAssistant, old: str, new: str, entity_id: str | None = None
) -> int:
    store = get_store(hass)
    try:
        ids = await hass.async_add_executor_job(store.rename_label, old, new, entity_id)
    except InvalidAnnotation as err:
        raise ServiceValidationError(str(err)) from err
    if ids:
        _changed(hass, "rename", "")
    return len(ids)


async def async_reject_guess(
    hass: HomeAssistant, entity_ids: list[str], start_ms: float, label: str
) -> None:
    """ "No" to a guess for a change: never offered for it again."""
    await hass.async_add_executor_job(
        get_store(hass).reject_guess, entity_ids, start_ms, label
    )


async def async_set_forgotten(
    hass: HomeAssistant, entity_id: str, label: str, forgotten: bool
) -> None:
    await hass.async_add_executor_job(
        get_store(hass).set_forgotten, entity_id, label, forgotten
    )
    _changed(hass, "library", "")


async def async_changes(
    hass: HomeAssistant,
    entity_id: str,
    start_ms: float,
    end_ms: float,
    min_steps: float,
    limit: int = 20,
    offer: bool = False,
) -> list[dict[str, Any]]:
    """Changes on an entity in a window that have no annotation yet, each
    with what it most looks like (with `offer`, the guesses offered: see
    async_suggest). Saves nothing."""
    state = hass.states.get(entity_id)
    if state is None:
        raise ServiceValidationError(f"Unknown entity: {entity_id}")
    attributes = dict(state.attributes)
    points = await _async_points(
        hass, entity_id, _dt(start_ms - 6 * 3_600_000), _dt(end_ms)
    )
    store = get_store(hass)
    found = detect_changes(
        points,
        attributes,
        since_ms=start_ms,
        now_ms=end_ms,
        settle_ms=0,
        min_steps=min_steps,
        gap_minutes=GAP_MINUTES,
        min_share=LEVEL_MIN_SHARE,
        step=None,
        small=True,
    )
    examples = await hass.async_add_executor_job(
        partial(store.list, entity_ids=[entity_id], limit=500)
    )
    forgotten = await hass.async_add_executor_job(store.forgotten)
    rejected = (
        await hass.async_add_executor_job(store.rejected_guesses) if offer else []
    )
    zone = dt_util.get_default_time_zone()

    spans = [(e["start"], e["end"]) for e in examples]

    def annotated(item: dict) -> bool:
        return covered(item, spans, found)

    prompter = (getattr(hass, "data", None) or {}).get(DOMAIN, {}).get(KEY_PROMPTER)
    min_watts = (await _async_min_power(hass)).get(
        entity_id, prompter.min_power if prompter else DEFAULT_MIN_POWER
    )
    out = []
    for item in found:
        if item["start_ms"] < start_ms or annotated(item):
            continue
        item = {**item, "background": background(item, attributes, min_watts)}
        if item["background"]:
            # Summarised, not offered one by one: no guesses to work out.
            out.append({**item, "suggestions": []})
            continue
        amount = item.get("amount", item.get("change"))
        change = {
            "start": item["start_ms"],
            "end": item["end_ms"],
            "amount": amount,
            "quiet_before_ms": item.get("quiet_before_ms"),
        }
        guesses = suggest(
            change,
            entity_id,
            examples,
            attributes,
            zone,
            forgotten,
            3,
            starters=starters_on(hass),
        )
        guesses = await _async_discount(
            hass, entity_id, item["start_ms"], item["end_ms"], guesses, examples
        )
        guesses = (
            offerable(
                guesses, rejected, [entity_id], item["start_ms"], starters_on(hass)
            )
            if offer
            else without_starters(guesses, starters_on(hass))
        )
        out.append({**item, "suggestions": guesses[:2]})
    # The biggest `limit` to mark, and every background one for the
    # timeline's summary band.
    marked = sorted(
        (c for c in out if not c["background"]),
        key=lambda c: -abs(c.get("amount", c.get("change")) or 0),
    )[:limit]
    quiet = [c for c in out if c["background"]][:MAX_BACKGROUND]
    return sorted(marked + quiet, key=lambda c: c["start_ms"])


async def async_annotate_change(
    hass: HomeAssistant,
    entity_id: str,
    label: str,
    when: str = "just now",
    note: str = "",
    tags: list[str] | None = None,
) -> dict[str, Any]:
    """Label the change on an entity nearest a time phrase ("just now", "at
    3", "this morning"): the action behind a dashboard button or NFC tag
    that says "that was the shower". Fails if there is no change to label."""

    start, end, around = parse_when(when, dt_util.now())
    spans = await async_propose(hass, entity_id, start, end, around)
    # Candidates come ranked from history around the window; only label one
    # that happened in it ("just now" is not a furnace tick an hour ago).
    start_ms, end_ms = start.timestamp() * 1000, end.timestamp() * 1000
    spans = [s for s in spans if s["start_ms"] <= end_ms and s["end_ms"] >= start_ms]
    if not spans:
        raise ServiceValidationError(
            f"No change on {entity_id} {when}. Nothing was saved."
        )
    best = spans[0]
    return await async_create(
        hass,
        {
            "entity_ids": [entity_id],
            "label": label,
            "start_ms": best["start_ms"],
            "end_ms": best["end_ms"] if best["end_ms"] > best["start_ms"] else None,
            "amount": best.get("amount", best.get("change")),
            "note": note,
            "tags": tags or [],
        },
    )
