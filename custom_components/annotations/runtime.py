"""'What was that?' prompts: watch annotated entities, ask about changes.

Nothing here creates an annotation by itself. A detected change becomes a
pending prompt; the user's answer (notification button, voice, panel)
creates the annotation, and a dismissal drops it.
"""

from __future__ import annotations

import contextlib
import logging
from datetime import UTC, datetime, time, timedelta
from functools import partial
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from .const import (
    CONF_ANNOUNCE_ENTITY,
    CONF_DETECT,
    CONF_MIN_POWER,
    CONF_MIN_STEPS,
    CONF_NOTIFY_TARGETS,
    CONF_QUICK_LABELS,
    CONF_QUIET_END,
    CONF_QUIET_START,
    CONF_SUGGEST_STARTERS,
    CONF_THROTTLE_MINUTES,
    DEFAULT_DETECT,
    DEFAULT_MIN_POWER,
    DEFAULT_MIN_STEPS,
    DEFAULT_QUICK_LABELS,
    DEFAULT_QUIET_END,
    DEFAULT_QUIET_START,
    DEFAULT_SUGGEST_STARTERS,
    DEFAULT_THROTTLE_MINUTES,
    DOMAIN,
    EVENT_CHANGED,
    GAP_MINUTES,
    HOUR12_COUNTRIES,
    LEVEL_MIN_SHARE,
    NOTIFY_LABEL_COUNT,
    PANEL_URL_PATH,
    PENDING_TTL_HOURS,
    SCAN_LOOKBACK_HOURS,
    SCAN_MINUTES,
    SETTLE_MINUTES,
)
from .detect import (
    big_enough,
    clock_span,
    describe,
    detect_changes,
    encode_action,
    in_quiet_hours,
    meter_step,
    parse_action,
)
from .edges import applies
from .library import forget_key, suggest, without_starters
from .manager import async_create
from .store import AnnotationStore
from .together import (
    describe_parts,
    discount_missing,
    group_changes,
    partners,
    suggest_group,
)
from .usage import history_window, measure, states_to_points

_LOGGER = logging.getLogger(__name__)
META_STEP = "step:"


def _time(value: str | None, default: str) -> time:
    try:
        return time.fromisoformat(value or default)
    except ValueError:
        return time.fromisoformat(default)


