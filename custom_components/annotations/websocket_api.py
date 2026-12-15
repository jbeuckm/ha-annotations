"""Websocket commands for the panel and card."""

from __future__ import annotations

import contextlib
from datetime import UTC, datetime
from functools import partial
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError

from .compare import AGAINST, async_compare
from .const import (
    CONF_DETECT,
    CONF_GUESSES,
    CONF_SUGGEST_STARTERS,
    DEFAULT_DETECT,
    DEFAULT_GUESSES,
    DEFAULT_MIN_STEPS,
    DEFAULT_SUGGEST_STARTERS,
    DOMAIN,
    KEY_DATAPOINTS,
    KEY_PROMPTER,
    MAX_LABEL,
    MAX_NOTE,
)
from .costs import async_price_items, async_totals
from .dp_sync import async_export
from .guesses import offerable
from .manager import (
    async_changes,
    async_changes_together,
    async_create,
    async_delete,
    async_import,
    async_library,
    async_list,
    async_one,
    async_parts_over_span,
    async_propose,
    async_reject_guess,
    async_rename_label,
    async_set_forgotten,
    async_set_price_meter,
    async_set_prompt_mode,
    async_suggest,
    async_suggest_span,
    async_update,
    get_store,
)
from .model import InvalidAnnotation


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
        ws_answer_many,
        ws_undo_answers,
        ws_dismiss,
        ws_watched,
        ws_set_watched,
        ws_library,
        ws_suggest,
        ws_reject_guess,
        ws_changes,
        ws_changes_together,
        ws_suggest_together,
        ws_parts,
        ws_rename_label,
        ws_forget,
        ws_set_prompt,
        ws_set_price_meter,
        ws_weather,
        ws_set_weather,
        ws_outdoor_temperature,
        ws_options,
        ws_set_options,
        ws_datapoints_status,
        ws_datapoints_sync,
        ws_datapoints_export,
        ws_price,
        ws_totals,
        ws_compare,
        ws_entities,
        ws_recall,
        ws_favourites,
        ws_set_favourites,
        ws_views,
        ws_set_views,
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
    # None or [] is a general annotation: on no entity ("on holiday").
    vol.Optional("entity_ids"): vol.Any(None, [str]),
    vol.Optional("color"): vol.Any(None, str),
    # The amount the panel measured or snapped to, e.g. 12 ft³ on a gas meter.
    vol.Optional("amount"): vol.Any(None, vol.Coerce(float)),
    # Per-entity amounts when several meters changed together.
    vol.Optional("parts"): vol.Any(None, dict),
    # A one-off ("don't learn from it"): kept out of the Library and guesses.
    vol.Optional("one_off"): bool,
}


