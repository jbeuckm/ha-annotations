"""Voice and chat tools: say what an apparent change was, answer "what was
that?" prompts, and list, edit or delete annotations.

Finding a change is read-only. Saving happens only through annotations__create
or annotations__answer, which the prompt tells the model to call after the
user confirms.
"""

from __future__ import annotations

from datetime import datetime

import probatio as p
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, Unauthorized
from homeassistant.helpers import llm
from homeassistant.util import dt as dt_util

from .compare import async_compare
from .const import DOMAIN, KEY_PROMPTER, MAX_LABEL, MAX_NOTE
from .costs import async_totals
from .detect import describe
from .entities import resolve_entity
from .manager import (
    async_changes_together,
    async_create,
    async_delete,
    async_library,
    async_list,
    async_propose,
    async_suggest,
    async_update,
    get_store,
)
from .model import display_name
from .pricing import amount_text, money
from .totals import period_bounds
from .when import parse_period, parse_when

FIND_CHANGE = p.Schema(
    {
        p.Required(
            "entity",
            description="The sensor in the user's words ('the gas', 'dryer power') "
            "or an entity id.",
        ): str,
        p.Optional(
            "when",
            default="just now",
            description="When, in the user's words: 'just now', 'this morning', "
            "'at 3', 'around 5:20', '20 minutes ago', 'yesterday evening'.",
        ): str,
    }
)
CREATE = p.Schema(
    {
        p.Optional(
            "entity_ids",
            default=list,
            description="Entities the annotation is on: entity ids, or names. "
            "Empty for a general one.",
        ): [str],
        p.Required("label", description="What happened, in a few words."): p.All(
            str, p.Length(min=1, max=MAX_LABEL)
        ),
        p.Required("start", description="Start, ISO 8601 as find_change gave it."): str,
        p.Optional("end", description="End, ISO 8601. Omit for a moment."): str,
        p.Optional("note", description="Longer note."): p.All(
            str, p.Length(max=MAX_NOTE)
        ),
        p.Optional("tags", description="Extra tags."): [str],
        p.Optional(
            "amount", description="The candidate's save_with_amount, if any."
        ): p.Any(None, float, int),
    }
)
NOTE = p.Schema(
    {
        p.Required(
            "label",
            description="What it was, in a few words: 'on holiday', 'guests "
            "staying', 'furnace filter changed'.",
        ): p.All(str, p.Length(min=1, max=MAX_LABEL)),
        p.Optional(
            "when",
            default="just now",
            description="When, in the user's words: 'from Friday to Sunday', "
            "'this weekend', 'last week', 'until Tuesday', 'yesterday', 'this "
            "morning', 'just now'.",
        ): str,
        p.Optional("start", description="Start, ISO 8601, instead of when."): str,
        p.Optional("end", description="End, ISO 8601, with start."): str,
        p.Optional("note", description="Longer note."): p.All(
            str, p.Length(max=MAX_NOTE)
        ),
        p.Optional("tags", description="Extra tags."): [str],
    }
)
LIST = p.Schema(
    {
        p.Optional(
            "when", default="today", description="Period in the user's words."
        ): str,
        p.Optional("label", description="Only this label."): str,
        p.Optional("entity", description="Only annotations on this sensor."): str,
        p.Optional("limit", default=20): p.All(int, p.Range(min=1, max=100)),
    }
)
UPDATE = p.Schema(
    {
        p.Required(
            "annotation_id", description="The id, or 'last' for the most recent."
        ): str,
        p.Optional("label"): p.All(str, p.Length(min=1, max=MAX_LABEL)),
        p.Optional("note"): p.All(str, p.Length(max=MAX_NOTE)),
        p.Optional("tags"): [str],
        p.Optional("start", description="New start, ISO 8601."): str,
        p.Optional("end", description="New end, ISO 8601."): str,
    }
)
BY_ID = p.Schema(
    {
        p.Required(
            "annotation_id", description="The id, or 'last' for the most recent."
        ): str
    }
)
PENDING = p.Schema({p.Optional("limit", default=3): p.All(int, p.Range(1, 20))})
ANSWER = p.Schema(
    {
        p.Required("pending_id"): str,
        p.Required("label", description="What the user said it was."): p.All(
            str, p.Length(min=1, max=MAX_LABEL)
        ),
    }
)
DISMISS = p.Schema({p.Required("pending_id"): str})
TOTALS = p.Schema(
    {
        p.Optional(
            "when",
            default="this week",
            description="The period in the user's words: 'today', 'yesterday', "
            "'this week', 'last week', 'this month', 'last month', 'last 30 "
            "days', 'from Friday to Sunday'.",
        ): str,
        p.Optional("label", description="Only this label ('showers' → 'shower')."): str,
        p.Optional(
            "include_one_offs",
            default=True,
            description="Count one-offs (marked 'don't learn from it').",
        ): bool,
    }
)
COMPARE = p.Schema(
    {
        p.Required(
            "entities",
            description="The meters or sensors, in the user's words or as ids.",
        ): [str],
        p.Optional(
            "when",
            default="this week",
            description="The interval in the user's words: 'today', 'this "
            "week', 'last month', 'from Friday to Sunday'.",
        ): str,
        p.Optional(
            "against",
            default="previous",
            description="previous (the interval just before), week, month or "
            "year (the same time a week, month or year earlier).",
        ): p.In(["previous", "week", "month", "year"]),
    }
)
KNOWN = p.Schema(
    {
        p.Optional("entity", description="Only this sensor, in the user's words."): str,
    }
)