class Prompter:
    """One per config entry."""

    def __init__(
        self, hass: HomeAssistant, store: AnnotationStore, options: dict
    ) -> None:
        self.hass = hass
        self.store = store
        self.options = options
        self._unsubs: list = []

    # ── options ───────────────────────────────────────────────────────────

    @property
    def enabled(self) -> bool:
        return bool(self.options.get(CONF_DETECT, DEFAULT_DETECT))

    @property
    def notify_services(self) -> list[str]:
        targets = self.options.get(CONF_NOTIFY_TARGETS) or []
        if isinstance(targets, str):
            targets = [targets]
        return [t.strip().removeprefix("notify.") for t in targets if t and t.strip()]

    @property
    def suggest_starters(self) -> bool:
        return bool(self.options.get(CONF_SUGGEST_STARTERS, DEFAULT_SUGGEST_STARTERS))

    @property
    def quick_labels(self) -> bool:
        return bool(self.options.get(CONF_QUICK_LABELS, DEFAULT_QUICK_LABELS))

    @property
    def announce_entity(self) -> str | None:
        return (self.options.get(CONF_ANNOUNCE_ENTITY) or "").strip() or None

    @property
    def throttle_ms(self) -> float:
        minutes = float(
            self.options.get(CONF_THROTTLE_MINUTES, DEFAULT_THROTTLE_MINUTES)
        )
        return minutes * 60_000

    @property
    def min_steps(self) -> float:
        return float(self.options.get(CONF_MIN_STEPS, DEFAULT_MIN_STEPS))

    @property
    def min_power(self) -> float:
        return float(self.options.get(CONF_MIN_POWER, DEFAULT_MIN_POWER))

    def quiet(self, now: datetime) -> bool:
        local = dt_util.as_local(now).time()
        return in_quiet_hours(
            local,
            _time(self.options.get(CONF_QUIET_START), DEFAULT_QUIET_START),
            _time(self.options.get(CONF_QUIET_END), DEFAULT_QUIET_END),
        )

    # ── lifecycle ─────────────────────────────────────────────────────────

    async def async_start(self) -> None:
        self._unsubs.append(
            async_track_time_interval(
                self.hass, self._scheduled, timedelta(minutes=SCAN_MINUTES)
            )
        )
        self._unsubs.append(
            self.hass.bus.async_listen(
                "mobile_app_notification_action", self._handle_action
            )
        )
        self.hass.async_create_task(self.async_scan())

    @callback
    def async_stop(self) -> None:
        while self._unsubs:
            self._unsubs.pop()()

    async def _scheduled(self, _now: datetime) -> None:
        await self.async_scan()

    # ── detection ─────────────────────────────────────────────────────────

    async def async_scan(self) -> list[dict[str, Any]]:
        """Look for settled changes on watched entities; prompt for new ones."""
        now = dt_util.utcnow()
        now_ms = int(now.timestamp() * 1000)
        run = self.hass.async_add_executor_job
        await run(self.store.expire_pending, now_ms - PENDING_TTL_HOURS * 3_600_000)
        if not self.enabled:
            return []
        start = now - timedelta(hours=SCAN_LOOKBACK_HOURS)
        found: dict[str, list[dict[str, Any]]] = {}
        everything: dict[str, list[dict[str, Any]]] = {}
        watches: dict[str, dict[str, Any]] = {}
        for watch in await run(self.store.watched):
            if not watch["enabled"]:
                continue
            entity_id = watch["entity_id"]
            state = self.hass.states.get(entity_id)
            if state is None:
                continue
            points = await self._async_points(entity_id, start, now)
            step = await self._async_step(entity_id, points)
            changes = detect_changes(
                points,
                dict(state.attributes),
                since_ms=start.timestamp() * 1000,
                now_ms=now_ms,
                settle_ms=SETTLE_MINUTES * 60_000,
                min_steps=watch["min_steps"] or self.min_steps,
                gap_minutes=GAP_MINUTES,
                min_share=LEVEL_MIN_SHARE,
                step=step,
                small=applies(dict(state.attributes)),
            )
            everything[entity_id] = changes
            minimum = watch.get("min_power")
            found[entity_id] = await self._async_worth_asking(
                entity_id,
                changes,
                dict(state.attributes),
                self.min_power if minimum is None else minimum,
            )
            watches[entity_id] = watch
        # Meters that changed together are asked about once, as one change.
        groups, singles = group_changes(found)
        batches: list[tuple[str, list[dict[str, Any]]]] = [
            (g["parts"][0]["entity_id"], [g]) for g in groups
        ]
        for entity_id, change in singles:
            batches.append((entity_id, [change]))
        batches.sort(key=lambda b: b[1][0]["start_ms"])
        added: list[dict[str, Any]] = []
        for entity_id, changes in batches:
            new = await run(
                self.store.add_pending, entity_id, changes, now_ms, everything
            )
            added.extend(new)
        # One prompt per entity per scan, newest first, within the throttle.
        prompted: set[str] = set()
        for item in sorted(added, key=lambda i: -i["end"]):
            entity_ids = item["entity_ids"]
            if prompted & set(entity_ids):
                continue
            last = max((watches.get(e, {}).get("last_prompt") or 0) for e in entity_ids)
            if now_ms - last < self.throttle_ms or self.quiet(now):
                continue
            await self._async_prompt(item)
            for e in entity_ids:
                await run(self.store.mark_prompted, e, now_ms)
            prompted |= set(entity_ids)
        if added:
            self._changed()
        return added

    async def _async_worth_asking(
        self,
        entity_id: str,
        changes: list[dict[str, Any]],
        attributes: dict[str, Any],
        min_watts: float,
    ) -> list[dict[str, Any]]:
        """The changes to ask about. A change that clearly looks like one of
        your known changes asks or not as that known change is set in the
        Library ("ask" or "suggest"); by default appliances smaller than the
        sensor's minimum (a fridge) are only suggested. Anything else asks
        unless it is a small appliance (below `min_watts`) you have not
        labeled: those stay on the timeline as guesses."""
        if not changes:
            return []
        run = self.hass.async_add_executor_job
        examples = await run(
            partial(self.store.list, entity_ids=[entity_id], limit=500)
        )
        forgotten = await run(self.store.forgotten)
        modes = await run(self.store.prompt_modes)
        big = big_enough(changes, attributes, min_watts)
        zone = dt_util.get_default_time_zone()
        out = []
        for change in changes:
            small = not any(c is change for c in big)
            guesses = (
                suggest(
                    {
                        "start": change["start_ms"],
                        "end": change["end_ms"],
                        "amount": change.get("amount", change.get("change")),
                    },
                    entity_id,
                    examples,
                    attributes,
                    zone,
                    forgotten,
                    1,
                )
                if examples
                else []
            )
            best = guesses[0] if guesses else None
            if best and best.get("source") == "yours" and best["confidence"] >= 0.5:
                mode = modes.get(forget_key(entity_id, best["label"]))
                if mode is None:
                    mode = "suggest" if small else "ask"
                if mode == "ask":
                    out.append(change)
            elif not small:
                out.append(change)
        return out

    async def _async_step(
        self, entity_id: str, points: list[tuple[float, float | None]]
    ) -> float | None:
        """The entity's resolution, remembered across scans."""
        key = META_STEP + entity_id
        run = self.hass.async_add_executor_job
        stored = await run(self.store.get_meta, key)
        known = float(stored) if stored else None
        seen = meter_step(points)
        options = [x for x in (known, seen) if x]
        step = min(options) if options else None
        if step and step != known:
            await run(self.store.set_meta, key, str(step))
        return step

    async def _async_points(
        self, entity_id: str, start: datetime, end: datetime
    ) -> list[tuple[float, float | None]]:
        from homeassistant.components.recorder import get_instance  # noqa: PLC0415
        from homeassistant.components.recorder.history import (  # noqa: PLC0415
            state_changes_during_period,
        )

        states = await get_instance(self.hass).async_add_executor_job(
            partial(
                state_changes_during_period,
                self.hass,
                start,
                end,
                entity_id,
                no_attributes=True,
                include_start_time_state=True,
            )
        )
        return states_to_points(states.get(entity_id, []))

    # ── answering ─────────────────────────────────────────────────────────

    async def async_answer(
        self, pending_id: str, label: str, note: str | None = None
    ) -> dict[str, Any]:
        """Create the annotation the user described, then close the prompt."""
        item = await self._async_open(pending_id)
        if not label or not label.strip():
            raise ServiceValidationError("A label is required")
        data: dict[str, Any] = {
            "entity_ids": item["entity_ids"],
            "start_ms": item["start"],
            "end_ms": item["end"],
            "label": label,
            "note": note or "",
            "amount": item["amount"],
        }
        if item.get("parts"):
            data["parts"] = {
                p["entity_id"]: {
                    "amount": p.get("amount"),
                    "start_ms": p["start_ms"],
                    "end_ms": p["end_ms"],
                }
                for p in item["parts"]
            }
        annotation = await async_create(self.hass, data)
        await self.hass.async_add_executor_job(
            self.store.close_pending, pending_id, "answered"
        )
        await self._async_clear(pending_id)
        self._changed()
        return annotation

    async def async_answer_many(
        self, pending_ids: list[str], label: str
    ) -> dict[str, Any]:
        """ "Label all like this": answer each prompt with the same label,
        one annotation each (on each change's own meters and span). Only
        on the user's tap; prompts already closed are skipped. Returns
        {annotations, closed}: the annotations, each with the `pending_id`
        it answered, and every prompt that closed (those, and any another
        of the annotations answered too), for Undo."""
        if not label or not label.strip():
            raise ServiceValidationError("A label is required")
        run = self.hass.async_add_executor_job
        before = {i["id"] for i in await run(self.store.open_pending, 1000)}
        out = []
        for pending_id in pending_ids:
            item = await run(self.store.get_pending, pending_id)
            if item is None or item["status"] != "open":
                continue
            annotation = await self.async_answer(pending_id, label)
            out.append({**annotation, "pending_id": pending_id})
        after = {i["id"] for i in await run(self.store.open_pending, 1000)}
        return {"annotations": out, "closed": sorted(before - after)}

    async def async_undo_answers(
        self, annotation_ids: list[str], pending_ids: list[str]
    ) -> list[str]:
        """Undo "label all": delete the annotations made and put their
        prompts back in the queue as they were. Returns the prompts
        reopened."""
        from .manager import async_delete  # noqa: PLC0415

        for annotation_id in annotation_ids:
            with contextlib.suppress(ServiceValidationError, HomeAssistantError):
                await async_delete(self.hass, annotation_id)
        reopened = await self.hass.async_add_executor_job(
            self.store.reopen_pending, pending_ids
        )
        self._changed()
        return reopened

    async def async_close_answered(self, annotation: dict[str, Any]) -> None:
        """An annotation saved in the editor, by voice or a button: close the
        prompts it answers, and their notifications."""
        closed = await self.hass.async_add_executor_job(
            self.store.close_answered,
            annotation["entity_ids"],
            annotation["start"],
            annotation["end"],
        )
        for pending_id in closed:
            await self._async_clear(pending_id)
        if closed:
            self._changed()

    async def async_dismiss(self, pending_id: str) -> None:
        await self._async_open(pending_id)
        await self.hass.async_add_executor_job(
            self.store.close_pending, pending_id, "dismissed"
        )
        await self._async_clear(pending_id)
        self._changed()

    async def _async_open(self, pending_id: str) -> dict[str, Any]:
        item = await self.hass.async_add_executor_job(
            self.store.get_pending, pending_id
        )
        if item is None:
            raise ServiceValidationError(f"Unknown or expired prompt: {pending_id}")
        if item["status"] != "open":
            raise ServiceValidationError(f"Already {item['status']}")
        return item

    @callback
    def _changed(self) -> None:
        self.hass.bus.async_fire(EVENT_CHANGED, {"action": "pending"})

    # ── prompting ─────────────────────────────────────────────────────────

    def name_and_unit(self, entity_id: str) -> tuple[str, str]:
        state = self.hass.states.get(entity_id)
        if state is None:
            return entity_id, ""
        name = state.attributes.get("friendly_name") or entity_id
        return str(name).replace("_", " "), state.attributes.get(
            "unit_of_measurement", ""
        )

    async def async_open_pending(self, limit: int = 50) -> list[dict[str, Any]]:
        """Open prompts, or none while "What was that?" is turned off: prompts
        left from when it was on are not shown (they expire after a day), so
        the panel, the to-do list and voice agree with the switch."""
        if not self.enabled:
            return []
        return await self.hass.async_add_executor_job(self.store.open_pending, limit)

    async def async_suggest(self, item: dict[str, Any]) -> list[dict[str, Any]]:
        """What this change most looks like: your own known changes on the
        entity first, then the starter library for its kind of meter. For
        meters that changed together, what they look like as one change."""
        if item.get("parts"):
            return without_starters(
                await self._async_suggest_group(item), self.suggest_starters
            )
        examples = await self.hass.async_add_executor_job(
            partial(self.store.list, entity_ids=[item["entity_id"]], limit=500)
        )
        forgotten = await self.hass.async_add_executor_job(self.store.forgotten)
        state = self.hass.states.get(item["entity_id"])
        attributes = dict(state.attributes) if state else {}
        change = {
            "start": item["start"],
            "end": item.get("end"),
            "amount": item.get("amount"),
        }
        out = suggest(
            change,
            item["entity_id"],
            examples,
            attributes,
            dt_util.get_default_time_zone(),
            forgotten,
            starters=self.suggest_starters,
        )
        return without_starters(
            await self._async_discount(item, out), self.suggest_starters
        )

    async def _async_discount(
        self, item: dict[str, Any], out: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Less likely if the meters this label usually goes with did not
        change (gas alone is not your shower if it always used water)."""
        entity_id = item["entity_id"]
        others = await self.hass.async_add_executor_job(
            partial(self.store.list, entity_ids=[entity_id], limit=1000)
        )
        mates = partners(entity_id, others)
        if not mates or item.get("end") is None:
            return out
        changed: dict[str, float | None] = {}
        lo, hi = history_window(item["start"], item["end"])
        start = datetime.fromtimestamp(lo / 1000, UTC)
        end = datetime.fromtimestamp(hi / 1000, UTC)
        for other in mates:
            state = self.hass.states.get(other)
            if state is None:
                continue
            try:
                points = await self._async_points(other, start, end)
            except HomeAssistantError:
                continue
            changed[other] = measure(
                points, dict(state.attributes), item["start"], item["end"]
            )
        return discount_missing(
            out, entity_id, others, self._states([entity_id, *mates]), changed
        )

    async def _async_suggest_group(self, item: dict[str, Any]) -> list[dict[str, Any]]:
        run = self.hass.async_add_executor_job
        entity_ids = item["entity_ids"]
        annotations = await run(
            partial(self.store.list, entity_ids=entity_ids, limit=1000)
        )
        forgotten = await run(self.store.forgotten)
        # Known changes can span meters that did not change this time.
        states = self._states(
            sorted({e for a in annotations for e in a["entity_ids"]} | set(entity_ids))
        )
        zone = dt_util.get_default_time_zone()
        single = {}
        for part in item["parts"]:
            change = {
                "start": part["start_ms"],
                "end": part["end_ms"],
                "amount": part.get("amount"),
            }
            single[part["entity_id"]] = suggest(
                change,
                part["entity_id"],
                [a for a in annotations if part["entity_id"] in a["entity_ids"]],
                states.get(part["entity_id"], {}),
                zone,
                forgotten,
                starters=self.suggest_starters,
            )
        group = {
            "start_ms": item["start"],
            "end_ms": item["end"],
            "parts": item["parts"],
        }
        return suggest_group(
            group,
            annotations,
            states,
            forgotten,
            single,
            starters=self.suggest_starters,
        )

    def _states(self, entity_ids: list[str]) -> dict[str, dict[str, Any]]:
        out = {}
        for entity_id in entity_ids:
            state = self.hass.states.get(entity_id)
            out[entity_id] = dict(state.attributes) if state else {}
        return out

    async def async_quick_labels(self, item: dict[str, Any]) -> list[str]:
        """Best guesses first, then the entity's recent labels."""
        ranked = [s["label"] for s in await self.async_suggest(item)]
        recent = []
        for entity_id in item.get("entity_ids") or [item["entity_id"]]:
            recent += await self.hass.async_add_executor_job(
                self.store.labels_for, entity_id, NOTIFY_LABEL_COUNT
            )
        out: list[str] = []
        for label in ranked + recent:
            if label.lower() not in {x.lower() for x in out}:
                out.append(label)
        return out[:NOTIFY_LABEL_COUNT]

    @property
    def hour12(self) -> bool:
        """Home Assistant keeps 12/24 h per user, in the browser; for text it
        writes itself (notifications, to-do items, voice) it follows the
        home's country."""
        country = getattr(getattr(self.hass, "config", None), "country", None)
        return isinstance(country, str) and country.upper() in HOUR12_COUNTRIES

    def describe(self, item: dict[str, Any], with_time: bool = True) -> str:
        zone = dt_util.get_default_time_zone()
        if item.get("parts"):
            what = describe_parts(item["parts"], self._states(item["entity_ids"]))
            name, unit = what, ""
        else:
            name, unit = self.name_and_unit(item["entity_id"])
        return describe(item, name, unit, zone, hour12=self.hour12, with_time=with_time)

    def when(self, item: dict[str, Any]) -> str:
        """'7:56–8:05 PM', in the home's zone and clock."""
        return clock_span(
            item["start"], item["end"], dt_util.get_default_time_zone(), self.hour12
        )

    async def _async_prompt(self, item: dict[str, Any]) -> None:
        message = self.describe(item)
        best = await self.async_suggest(item)
        if best and best[0]["confidence"] >= 0.5:
            if best[0].get("source") == "typical":
                message += f". Maybe {best[0]['label']}?"
            else:
                message += f". Looks like {best[0]['label']}?"
        if self.notify_services:
            labels = await self.async_quick_labels(item) if self.quick_labels else []
            actions = [
                {"action": encode_action(item["id"], "label", label), "title": label}
                for label in labels
            ]
            actions.append(
                {
                    "action": encode_action(item["id"], "reply"),
                    "title": "Something else…",
                    "behavior": "textInput",
                    "textInputButtonTitle": "Save",
                    "textInputPlaceholder": "What was it?",
                }
            )
            actions.append(
                {"action": encode_action(item["id"], "dismiss"), "title": "Dismiss"}
            )
            for service in self.notify_services:
                await self._async_call(
                    "notify",
                    service,
                    {
                        "title": "What was that?",
                        "message": message,
                        "data": {
                            "tag": f"{DOMAIN}_{item['id']}",
                            "url": f"/{PANEL_URL_PATH}",
                            "clickAction": f"/{PANEL_URL_PATH}",
                            "actions": actions,
                        },
                    },
                )
        if self.announce_entity:
            await self._async_call(
                "assist_satellite",
                "announce",
                {
                    "entity_id": self.announce_entity,
                    "message": f"What was that? {message}. Ask me to note it.",
                },
            )

    async def _async_call(self, domain: str, service: str, data: dict) -> None:
        try:
            await self.hass.services.async_call(domain, service, data, blocking=False)
        except HomeAssistantError as err:
            _LOGGER.warning("Could not call %s.%s: %s", domain, service, err)

    async def _async_clear(self, pending_id: str) -> None:
        for service in self.notify_services:
            if not self.hass.services.has_service("notify", service):
                continue
            await self._async_call(
                "notify",
                service,
                {
                    "message": "clear_notification",
                    "data": {"tag": f"{DOMAIN}_{pending_id}"},
                },
            )

    async def _handle_action(self, event: Event) -> None:
        parsed = parse_action(str(event.data.get("action", "")))
        if parsed is None:
            return
        pending_id, kind, label = parsed
        try:
            if kind == "label" and label:
                await self.async_answer(pending_id, label)
            elif kind == "reply":
                reply = str(event.data.get("reply_text") or "").strip()
                if reply:
                    await self.async_answer(pending_id, reply)
            else:
                await self.async_dismiss(pending_id)
        except HomeAssistantError as err:
            _LOGGER.warning("Prompt action for %s failed: %s", pending_id, err)