async def _run(connection, msg: dict, coro, key: str | None) -> None:
    try:
        result = await coro
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], {key: result} if key else (result or {}))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/list",
        vol.Optional("start_ms"): int,
        vol.Optional("end_ms"): int,
        vol.Optional("entity_ids"): [str],
        vol.Optional("label"): str,
        vol.Optional("tag"): str,
        # With entity_ids: also general annotations (on no entity).
        vol.Optional("include_general"): bool,
        # Only general annotations.
        vol.Optional("general"): bool,
        # One annotation by id (a link to it): a list of it, or empty.
        vol.Optional("annotation_id"): str,
        vol.Optional("limit", default=200): vol.All(int, vol.Range(min=1, max=2000)),
    }
)
@websocket_api.async_response
async def ws_list(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    if "annotation_id" in msg:
        await _run(
            connection, msg, async_one(hass, msg["annotation_id"]), "annotations"
        )
        return
    filters = {
        key: msg[key]
        for key in (
            "start_ms",
            "end_ms",
            "entity_ids",
            "label",
            "tag",
            "include_general",
            "general",
            "limit",
        )
        if key in msg
    }
    await _run(
        connection, msg, async_list(hass, estimate=True, **filters), "annotations"
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/create",
        vol.Required("start_ms"): int,
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
        **{k: v for k, v in _FIELDS.items() if str(k) != "label"},
    }
)
@websocket_api.async_response
async def ws_create(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    data = {k: v for k, v in msg.items() if k not in ("id", "type")}
    await _run(connection, msg, async_create(hass, data, measure=True), "annotation")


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
        async_update(hass, msg["annotation_id"], changes, measure=True),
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
    uses = await hass.async_add_executor_job(store.label_uses)
    connection.send_result(msg["id"], {"labels": labels, "tags": tags, "uses": uses})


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
    items = await prompter.async_open_pending()
    for item in items:
        item["description"] = prompter.describe(item)
        # The panel writes the time itself, in the user's own 12/24 h.
        item["what"] = prompter.describe(item, with_time=False)
        item["suggestions"] = await prompter.async_suggest(item)
        item["labels"] = await prompter.async_quick_labels(item)
    return items


async def _pending_groups(hass: HomeAssistant, items: list[dict]) -> list[dict]:
    """Similar pending changes as one row each ("17 similar cycles
    overnight · Gas meter"), with their total amount and cost; a change like
    no other is left out (it is its own row)."""
    from homeassistant.util import dt as dt_util  # noqa: PLC0415

    from .costs import async_price_changes  # noqa: PLC0415
    from .groups import MIN_GROUP, group_pending, summarize  # noqa: PLC0415

    prompter = _prompter(hass)
    out = []
    for run in group_pending(items):
        if len(run) < MIN_GROUP:
            continue
        names, units = {}, {}
        for entity_id in {e for i in run for e in i.get("entity_ids") or []}:
            names[entity_id], units[entity_id] = prompter.name_and_unit(entity_id)
        group = summarize(run, names, units, dt_util.get_default_time_zone())
        group["cost"] = None
        with contextlib.suppress(HomeAssistantError, LookupError, ValueError):
            group["cost"] = await async_price_changes(hass, run)
        # The best guess most of them share, if any.
        best: dict[str, int] = {}
        for item in run:
            top = (item.get("suggestions") or [None])[0]
            if top and top.get("confidence", 0) >= 0.1:
                best[top["label"]] = best.get(top["label"], 0) + 1
        label = max(best, key=lambda k: best[k], default=None)
        group["guess"] = label if label and best[label] * 2 > len(run) else None
        out.append(group)
    return out


async def _pending(hass: HomeAssistant) -> dict[str, Any]:
    items = await _pending_list(hass)
    return {"pending": items, "groups": await _pending_groups(hass, items)}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/pending"})
@websocket_api.async_response
async def ws_pending(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Open prompts (`pending`), and runs of similar ones (`groups`)."""
    await _run(connection, msg, _pending(hass), None)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/answer_many",
        vol.Required("pending_ids"): vol.All([str], vol.Length(min=1, max=200)),
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
    }
)
@websocket_api.async_response
async def ws_answer_many(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """ "Label all like this": one annotation per prompt, all one label."""
    await _run(
        connection,
        msg,
        _prompter(hass).async_answer_many(msg["pending_ids"], msg["label"]),
        None,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/undo_answers",
        vol.Required("annotation_ids"): vol.All([str], vol.Length(max=200)),
        vol.Required("pending_ids"): vol.All([str], vol.Length(max=1000)),
    }
)
@websocket_api.async_response
async def ws_undo_answers(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Undo "label all": delete those annotations, reopen those prompts."""
    await _run(
        connection,
        msg,
        _prompter(hass).async_undo_answers(msg["annotation_ids"], msg["pending_ids"]),
        "reopened",
    )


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
            min_power=msg.get("min_power"),
            clear_min_power="min_power" in msg and msg["min_power"] is None,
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
        vol.Optional("min_power"): vol.Any(
            None, vol.All(vol.Coerce(float), vol.Range(min=0, max=100000))
        ),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_set_watched(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(connection, msg, _set_watched(hass, msg), "watched")


# ── library of known changes ─────────────────────────────────────────────


async def _library(hass: HomeAssistant) -> dict[str, Any]:
    return await async_library(hass)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/library"})
@websocket_api.async_response
async def ws_library(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Known changes per entity and label, and the starter library."""
    await _run(connection, msg, _library(hass), "library")


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/suggest",
        vol.Required("entity_id"): str,
        vol.Required("start_ms"): int,
        vol.Optional("end_ms"): vol.Any(None, int),
        vol.Optional("amount"): vol.Any(None, vol.Coerce(float)),
    }
)
@websocket_api.async_response
async def ws_suggest(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """What a change most looks like, as the panel offers it ("Looks like:
    Shower?"): nothing while guesses are turned off. Saves nothing."""
    await _run(connection, msg, _suggest(hass, msg), "suggestions")


async def _suggest(hass: HomeAssistant, msg: dict) -> list[dict]:
    if not guesses_on(hass):
        return []
    return await async_suggest(
        hass,
        msg["entity_id"],
        msg["start_ms"],
        msg.get("end_ms"),
        msg.get("amount"),
        offer=True,
    )


def guesses_on(hass: HomeAssistant) -> bool:
    """Whether the panel offers guesses (on unless turned off)."""
    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        return DEFAULT_GUESSES
    return bool(entries[0].options.get(CONF_GUESSES, DEFAULT_GUESSES))


async def _offer_groups(hass: HomeAssistant, groups: list[dict]) -> list[dict]:
    """Changes together with their guesses as offered: none while guesses
    are off, and none said "No" to for that change."""
    if not guesses_on(hass):
        return [{**g, "suggestions": []} for g in groups]
    rejected = await hass.async_add_executor_job(get_store(hass).rejected_guesses)
    if not rejected:
        return groups
    starters = bool(
        _entry(hass).options.get(CONF_SUGGEST_STARTERS, DEFAULT_SUGGEST_STARTERS)
    )
    return [
        {
            **g,
            "suggestions": offerable(
                g.get("suggestions") or [],
                rejected,
                [p["entity_id"] for p in g.get("parts", [])],
                g["start_ms"],
                starters,
            ),
        }
        for g in groups
    ]


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/reject_guess",
        vol.Required("entity_ids"): vol.All([str], vol.Length(min=1, max=20)),
        vol.Required("start_ms"): int,
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
    }
)
@websocket_api.async_response
async def ws_reject_guess(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """ "No" to a guess: never offered for that change again."""
    await _run(
        connection,
        msg,
        async_reject_guess(hass, msg["entity_ids"], msg["start_ms"], msg["label"]),
        None,
    )


async def _min_steps(hass: HomeAssistant, entity_id: str) -> float:
    prompter = hass.data.get(DOMAIN, {}).get(KEY_PROMPTER)
    default = prompter.min_steps if prompter else DEFAULT_MIN_STEPS
    watched = await hass.async_add_executor_job(get_store(hass).watched)
    for row in watched:
        if row["entity_id"] == entity_id and row.get("min_steps"):
            return float(row["min_steps"])
    return float(default)


async def _changes(hass: HomeAssistant, msg: dict) -> list[dict]:
    steps = await _min_steps(hass, msg["entity_id"])
    on = guesses_on(hass)
    found = await async_changes(
        hass,
        msg["entity_id"],
        msg["start_ms"],
        msg["end_ms"],
        steps,
        msg["limit"],
        offer=on,
    )
    return found if on else [{**c, "suggestions": []} for c in found]


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/changes",
        vol.Required("entity_id"): str,
        vol.Required("start_ms"): int,
        vol.Required("end_ms"): int,
        # The biggest this many; the timeline asks for more, to summarise
        # frequent small ones (furnace cycling) instead of hiding them.
        vol.Optional("limit", default=20): vol.All(int, vol.Range(min=1, max=200)),
    }
)
@websocket_api.async_response
async def ws_changes(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Unannotated changes in a window, with what each looks like."""
    await _run(connection, msg, _changes(hass, msg), "changes")


async def _changes_together(hass: HomeAssistant, msg: dict) -> list[dict]:
    steps = {e: await _min_steps(hass, e) for e in msg["entity_ids"]}
    return await _offer_groups(
        hass,
        await async_changes_together(
            hass, msg["entity_ids"], msg["start_ms"], msg["end_ms"], steps
        ),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/changes_together",
        vol.Required("entity_ids"): vol.All([str], vol.Length(min=2, max=20)),
        vol.Required("start_ms"): int,
        vol.Required("end_ms"): int,
    }
)
@websocket_api.async_response
async def ws_changes_together(
    hass: HomeAssistant, connection, msg: dict[str, Any]
) -> None:
    """Unannotated changes where several entities changed together."""
    await _run(connection, msg, _changes_together(hass, msg), "groups")


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/parts",
        vol.Required("entity_ids"): vol.All([str], vol.Length(min=1, max=20)),
        vol.Required("start_ms"): int,
        vol.Required("end_ms"): int,
    }
)
@websocket_api.async_response
async def ws_parts(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Each entity's own change near a span, measured as Snap measures it,
    with what it used over the span itself (its amount on an annotation of
    that span) and whether its own change runs past it. Saves nothing."""
    await _run(
        connection,
        msg,
        async_parts_over_span(hass, msg["entity_ids"], msg["start_ms"], msg["end_ms"]),
        "parts",
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/suggest_together",
        vol.Required("entity_ids"): vol.All([str], vol.Length(min=2, max=20)),
        vol.Required("start_ms"): int,
        vol.Required("end_ms"): int,
    }
)
@websocket_api.async_response
async def ws_suggest_together(
    hass: HomeAssistant, connection, msg: dict[str, Any]
) -> None:
    """What a span across several entities looks like as one change."""
    await _run(
        connection,
        msg,
        _suggest_span(hass, msg),
        "suggestions",
    )


async def _suggest_span(hass: HomeAssistant, msg: dict) -> list[dict]:
    if not guesses_on(hass):
        return []
    found = await async_suggest_span(
        hass, msg["entity_ids"], msg["start_ms"], msg["end_ms"]
    )
    [group] = await _offer_groups(
        hass,
        [
            {
                "start_ms": msg["start_ms"],
                "parts": [{"entity_id": e} for e in msg["entity_ids"]],
                "suggestions": found,
            }
        ],
    )
    return group["suggestions"]


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/rename_label",
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
        vol.Required("new_label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
        vol.Optional("entity_id"): vol.Any(None, str),
    }
)
@websocket_api.async_response
async def ws_rename_label(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Rename a known change, or merge it into another label."""
    await _run(
        connection,
        msg,
        async_rename_label(hass, msg["label"], msg["new_label"], msg.get("entity_id")),
        "renamed",
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/forget",
        vol.Required("entity_id"): str,
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
        vol.Optional("forgotten", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_forget(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Stop (or resume) suggesting a label on an entity. Keeps annotations."""
    await _run(
        connection,
        msg,
        async_set_forgotten(hass, msg["entity_id"], msg["label"], msg["forgotten"]),
        None,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_prompt",
        vol.Required("entity_id"): str,
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
        # "ask": changes like this prompt; "suggest": only suggested;
        # None: back to the default.
        vol.Required("mode"): vol.Any(None, "ask", "suggest"),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_set_prompt(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Whether a known change prompts when seen, or is only suggested."""
    await _run(
        connection,
        msg,
        async_set_prompt_mode(hass, msg["entity_id"], msg["label"], msg["mode"]),
        None,
    )


def _entry(hass: HomeAssistant):
    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        raise HomeAssistantError("Annotations is not set up")
    return entries[0]


def _options(hass: HomeAssistant) -> dict[str, bool]:
    options = _entry(hass).options
    return {
        "suggest_starters": bool(
            options.get(CONF_SUGGEST_STARTERS, DEFAULT_SUGGEST_STARTERS)
        ),
        "detect": bool(options.get(CONF_DETECT, DEFAULT_DETECT)),
        "guesses": bool(options.get(CONF_GUESSES, DEFAULT_GUESSES)),
    }


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_price_meter",
        vol.Required("label"): vol.All(str, vol.Length(min=1, max=MAX_LABEL)),
        # None: automatic (the most specific meter on each annotation).
        vol.Required("entity_id"): vol.Any(None, str),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_set_price_meter(
    hass: HomeAssistant, connection, msg: dict[str, Any]
) -> None:
    """Price a label from one of its meters ("priced from"), kept in Home
    Assistant; None goes back to automatic."""
    try:
        found = await async_set_price_meter(hass, msg["label"], msg["entity_id"])
    except (HomeAssistantError, InvalidAnnotation) as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], {"price_meters": found})


# ── weather context ──────────────────────────────────────────────────────


async def _weather(hass: HomeAssistant) -> dict[str, Any]:
    from .weather import async_settings  # noqa: PLC0415

    found = await async_settings(hass)
    found["candidates"] = sorted(
        s.entity_id
        for s in hass.states.async_all()
        if s.entity_id.startswith("weather.")
        or (
            s.entity_id.startswith("sensor.")
            and s.attributes.get("device_class") == "temperature"
        )
    )
    return found


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather"})
@websocket_api.async_response
async def ws_weather(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """The outdoor temperature source (as set, found and used), the
    degree-day base, and the entities that could be the source."""
    await _run(connection, msg, _weather(hass), "weather")


async def _set_weather(hass: HomeAssistant, msg: dict) -> dict[str, Any]:
    from .weather import AUTO, NONE, async_set_settings  # noqa: PLC0415

    source = msg.get("source")
    if source is not None and source not in (AUTO, NONE):
        state = hass.states.get(source)
        if state is None or not (
            source.startswith("weather.")
            or state.attributes.get("device_class") == "temperature"
        ):
            raise HomeAssistantError(f"Not a temperature: {source}")
    await async_set_settings(
        hass,
        source=source,
        base=msg.get("base"),
        clear_base="base" in msg and msg["base"] is None,
    )
    return await _weather(hass)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_weather",
        # "auto", "none" or an entity id.
        vol.Optional("source"): str,
        # The degree-day base in the home's unit; None for the default.
        vol.Optional("base"): vol.Any(
            None, vol.All(vol.Coerce(float), vol.Range(min=-40, max=120))
        ),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_set_weather(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Pick the outdoor temperature (or automatic, or none) and the base."""
    await _run(connection, msg, _set_weather(hass, msg), "weather")


async def _outdoor(hass: HomeAssistant, start_ms: int, end_ms: int) -> dict:
    from .weather import async_settings, async_temperatures  # noqa: PLC0415

    settings = await async_settings(hass)
    entity_id = settings["entity_id"]
    if not entity_id:
        return {"entity_id": None, "unit": settings["unit"], "points": []}
    points = await async_temperatures(
        hass, entity_id, start_ms, end_ms, settings["unit"]
    )
    return {
        "entity_id": entity_id,
        "unit": settings["unit"],
        "points": [[int(t), v] for t, v in points if v is not None],
    }


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/outdoor_temperature",
        vol.Required("start_ms"): int,
        vol.Required("end_ms"): int,
    }
)
@websocket_api.async_response
async def ws_outdoor_temperature(
    hass: HomeAssistant, connection, msg: dict[str, Any]
) -> None:
    """The outdoor temperature's readings over a span, for the charts' faint
    line: a sensor's hourly statistics (or states), a weather entity's
    temperature attribute."""
    await _run(connection, msg, _outdoor(hass, msg["start_ms"], msg["end_ms"]), None)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/options"})
@callback
def ws_options(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """The options Settings shows: starter guesses and prompts on or off."""
    try:
        connection.send_result(msg["id"], {"options": _options(hass)})
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid", str(err))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_options",
        vol.Optional("suggest_starters"): bool,
        vol.Optional("detect"): bool,
        vol.Optional("guesses"): bool,
    }
)
@websocket_api.require_admin
@callback
def ws_set_options(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Change those options, as the options flow would (it reloads)."""
    try:
        entry = _entry(hass)
        changes = {
            key: msg[key]
            for key in ("suggest_starters", "detect", "guesses")
            if key in msg
        }
        hass.config_entries.async_update_entry(
            entry, options={**entry.options, **changes}
        )
        connection.send_result(msg["id"], {"options": _options(hass)})
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid", str(err))


def _datapoints(hass: HomeAssistant):
    return hass.data.get(DOMAIN, {}).get(KEY_DATAPOINTS)


_NO_SYNC = {"installed": False, "state": "absent", "notes": 0}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/datapoints_status"})
@websocket_api.async_response
async def ws_datapoints_status(
    hass: HomeAssistant, connection, msg: dict[str, Any]
) -> None:
    """Whether Annotations is in sync with Data Points, for Settings."""
    sync = _datapoints(hass)
    connection.send_result(msg["id"], sync.status() if sync else _NO_SYNC)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/datapoints_sync"})
@websocket_api.async_response
async def ws_datapoints_sync(
    hass: HomeAssistant, connection, msg: dict[str, Any]
) -> None:
    """Sync with Data Points now (the panel opening, or "Sync now")."""
    sync = _datapoints(hass)
    if sync is None:
        connection.send_result(msg["id"], {"status": _NO_SYNC, "counts": {}})
        return
    await sync.async_check()
    counts = await sync.async_sync()
    connection.send_result(msg["id"], {"status": sync.status(), "counts": counts})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/datapoints_export"})
@websocket_api.async_response
async def ws_datapoints_export(
    hass: HomeAssistant, connection, msg: dict[str, Any]
) -> None:
    """Every annotation as a Data Points event, to download as JSON."""
    try:
        store = get_store(hass)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "not_loaded", str(err))
        return
    connection.send_result(msg["id"], {"events": await async_export(hass, store)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/price",
        vol.Required("items"): vol.All(
            [
                {
                    vol.Required("entity_id"): str,
                    vol.Required("amount"): vol.Any(None, vol.Coerce(float)),
                    vol.Required("start_ms"): int,
                    vol.Optional("end_ms"): vol.Any(None, int),
                }
            ],
            vol.Length(max=50),
        ),
        # The label being written: its chosen meter prices the total.
        vol.Optional("label"): vol.Any(None, str),
    }
)
@websocket_api.async_response
async def ws_price(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """What amounts not saved yet would cost at the Energy dashboard's
    prices then (the editor's parts, a tile's last change): a cost or None
    for each item, and their total by the one-price rule."""
    await _run(
        connection, msg, async_price_items(hass, msg["items"], msg.get("label")), None
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/totals",
        vol.Optional("period", default="week"): vol.In(
            ["day", "week", "month", "custom"]
        ),
        # A time in the period (the panel's ‹ ›); now when left out.
        vol.Optional("anchor_ms"): int,
        vol.Optional("start_ms"): int,
        vol.Optional("end_ms"): int,
        vol.Optional("include_one_offs", default=True): bool,
        vol.Optional("label"): vol.Any(None, str),
        vol.Optional("unlabeled", default=True): bool,
        # "elapsed": a period in progress against the same part of the one
        # before; "previous": the whole period before.
        vol.Optional("compare", default="previous"): vol.In(["previous", "elapsed"]),
    }
)
@websocket_api.async_response
async def ws_totals(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Per label over a period: count, amounts per unit and cost, beside
    the period before."""
    args = {k: v for k, v in msg.items() if k not in ("id", "type")}
    try:
        result = await async_totals(hass, **args)
    except (HomeAssistantError, ValueError) as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/compare",
        vol.Required("entity_ids"): [str],
        vol.Required("start_ms"): int,
        vol.Required("end_ms"): int,
        vol.Optional("against", default="previous"): vol.In(list(AGAINST)),
        vol.Optional("compare_start_ms"): int,
        vol.Optional("elapsed", default=True): bool,
        # The annotation's label: its chosen meter prices the total.
        vol.Optional("label"): vol.Any(None, str),
    }
)
@websocket_api.async_response
async def ws_compare(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Each entity over an interval beside a past one of the same length:
    amount (a level's mean) and cost in each, and the change."""
    try:
        result = await async_compare(
            hass,
            msg["entity_ids"],
            msg["start_ms"],
            msg["end_ms"],
            msg["against"],
            msg.get("compare_start_ms"),
            msg["elapsed"],
            label=msg.get("label"),
        )
    except (HomeAssistantError, ValueError) as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], result)