def _looks_like(suggestions: list[dict]) -> list[dict]:
    return [
        {
            "label": s["label"],
            "confidence": s["confidence"],
            "source": s.get("source", "yours"),
            "why": s.get("why", ""),
        }
        for s in suggestions
    ]


def iso(ms: float | None, zone) -> str | None:
    if ms is None:
        return None
    return datetime.fromtimestamp(ms / 1000, zone).isoformat(timespec="seconds")


def parse_ms(value: str) -> int:
    parsed = dt_util.parse_datetime(value)
    if parsed is None:
        raise HomeAssistantError(f"Not a date and time: {value}")
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=dt_util.get_default_time_zone())
    return int(parsed.timestamp() * 1000)


def summarize(annotation: dict, zone) -> dict:
    return {
        "id": annotation["id"],
        "label": annotation["label"],
        "start": iso(annotation["start"], zone),
        "end": iso(annotation["end"], zone),
        "entity_ids": annotation["entity_ids"],
        "tags": annotation["tags"],
        "note": annotation["note"],
    }


def _resolve(hass: HomeAssistant, phrase: str) -> list[str]:
    candidates = [
        (
            state.entity_id,
            str(state.attributes.get("friendly_name") or ""),
            dict(state.attributes),
        )
        for state in hass.states.async_all()
    ]
    return resolve_entity(phrase, candidates)


def _entity_ids(hass: HomeAssistant, values: list[str]) -> list[str]:
    """Entity ids for what the model passed: ids, or names as the user said
    them ("house power"), each taken as its best match."""
    out = []
    for value in values:
        if hass.states.get(value) is not None:
            out.append(value)
            continue
        matches = _resolve(hass, value)
        out.append(matches[0] if matches else value)
    return out


def _window(phrase: str):
    now = dt_util.now()
    return parse_when(phrase, now)


