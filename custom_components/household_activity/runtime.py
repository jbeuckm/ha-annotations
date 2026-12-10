"""The running integration: periodic scans, labelling and notifications."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta
from functools import partial
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from .bumps import detect_mode, find_bumps
from .const import (
    CONF_GAP_MINUTES,
    CONF_LOOKBACK_HOURS,
    CONF_METERS,
    CONF_MIN_DURATION,
    CONF_MIN_STEPS,
    CONF_NOTIFY_SERVICE,
    CONF_SCAN_INTERVAL,
    DATAPOINTS_DOMAIN,
    DEFAULT_GAP_MINUTES,
    DEFAULT_LOOKBACK_HOURS,
    DEFAULT_MIN_DURATION,
    DEFAULT_MIN_STEPS,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    GROUP_SLACK_MINUTES,
    NOTIFY_LABEL_COUNT,
    PANEL_URL_PATH,
    SETTLE_MINUTES,
    SIMILAR_DURATION_SLACK_MINUTES,
    SIMILAR_TOLERANCE,
    STATUS_IGNORED,
    STATUS_LABELLED,
    STATUS_NEW,
)
from .events import (
    describe_event,
    encode_action,
    group_bumps,
    is_significant,
    is_similar,
    meter_step,
    parse_action,
    record_payload,
    settled,
    states_to_points,
)
from .store import EventStore

_LOGGER = logging.getLogger(__name__)

EVENT_CHANGED = f"{DOMAIN}_events_changed"
META_LAST_SCAN = "last_scan_ms"
META_STEP = "step:"
# Enough to hold every unlabelled event when re-checking them.
MAX_INBOX = 5000
# Each scan re-reads this much history before the last scan, so a bump that
# straddled the previous scan is seen whole.
RESCAN_OVERLAP = timedelta(hours=3)
# Only events that ended this recently trigger a notification; older ones
# (the first scan's backlog) wait quietly in the inbox.
NOTIFY_MAX_AGE = timedelta(hours=2)


class Runtime:
    """One per config entry."""

    def __init__(self, hass: HomeAssistant, store: EventStore, options: dict) -> None:
        self.hass = hass
        self.store = store
        self.options = options
        self._unsubs: list = []

    # ── options ───────────────────────────────────────────────────────────

    @property
    def meters(self) -> list[str]:
        return list(self.options.get(CONF_METERS, []))

    @property
    def gap_minutes(self) -> float:
        return float(self.options.get(CONF_GAP_MINUTES, DEFAULT_GAP_MINUTES))

    @property
    def min_steps(self) -> float:
        return float(self.options.get(CONF_MIN_STEPS, DEFAULT_MIN_STEPS))

    @property
    def min_duration_ms(self) -> float:
        minutes = float(self.options.get(CONF_MIN_DURATION, DEFAULT_MIN_DURATION))
        return minutes * 60_000

    @property
    def notify_service(self) -> str | None:
        service = (self.options.get(CONF_NOTIFY_SERVICE) or "").strip()
        return service.removeprefix("notify.") or None

    # ── lifecycle ─────────────────────────────────────────────────────────

    async def async_start(self) -> None:
        interval = timedelta(
            minutes=float(self.options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL))
        )
        self._unsubs.append(
            async_track_time_interval(self.hass, self._scheduled_scan, interval)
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

    async def _scheduled_scan(self, _now: datetime) -> None:
        await self.async_scan()

    # ── scanning ──────────────────────────────────────────────────────────

    async def async_scan(self) -> list[dict[str, Any]]:
        """Find settled bumps since the last scan and store new events."""
        if not self.meters:
            return []
        now = dt_util.utcnow()
        last = await self.hass.async_add_executor_job(
            self.store.get_meta, META_LAST_SCAN
        )
        if last:
            start = (
                datetime.fromtimestamp(int(last) / 1000, now.tzinfo) - RESCAN_OVERLAP
            )
        else:
            hours = float(self.options.get(CONF_LOOKBACK_HOURS, DEFAULT_LOOKBACK_HOURS))
            start = now - timedelta(hours=hours)
        now_ms = now.timestamp() * 1000
        settle_ms = SETTLE_MINUTES * 60_000
        bumps_by_meter: dict[str, list] = {}
        steps: dict[str, float] = {}
        for entity_id in self.meters:
            points = await self._async_points(entity_id, start, now)
            state = self.hass.states.get(entity_id)
            mode = detect_mode(dict(state.attributes) if state else {})
            if mode != "counter":
                _LOGGER.warning("%s is not a cumulative meter; skipping", entity_id)
                continue
            step = await self._async_step(entity_id, points)
            if step:
                steps[entity_id] = step
            bumps = await self.hass.async_add_executor_job(
                partial(find_bumps, mode=mode, gap_minutes=self.gap_minutes),
                [list(point) for point in points],
            )
            bumps_by_meter[entity_id] = settled(bumps, now_ms, settle_ms)
        groups = [
            group
            for group in group_bumps(bumps_by_meter, GROUP_SLACK_MINUTES * 60_000)
            if is_significant(group, steps, self.min_steps, self.min_duration_ms)
        ]
        purged = await self._async_purge_small(steps)
        created = await self.hass.async_add_executor_job(
            self.store.upsert, groups, GROUP_SLACK_MINUTES * 60_000
        )
        await self.hass.async_add_executor_job(
            self.store.set_meta, META_LAST_SCAN, str(int(now_ms - settle_ms))
        )
        if groups or purged:
            self._changed()
        for event in created:
            if now_ms - event["end"] <= NOTIFY_MAX_AGE.total_seconds() * 1000:
                await self._async_notify(event)
        return created

    async def _async_step(
        self, entity_id: str, points: list[tuple[float, float | None]]
    ) -> float | None:
        """The meter's resolution, remembered across scans (a quiet window may
        show no single step)."""
        key = META_STEP + entity_id
        stored = await self.hass.async_add_executor_job(self.store.get_meta, key)
        known = float(stored) if stored else None
        seen = meter_step(points)
        step = min(x for x in (known, seen) if x) if (known or seen) else None
        if step and step != known:
            await self.hass.async_add_executor_job(self.store.set_meta, key, str(step))
        return step

    async def _async_purge_small(self, steps: dict[str, float]) -> int:
        """Drop queued events that the current thresholds would not have made,
        such as the backlog from before a threshold was raised."""
        events = await self.hass.async_add_executor_job(
            self.store.list, STATUS_NEW, MAX_INBOX
        )
        small = [
            event["id"]
            for event in events
            if not is_significant(event, steps, self.min_steps, self.min_duration_ms)
        ]
        return await self.hass.async_add_executor_job(self.store.delete, small)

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

    # ── labelling ─────────────────────────────────────────────────────────

    async def async_label(
        self, event_id: str, label: str, note: str | None = None
    ) -> dict[str, Any]:
        """Save the label as a Data Points range note, then mark it labelled."""
        event = await self._async_event(event_id)
        if not label or not label.strip():
            raise ServiceValidationError("A label is required")
        if not self.hass.services.has_service(DATAPOINTS_DOMAIN, "record"):
            raise HomeAssistantError(
                "Data Points (hass_datapoints) is not installed; labels are stored there"
            )
        zone = dt_util.get_default_time_zone()
        await self.hass.services.async_call(
            DATAPOINTS_DOMAIN,
            "record",
            record_payload(event, " ".join(label.split()), zone, note),
            blocking=True,
        )
        updated = await self.hass.async_add_executor_job(
            self.store.set_status, event_id, STATUS_LABELLED, label
        )
        await self._async_clear_notification(event_id)
        self._changed()
        return updated

    async def async_ignore(self, event_id: str) -> dict[str, Any]:
        await self._async_event(event_id)
        updated = await self.hass.async_add_executor_job(
            self.store.set_status, event_id, STATUS_IGNORED
        )
        await self._async_clear_notification(event_id)
        self._changed()
        return updated

    async def async_similar(self, event_id: str) -> list[dict[str, Any]]:
        """Unlabelled events like this one (any status), newest first."""
        event = await self.hass.async_add_executor_job(self.store.get, event_id)
        if event is None:
            raise ServiceValidationError(f"Unknown event: {event_id}")
        candidates = await self.hass.async_add_executor_job(
            self.store.list, STATUS_NEW, MAX_INBOX
        )
        return [
            other
            for other in candidates
            if other["id"] != event_id
            and is_similar(
                event,
                other,
                SIMILAR_TOLERANCE,
                SIMILAR_DURATION_SLACK_MINUTES * 60_000,
            )
        ]

    async def async_label_many(self, event_ids: list[str], label: str) -> int:
        """Label each event; ones already handled meanwhile are skipped."""
        done = 0
        for event_id in event_ids:
            try:
                await self.async_label(event_id, label)
            except ServiceValidationError as err:
                _LOGGER.debug("Skipping %s: %s", event_id, err)
                continue
            done += 1
        return done

    async def async_ignore_many(self, event_ids: list[str]) -> int:
        done = 0
        for event_id in event_ids:
            try:
                await self.async_ignore(event_id)
            except ServiceValidationError as err:
                _LOGGER.debug("Skipping %s: %s", event_id, err)
                continue
            done += 1
        return done

    async def _async_event(self, event_id: str) -> dict[str, Any]:
        event = await self.hass.async_add_executor_job(self.store.get, event_id)
        if event is None:
            raise ServiceValidationError(f"Unknown event: {event_id}")
        if event["status"] != STATUS_NEW:
            raise ServiceValidationError(
                f"Event {event_id} is already {event['status']}"
            )
        return event

    @callback
    def _changed(self) -> None:
        self.hass.bus.async_fire(EVENT_CHANGED)

    # ── notifications ─────────────────────────────────────────────────────

    def _names_and_units(self, event: dict[str, Any]) -> tuple[dict, dict]:
        names: dict[str, str] = {}
        units: dict[str, str] = {}
        for entity_id in event["meters"]:
            state = self.hass.states.get(entity_id)
            if state is None:
                continue
            names[entity_id] = state.attributes.get("friendly_name", entity_id)
            units[entity_id] = state.attributes.get("unit_of_measurement", "")
        return names, units

    async def _async_notify(self, event: dict[str, Any]) -> None:
        service = self.notify_service
        if not service:
            return
        labels = await self.hass.async_add_executor_job(
            self.store.recent_labels, NOTIFY_LABEL_COUNT
        )
        actions = [
            {"action": encode_action(event["id"], label), "title": label}
            for label in labels
        ]
        actions.append({"action": encode_action(event["id"]), "title": "Ignore"})
        names, units = self._names_and_units(event)
        message = describe_event(event, names, units, dt_util.get_default_time_zone())
        try:
            await self.hass.services.async_call(
                "notify",
                service,
                {
                    "title": "What was that?",
                    "message": message,
                    "data": {
                        "tag": f"{DOMAIN}_{event['id']}",
                        "url": f"/{PANEL_URL_PATH}",
                        "clickAction": f"/{PANEL_URL_PATH}",
                        "actions": actions,
                    },
                },
                blocking=False,
            )
        except HomeAssistantError as err:
            _LOGGER.warning("Could not notify %s: %s", service, err)

    async def _async_clear_notification(self, event_id: str) -> None:
        service = self.notify_service
        if not service or not self.hass.services.has_service("notify", service):
            return
        await self.hass.services.async_call(
            "notify",
            service,
            {"message": "clear_notification", "data": {"tag": f"{DOMAIN}_{event_id}"}},
            blocking=False,
        )

    async def _handle_action(self, event: Event) -> None:
        parsed = parse_action(str(event.data.get("action", "")))
        if parsed is None:
            return
        event_id, kind, label = parsed
        try:
            if kind == "label" and label:
                await self.async_label(event_id, label)
            else:
                await self.async_ignore(event_id)
        except HomeAssistantError as err:
            _LOGGER.warning("Notification action for %s failed: %s", event_id, err)