# ── entities: with annotations, favourites and saved views ───────────────


async def _store_call(hass: HomeAssistant, fn, *args):
    return await hass.async_add_executor_job(fn, *args)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/entities"})
@websocket_api.async_response
async def ws_entities(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Every entity with annotations (count, last made or changed), latest
    first, and the favourites."""

    async def run() -> dict[str, Any]:
        store = get_store(hass)
        return {
            "entities": await _store_call(hass, store.entity_activity),
            "favourites": await _store_call(hass, store.favourites),
        }

    await _run(connection, msg, run(), None)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/recall",
        vol.Optional("entity_ids"): [str],
    }
)
@websocket_api.async_response
async def ws_recall(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Entities the panel may show that have no state right now (a meter
    whose integration hasn't loaded yet after a restart), as last known:
    {entities: {entity_id: {state, attributes, last_changed}}}."""
    from .known import async_recall  # noqa: PLC0415

    await _run(connection, msg, async_recall(hass, msg.get("entity_ids")), "entities")


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/favourites"})
@websocket_api.async_response
async def ws_favourites(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    store = get_store(hass)
    await _run(connection, msg, _store_call(hass, store.favourites), "favourites")


async def _set_favourites(hass: HomeAssistant, msg: dict) -> list[str]:
    store = get_store(hass)
    try:
        if "entity_ids" in msg:
            return await _store_call(hass, store.set_favourites, msg["entity_ids"])
        return await _store_call(
            hass, store.set_favourite, msg["entity_id"], msg["favourite"]
        )
    except InvalidAnnotation as err:
        raise HomeAssistantError(str(err)) from err


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_favourites",
        # One entity on or off ...
        vol.Optional("entity_id"): str,
        vol.Optional("favourite"): bool,
        # ... or the whole list, in order.
        vol.Optional("entity_ids"): [str],
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_set_favourites(
    hass: HomeAssistant, connection, msg: dict[str, Any]
) -> None:
    if "entity_ids" not in msg and ("entity_id" not in msg or "favourite" not in msg):
        connection.send_error(
            msg["id"], "invalid", "Give entity_id and favourite, or entity_ids."
        )
        return
    await _run(connection, msg, _set_favourites(hass, msg), "favourites")


async def _views(hass: HomeAssistant) -> dict[str, Any]:
    views = await _store_call(hass, get_store(hass).views)
    return {"views": views or [], "stored": views is not None}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/views"})
@websocket_api.async_response
async def ws_views(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Saved views; `stored` is false until a view was ever saved here."""
    await _run(connection, msg, _views(hass), None)


async def _set_views(hass: HomeAssistant, views: list) -> dict[str, Any]:
    saved = await _store_call(hass, get_store(hass).set_views, views)
    return {"views": saved, "stored": True}


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_views",
        vol.Required("views"): [
            {vol.Required("name"): str, vol.Required("rows"): [str]}
        ],
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_set_views(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(connection, msg, _set_views(hass, msg["views"]), None)