class AnnotationsTool(llm.Tool):
    """Admin-only adapter."""

    integration = DOMAIN

    def __init__(self, name, description, parameters, handler, read_only) -> None:
        self.name = f"{DOMAIN}__{name}"
        self.description = description
        self.parameters = parameters
        self._handler = handler
        self.annotations = llm.ToolAnnotations(
            read_only=read_only,
            destructive=name == "delete",
            idempotent=read_only,
            open_world=False,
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
        try:
            args = self.parameters(tool_input.tool_args)
        except p.Invalid as err:
            raise HomeAssistantError(str(err)) from err
        return llm.ToolResult(data=await self._handler(hass, args))


def candidate(span: dict, name: str, unit: str, zone) -> dict:
    """A proposed span for the model to read back. An appliance's on and off
    (on a power sensor) has its energy as the amount, so it also gets the
    power it drew, and a description that says so."""
    item = {
        "start": span["start_ms"],
        "end": span["end_ms"],
        "kind": span["kind"],
        "amount": span.get("amount", span.get("change")),
    }
    out = {
        "start": iso(span["start_ms"], zone),
        "end": iso(span["end_ms"], zone),
        "kind": span["kind"],
        "description": describe(item, name, unit, zone),
        "amount": span.get("amount"),
        "change": span.get("change"),
        "save_with_amount": span.get("amount", span.get("change")),
        "unit": unit or None,
    }
    if span["kind"] == "on_off":
        out["amount_unit"] = f"{unit}h" if unit in ("W", "kW") else unit or None
        if span.get("step") is not None:
            out["draw"] = span["step"]
    return out


async def _find_change(hass: HomeAssistant, args: dict) -> dict:
    zone = dt_util.get_default_time_zone()
    matches = _resolve(hass, args["entity"])
    if not matches:
        return {"error": f"No sensor matches '{args['entity']}'", "saved": False}
    entity_id = matches[0]
    start, end, around = _window(args["when"])
    spans = await async_propose(hass, entity_id, start, end, around)
    state = hass.states.get(entity_id)
    unit = str(state.attributes.get("unit_of_measurement") or "") if state else ""
    name = str(state.attributes.get("friendly_name") or entity_id) if state else ""
    guesses = [
        _looks_like(
            await async_suggest(
                hass,
                entity_id,
                span["start_ms"],
                span["end_ms"],
                span.get("amount", span.get("change")),
            )
        )
        for span in spans
    ]
    candidates = [
        {**candidate(span, name, unit, zone), "looks_like": guess}
        for span, guess in zip(spans, guesses, strict=True)
    ]
    for span, item in zip(spans, candidates, strict=True):
        together = await _together(hass, entity_id, span)
        if together is None:
            continue
        group, looks_like = together
        item["changed_with"] = [
            {"entity_id": p["entity_id"], "amount": p.get("amount")}
            for p in group["parts"]
            if p["entity_id"] != entity_id
        ]
        item["entity_ids"] = [p["entity_id"] for p in group["parts"]]
        if looks_like:
            item["looks_like"] = looks_like
    return {
        "entity_id": entity_id,
        "other_matches": matches[1:],
        "searched": {
            "from": start.isoformat(timespec="minutes"),
            "to": end.isoformat(timespec="minutes"),
        },
        "candidates": candidates,
        "saved": False,
    }


async def _together(
    hass: HomeAssistant, entity_id: str, span: dict
) -> tuple[dict, list] | None:
    """Other watched meters that changed with this span, as a group with what
    it looks like, or None."""
    watched = await hass.async_add_executor_job(get_store(hass).watched)
    others = [w["entity_id"] for w in watched if w["entity_id"] != entity_id]
    if not others:
        return None
    margin = 10 * 60_000
    groups = await async_changes_together(
        hass,
        [entity_id, *others],
        span["start_ms"] - margin,
        span["end_ms"] + margin,
        {},
    )
    for group in groups:
        for part in group["parts"]:
            if (
                part["entity_id"] == entity_id
                and part["start_ms"] <= span["end_ms"]
                and part["end_ms"] >= span["start_ms"]
            ):
                return group, _looks_like(group["suggestions"])
    return None


async def _create(hass: HomeAssistant, args: dict) -> dict:
    data = {
        "entity_ids": _entity_ids(hass, args["entity_ids"]),
        "label": args["label"],
        "start_ms": parse_ms(args["start"]),
        "end_ms": parse_ms(args["end"]) if args.get("end") else None,
        "note": args.get("note", ""),
        "tags": args.get("tags", []),
        "amount": args.get("amount"),
    }
    created = await async_create(hass, data)
    return {"annotation": summarize(created, dt_util.get_default_time_zone())}


def note_fields(args: dict, now: datetime) -> dict:
    """A general note's fields: on no entity, over the period (or at the
    moment) the user said."""
    if args.get("start"):
        start_ms = parse_ms(args["start"])
        end_ms = parse_ms(args["end"]) if args.get("end") else None
    else:
        start, end = parse_period(args.get("when"), now)
        start_ms = int(start.timestamp() * 1000)
        end_ms = int(end.timestamp() * 1000) if end is not None else None
    return {
        "entity_ids": [],
        "label": args["label"],
        "start_ms": start_ms,
        "end_ms": end_ms,
        "note": args.get("note", ""),
        "tags": args.get("tags", []),
    }


async def _note(hass: HomeAssistant, args: dict) -> dict:
    created = await async_create(hass, note_fields(args, dt_util.now()))
    return {"annotation": summarize(created, dt_util.get_default_time_zone())}


async def _id(hass: HomeAssistant, annotation_id: str) -> str:
    if annotation_id.strip().lower() not in ("last", "latest", "that"):
        return annotation_id
    # Most recently created, not most recent start.
    recent = await async_list(hass, limit=50)
    if not recent:
        raise HomeAssistantError("There are no annotations yet")
    return max(recent, key=lambda a: a["created"])["id"]


async def _list(hass: HomeAssistant, args: dict) -> dict:
    zone = dt_util.get_default_time_zone()
    start, end, _around = _window(args["when"])
    entity_ids = _resolve(hass, args["entity"])[:1] if args.get("entity") else None
    found = await async_list(
        hass,
        start_ms=int(start.timestamp() * 1000),
        end_ms=int(end.timestamp() * 1000),
        entity_ids=entity_ids,
        label=args.get("label"),
        limit=args["limit"],
    )
    return {"annotations": [summarize(a, zone) for a in found], "count": len(found)}


async def _update(hass: HomeAssistant, args: dict) -> dict:
    changes: dict = {k: args[k] for k in ("label", "note", "tags") if k in args}
    if "start" in args:
        changes["start_ms"] = parse_ms(args["start"])
    if "end" in args:
        changes["end_ms"] = parse_ms(args["end"])
    updated = await async_update(hass, await _id(hass, args["annotation_id"]), changes)
    return {"annotation": summarize(updated, dt_util.get_default_time_zone())}


async def _delete(hass: HomeAssistant, args: dict) -> dict:
    annotation_id = await _id(hass, args["annotation_id"])
    await async_delete(hass, annotation_id)
    return {"deleted": annotation_id}


def _prompter(hass: HomeAssistant):
    prompter = hass.data.get(DOMAIN, {}).get(KEY_PROMPTER)
    if prompter is None:
        raise HomeAssistantError("Annotations is not set up")
    return prompter


async def _pending(hass: HomeAssistant, args: dict) -> dict:
    prompter = _prompter(hass)
    items = await prompter.async_open_pending(args["limit"])
    return {
        "pending": [
            {
                "pending_id": item["id"],
                "description": prompter.describe(item),
                "looks_like": _looks_like(await prompter.async_suggest(item)),
            }
            for item in items
        ]
    }


async def _answer(hass: HomeAssistant, args: dict) -> dict:
    created = await _prompter(hass).async_answer(args["pending_id"], args["label"])
    return {"annotation": summarize(created, dt_util.get_default_time_zone())}


async def _dismiss(hass: HomeAssistant, args: dict) -> dict:
    await _prompter(hass).async_dismiss(args["pending_id"])
    return {"dismissed": args["pending_id"]}


async def _known(hass: HomeAssistant, args: dict) -> dict:
    library = await async_library(hass)
    known = [k for k in library["known"] if not k["forgotten"]]
    if args.get("entity"):
        matches = _resolve(hass, args["entity"])[:1]
        known = [k for k in known if k["entity_id"] in matches]
    together = [g for g in library.get("together", []) if not g["forgotten"]]
    if args.get("entity"):
        together = [g for g in together if set(g["entity_ids"]) & set(matches)]
    return {
        "known_changes": [
            {
                "entity_id": k["entity_id"],
                "label": k["label"],
                "times_annotated": k["count"],
                "typical": k["typical"],
            }
            for k in known[:40]
        ],
        "known_together": [
            {
                "entity_ids": g["entity_ids"],
                "label": g["label"],
                "times_annotated": g["count"],
                "typical": g["typical"],
            }
            for g in together[:20]
        ],
    }


def totals_period(phrase: str, now: datetime) -> dict:
    """async_totals arguments for a period in the user's words: a calendar
    day, week or month ("last week"), else the period parse_period finds."""
    text = " ".join((phrase or "this week").lower().split())
    day_ms = 86_400_000
    now_ms = int(now.timestamp() * 1000)
    named = {
        "today": ("day", 0),
        "yesterday": ("day", -day_ms),
        "this week": ("week", 0),
        "last week": ("week", -7 * day_ms),
        "this month": ("month", 0),
    }
    if text in named:
        period, shift = named[text]
        return {"period": period, "anchor_ms": now_ms + shift}
    if text == "last month":
        first = now.replace(day=1, hour=12, minute=0, second=0, microsecond=0)
        return {"period": "month", "anchor_ms": int(first.timestamp() * 1000) - day_ms}
    start, end = parse_period(phrase, now)
    if end is None:
        return {"period": "day", "anchor_ms": int(start.timestamp() * 1000)}
    return {
        "period": "custom",
        "start_ms": int(start.timestamp() * 1000),
        "end_ms": int(end.timestamp() * 1000),
    }


def _figures(row: dict, units: dict, names: dict) -> dict:
    """Count, each meter's use ("Gas meter 14 ft³", one figure per meter,
    never added across meters), and the cost."""
    out: dict = {"count": row["count"]}
    if row["amounts"]:
        out["used"] = ", ".join(
            f"{names.get(e, e)} {v:g} {units.get(e, '')}".strip()
            for e, v in row["amounts"].items()
        )
    if row["cost"] is not None:
        out["cost"] = money(row["cost"], row["currency"])
        if row.get("partial_since"):
            out["cost"] = "at least " + out["cost"]
    return out


async def _totals(hass: HomeAssistant, args: dict) -> dict:
    zone = dt_util.get_default_time_zone()
    found = await async_totals(
        hass,
        **totals_period(args["when"], dt_util.now()),
        include_one_offs=args["include_one_offs"],
        label=args.get("label"),
    )
    units = found.get("units") or {}
    names = {e: display_name(e, hass.states.get(e)) for e in units}
    rows = []
    for row in found["rows"]:
        item = {"label": row["label"], **_figures(row, units, names)}
        before = _figures(row["previous"], units, names)
        item["previous_period"] = before
        change = row["change"].get("cost")
        if change is not None and row["cost"] is not None:
            item["cost_change"] = money(change["abs"], row["currency"]) + (
                f" ({change['pct']:+g}%)" if change["pct"] is not None else ""
            )
        if row.get("unpriced"):
            item["note"] = f"{row['unpriced']} without a price, not in the cost"
        if row.get("partial_since"):
            item["note"] = (
                "Use before "
                + iso(row["partial_since"], zone)
                + (" has no price, so the cost is a lower bound")
            )
        rows.append(item)
    return {
        "from": iso(found["start"], zone),
        "to": iso(found["end"], zone),
        "previous_from": iso(found["previous_start"], zone),
        "totals": rows,
        "priced": found["priced"],
        "note": "Costs are at the Energy dashboard's prices (grid price for "
        "electricity); 'Unlabeled' is what the meters used outside any "
        "annotation.",
    }


def interval(phrase: str, now: datetime) -> tuple[int, int]:
    """[start, end) in ms of a period in the user's words."""
    args = totals_period(phrase, now)
    if args["period"] == "custom":
        return args["start_ms"], args["end_ms"]
    zone = now.tzinfo
    anchor = datetime.fromtimestamp(args["anchor_ms"] / 1000, zone)
    start, end, _, _ = period_bounds(args["period"], anchor)
    return int(start.timestamp() * 1000), int(end.timestamp() * 1000)


async def _compare(hass: HomeAssistant, args: dict) -> dict:
    zone = dt_util.get_default_time_zone()
    start_ms, end_ms = interval(args["when"], dt_util.now())
    found = await async_compare(
        hass,
        _entity_ids(hass, args["entities"]),
        start_ms,
        end_ms,
        args["against"],
    )
    rows = []
    for row in found["rows"]:
        name = display_name(row["entity_id"], hass.states.get(row["entity_id"]))
        item: dict = {"entity": name}
        if row["kind"] == "level":
            item["mean_now"] = row["now"].get("mean")
            item["mean_then"] = row["then"].get("mean")
        else:
            for when in ("now", "then"):
                part = row[when]
                if part.get("amount") is not None:
                    item[f"used_{when}"] = amount_text(part["amount"], row["unit"])
                if part.get("cost") is not None:
                    item[f"cost_{when}"] = money(part["cost"], part["currency"])
        change = row["change"]["amount"]
        if change is not None:
            item["change"] = f"{change['abs']:+g} {row['unit']}".strip() + (
                f" ({change['pct']:+g}%)" if change["pct"] is not None else ""
            )
        cost = row["change"]["cost"]
        if cost is not None:
            item["cost_change"] = money(
                cost["abs"], row["now"].get("currency") or found["currency"]
            )
        rows.append(item)
    return {
        "from": iso(found["start"], zone),
        "to": iso(found["end"], zone),
        "compared_from": iso(found["compare_start"], zone),
        "compared_to": iso(found["compare_end"], zone),
        "so_far": found["so_far"],
        "entities": rows,
        "note": "An interval still in progress is compared only as far as it "
        "has got, with the same part of the past one.",
    }


def create_tools() -> list[llm.Tool]:
    def tool(name, description, schema, handler, read_only):
        return AnnotationsTool(name, description, schema, handler, read_only)

    return [
        tool(
            "known_changes",
            "The library of known changes: what the user has annotated on each "
            "sensor, how often, and what it typically looks like.",
            KNOWN,
            _known,
            True,
        ),
        tool(
            "find_change",
            "Find the change the user means on a sensor (usage on a meter, a "
            "spike, a rise or a drop) near a time. Read-only: saves nothing.",
            FIND_CHANGE,
            _find_change,
            True,
        ),
        tool(
            "create",
            "Save an annotation. Only after the user confirmed label and span.",
            CREATE,
            _create,
            False,
        ),
        tool(
            "note",
            "Save a general annotation, on no sensor: something about the "
            "household over a period or at a moment ('we were away from "
            "Friday to Sunday', 'guests staying this weekend', 'furnace filter "
            "changed today'). Saves at once; read the period back.",
            NOTE,
            _note,
            False,
        ),
        tool("list", "List annotations in a period.", LIST, _list, True),
        tool(
            "totals",
            "Totals per label over a period: how many times, how much each "
            "meter used and what it cost, with the previous period for "
            "comparison ('how much did showers cost this week?').",
            TOTALS,
            _totals,
            True,
        ),
        tool(
            "compare",
            "Compare meters over an interval with a past interval of the same "
            "length ('did we use more gas this week than last?'): how much "
            "each used and cost then and now, and the change. Read-only.",
            COMPARE,
            _compare,
            True,
        ),
        tool("update", "Change an annotation.", UPDATE, _update, False),
        tool("delete", "Delete an annotation.", BY_ID, _delete, False),
        tool(
            "pending",
            "Changes waiting for an answer to 'what was that?', newest first.",
            PENDING,
            _pending,
            True,
        ),
        tool(
            "answer",
            "Answer a 'what was that?' prompt with the user's label; saves it.",
            ANSWER,
            _answer,
            False,
        ),
        tool("dismiss", "Drop a 'what was that?' prompt.", DISMISS, _dismiss, False),
    ]
