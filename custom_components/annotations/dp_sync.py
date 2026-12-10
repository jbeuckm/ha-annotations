"""Live two-way sync with Data Points (hass_datapoints), whenever it is
loaded. Nothing to turn on; without Data Points this does nothing.

Data Points has a public service to record a note, and fires
`hass_datapoints_event_recorded` with the stored note (and its id) after.
It has no server-side way to update or delete a note: its websocket
commands for that are admin-only and need a browser connection. So edits
and deletes going to Data Points use its store's own methods
(`hass.data["hass_datapoints"]["store"].async_update_event`,
`.async_delete_event`, `.async_get_events`), checked for before each use.
Without them, sync falls back to creates only and logs why.

Data Points fires no event when a note is edited or deleted, and keeps no
updated-at time, so its notes are compared against the hashes in the
mapping table: on a short poll, when the panel opens, and at once when its
store's change listener (also internal) says something changed.

- Every note ↔ annotation pair is kept in `datapoints_map`, with each
  side's hash when last synced, so nothing is created twice and a write we
  made is not taken for an edit (no loops).
- When both sides changed, the later edit wins. A Data Points edit is
  dated when it was noticed: at once while its listener works, else at the
  next poll.
- The first sync only adds and updates, never deletes. After that, a delete
  on either side deletes the other.
- If Data Points goes away, sync pauses; nothing is deleted because one
  side is missing. It resumes when Data Points is back.
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import time
from datetime import timedelta
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_interval

from . import datapoints as dp
from .const import (
    DATAPOINTS_DOMAIN,
    DATAPOINTS_EVENT_RECORDED,
    DATAPOINTS_POLL_SECONDS,
    DATAPOINTS_RECORD,
    DATAPOINTS_SOURCE,
    EVENT_CHANGED,
)
from .model import InvalidAnnotation
from .store import AnnotationStore

_LOGGER = logging.getLogger(__name__)

ORIGIN = "datapoints"
SYNCED_KEY = "datapoints_synced"
# How long to wait for Data Points to say which id it gave a new note.
RECORD_WAIT_S = 5.0


def _key(message: str, timestamp: str | None) -> tuple[str, int | None]:
    return (message, dp.to_ms(timestamp))


class DatapointsSync:
    """Keeps annotations and Data Points notes the same, both ways."""

    def __init__(self, hass: HomeAssistant, store: AnnotationStore, now=None) -> None:
        self.hass = hass
        self.store = store
        self._now = now or (lambda: int(time.time() * 1000))
        self._lock = asyncio.Lock()
        self._unsubs: list = []
        self._listening_on: Any = None
        self._dp_unsub = None
        self._outgoing: dict[tuple[str, int | None], asyncio.Future] = {}
        self._touched_ms: int | None = None
        self._task: asyncio.Task | None = None
        self._again = False
        self._warned: set[str] = set()
        self.delay = 1.0
        self.active = False
        self.last_checked: int | None = None
        self.last_error: str | None = None
        self.linked = 0

    # ── lifecycle ─────────────────────────────────────────────────────────

    async def async_start(self) -> None:
        bus = self.hass.bus
        self._unsubs = [
            bus.async_listen(EVENT_CHANGED, self._on_annotations_changed),
            bus.async_listen(DATAPOINTS_EVENT_RECORDED, self._on_recorded),
            bus.async_listen("service_registered", self._on_service),
            bus.async_listen("service_removed", self._on_service),
            bus.async_listen("component_loaded", self._on_service),
            async_track_time_interval(
                self.hass, self._on_poll, timedelta(seconds=DATAPOINTS_POLL_SECONDS)
            ),
        ]
        await self.async_check()

    @callback
    def async_stop(self) -> None:
        for unsub in self._unsubs:
            with contextlib.suppress(Exception):
                unsub()
        self._unsubs = []
        self._detach()
        if self._task and not self._task.done():
            self._task.cancel()
        self.active = False

    def available(self) -> bool:
        """Data Points is loaded: its record service is there."""
        return bool(
            self.hass.services.has_service(DATAPOINTS_DOMAIN, DATAPOINTS_RECORD)
        )

    def _dp_store(self) -> Any:
        return (self.hass.data.get(DATAPOINTS_DOMAIN) or {}).get("store")

    def _has(self, name: str) -> bool:
        return callable(getattr(self._dp_store(), name, None))

    def _warn_once(self, key: str, message: str, *args: Any) -> None:
        if key not in self._warned:
            self._warned.add(key)
            _LOGGER.warning(message, *args)

    async def async_check(self) -> None:
        """Start syncing when Data Points is loaded, pause when it isn't."""
        if self.available():
            self._attach()
            if not self.active:
                self.active = True
                _LOGGER.info("Data Points is loaded: keeping annotations in sync")
                self.schedule(0)
        elif self.active:
            self.active = False
            self._detach()
            _LOGGER.info("Data Points is not loaded: sync paused")

    def _attach(self) -> None:
        """Listen to Data Points' store for changes, if it lets us. It is a
        new object after Data Points reloads."""
        store = self._dp_store()
        if store is self._listening_on:
            return
        self._detach()
        if store is not None and callable(getattr(store, "async_add_listener", None)):
            with contextlib.suppress(Exception):
                self._dp_unsub = store.async_add_listener(self._on_dp_changed)
                self._listening_on = store

    def _detach(self) -> None:
        if self._dp_unsub is not None:
            with contextlib.suppress(Exception):
                self._dp_unsub()
        self._dp_unsub = None
        self._listening_on = None

    # ── triggers ──────────────────────────────────────────────────────────

    @callback
    def schedule(self, delay: float | None = None) -> None:
        """Sync soon; changes that come close together are synced once."""
        if not self.active:
            return
        if self._task is not None and not self._task.done():
            self._again = True
            return
        self._task = self.hass.async_create_task(
            self._run(self.delay if delay is None else delay)
        )

    async def _run(self, delay: float) -> None:
        while True:
            self._again = False
            if delay:
                await asyncio.sleep(delay)
            await self.async_sync()
            if not self._again:
                return

    @callback
    def _on_annotations_changed(self, event: Event) -> None:
        if event.data.get("origin") == ORIGIN:
            return
        if self.active and not self._has("async_get_events"):
            if event.data.get("action") == "create" and event.data.get("id"):
                self.hass.async_create_task(self._push_new(event.data["id"]))
            return
        self.schedule()

    @callback
    def _on_recorded(self, event: Event) -> None:
        note = dict(event.data)
        future = self._outgoing.pop(
            _key(str(note.get("message") or ""), note.get("timestamp")), None
        )
        if future is not None and not future.done():
            future.set_result(note)  # our own write coming back
            return
        if not self.active or note.get("dev"):
            return
        self._touched_ms = self._now()
        if self._has("async_get_events"):
            self.schedule()
        else:
            self.hass.async_create_task(self._pull_one(note))

    @callback
    def _on_dp_changed(self) -> None:
        self._touched_ms = self._now()
        self.schedule()

    @callback
    def _on_service(self, event: Event) -> None:
        if DATAPOINTS_DOMAIN in (event.data.get("domain"), event.data.get("component")):
            self.hass.async_create_task(self.async_check())

    async def _on_poll(self, _now=None) -> None:
        await self.async_check()
        self.schedule(0)

    # ── status ────────────────────────────────────────────────────────────

    def status(self) -> dict[str, Any]:
        installed = self.active or bool(
            self.hass.config_entries.async_entries(DATAPOINTS_DOMAIN)
        )
        if not installed:
            state = "absent"
        elif not self.active:
            state = "paused"
        elif not (
            self._has("async_get_events")
            and self._has("async_update_event")
            and self._has("async_delete_event")
        ):
            state = "limited"
        else:
            state = "syncing"
        return {
            "installed": installed,
            "state": state,
            "notes": self.linked,
            "last_checked": self.last_checked,
            "last_error": self.last_error,
        }

    # ── the sync itself ───────────────────────────────────────────────────

    async def _job(self, fn, *args):
        return await self.hass.async_add_executor_job(fn, *args)

    def _changed(self, action: str, annotation_id: str) -> None:
        self.hass.bus.async_fire(
            EVENT_CHANGED, {"action": action, "id": annotation_id, "origin": ORIGIN}
        )

    async def async_sync(self) -> dict[str, int]:
        """Compare both sides and bring each up to date. Returns counts."""
        counts = dict.fromkeys(
            ("pulled", "pushed", "updated", "deleted", "linked", "failed"), 0
        )
        async with self._lock:
            store = self._dp_store()
            if not self.active or store is None:
                return counts
            if not self._has("async_get_events"):
                self._warn_once(
                    "list",
                    "Data Points' store has no async_get_events: only new notes "
                    "are synced, edits and deletes are not",
                )
                return counts
            try:
                notes = await store.async_get_events()
            except Exception as err:  # noqa: BLE001 - Data Points may be unloading
                self._error(f"Could not read Data Points notes: {err}")
                return counts
            await self._sync(store, notes, counts)
            self.last_checked = self._now()
        return counts

    def _error(self, message: str) -> None:
        self.last_error = message
        _LOGGER.warning(message)

    async def _sync(self, store, notes: list[dict], counts: dict[str, int]) -> None:
        notes_by_id = {str(n["id"]): n for n in notes if not n.get("dev")}
        annotations = {a["id"]: a for a in await self._job(self.store.all)}
        links = await self._job(self.store.dp_links)
        first = await self._job(self.store.get_meta, SYNCED_KEY) is None
        may_delete = not first
        if links and not notes_by_id:
            # Every note gone at once looks like a lost database, not edits.
            may_delete = False
            self._warn_once(
                "empty",
                "Data Points returned no notes but %d are synced; not deleting "
                "their annotations",
                len(links),
            )
        if first:
            # The first sync only adds: a pair missing a side (left by an
            # interrupted first sync) is dropped, and what is left of it is
            # copied over again below rather than deleted later.
            for link in [
                link
                for link in links
                if link["annotation_id"] not in annotations
                or link["datapoints_id"] not in notes_by_id
            ]:
                await self._job(self.store.dp_unlink, link["annotation_id"])
                links.remove(link)
        linked_a = {link["annotation_id"] for link in links}
        linked_d = {link["datapoints_id"] for link in links}

        for link in links:
            a = annotations.get(link["annotation_id"])
            note = notes_by_id.get(link["datapoints_id"])
            try:
                await self._sync_pair(store, link, a, note, may_delete, counts)
            except Exception as err:  # noqa: BLE001 - one bad note mustn't stop sync
                counts["failed"] += 1
                self._error(
                    f"Could not sync Data Points note {link['datapoints_id']}: {err}"
                )

        # Notes new to us: adopt an earlier import or a twin, else copy.
        unlinked = [a for a in annotations.values() if a["id"] not in linked_a]
        for note_id, note in notes_by_id.items():
            if note_id in linked_d:
                continue
            try:
                twin = self._twin(note, unlinked)
                if twin is not None:
                    unlinked.remove(twin)
                    await self._adopt(store, twin, note, counts)
                else:
                    await self._pull_create(note)
                    counts["pulled"] += 1
            except Exception as err:  # noqa: BLE001
                counts["failed"] += 1
                self._error(f"Could not copy Data Points note {note_id}: {err}")

        # Annotations new to Data Points.
        for a in unlinked:
            try:
                if await self._push_create(a):
                    counts["pushed"] += 1
                else:
                    counts["failed"] += 1
            except Exception as err:  # noqa: BLE001
                counts["failed"] += 1
                self._error(
                    f"Could not send annotation {a['id']} to Data Points: {err}"
                )

        if first and not counts["failed"]:
            await self._job(self.store.set_meta, SYNCED_KEY, str(self._now()))
        self.linked = len(await self._job(self.store.dp_links))

    @staticmethod
    def _twin(note: dict, unlinked: list[dict]) -> dict | None:
        """An annotation that already is this note: imported from it before
        (source_id), or the same times and label."""
        source = dp.source_id(str(note["id"]))
        for a in unlinked:
            if a.get("source_id") == source:
                return a
        for a in unlinked:
            if dp.matches(note, a):
                return a
        return None

    async def _sync_pair(self, store, link, a, note, may_delete, counts) -> None:
        if a is None and note is None:
            await self._job(self.store.dp_unlink, link["annotation_id"])
            return
        if a is None:
            if may_delete and await self._push_delete(store, note):
                await self._job(self.store.dp_unlink, link["annotation_id"])
                counts["deleted"] += 1
            return
        if note is None:
            if may_delete:
                await self._job(self.store.delete, a["id"])
                await self._job(self.store.dp_unlink, a["id"])
                self._changed("delete", a["id"])
                counts["deleted"] += 1
            return
        a_changed = dp.annotation_hash(a) != link["annotation_hash"]
        d_changed = dp.note_hash(note) != link["datapoints_hash"]
        if not a_changed and not d_changed:
            return
        if a_changed and d_changed:
            noticed = self._touched_ms
            d_time = noticed if noticed and noticed > link["synced"] else self._now()
            a_changed = (a.get("updated") or 0) > d_time
        if a_changed:
            if await self._push_update(store, a, note):
                counts["updated"] += 1
        else:
            await self._pull_update(a, note)
            counts["updated"] += 1

    async def _link(self, a: dict, note: dict) -> None:
        await self._job(
            self.store.dp_link,
            a["id"],
            str(note["id"]),
            dp.annotation_hash(a),
            dp.note_hash(note),
            note,
            self._now(),
        )

    # Data Points → Annotations

    async def _pull_create(self, note: dict) -> dict:
        fields = dp.to_annotation(note)
        existing = await self._job(self.store.by_source, fields["source_id"])
        if existing is not None:
            created = await self._job(
                self.store.update,
                existing["id"],
                {k: v for k, v in fields.items() if k != "source_id"},
            )
            self._changed("update", created["id"])
        else:
            created = await self._job(self.store.create, fields)
            self._changed("create", created["id"])
        await self._link(created, note)
        return created

    async def _pull_update(self, a: dict, note: dict) -> None:
        fields = dp.to_annotation(note)
        fields.pop("source_id")
        try:
            updated = await self._job(self.store.update, a["id"], fields)
        except InvalidAnnotation as err:
            raise ValueError(f"not a valid annotation ({err})") from err
        await self._link(updated, note)
        self._changed("update", a["id"])

    async def _pull_one(self, note: dict) -> None:
        """Limited mode: copy one new note from its recorded event."""
        links = await self._job(self.store.dp_links)
        if str(note.get("id")) in {link["datapoints_id"] for link in links}:
            return
        try:
            await self._pull_create(note)
            self.linked = len(links) + 1
        except Exception as err:  # noqa: BLE001
            self._error(f"Could not copy Data Points note {note.get('id')}: {err}")

    async def _adopt(self, store, a: dict, note: dict, counts) -> None:
        """Link an annotation that already is this note. If they differ, the
        side edited since the copy wins: an annotation never edited after
        it was imported takes the note's edits."""
        same = dp.annotation_hash(a) == dp.annotation_hash(
            {**a, **_as_annotation(dp.to_annotation(note))}
        )
        await self._link(a, note)
        counts["linked"] += 1
        if same:
            return
        edited_here = (a.get("updated") or 0) > (a.get("created") or 0)
        if edited_here and await self._push_update(store, a, note):
            counts["updated"] += 1
        elif not edited_here:
            await self._pull_update(a, note)
            counts["updated"] += 1

    # Annotations → Data Points

    async def _push_new(self, annotation_id: str) -> None:
        """Limited mode: send one new annotation."""
        a = await self._job(self.store.get, annotation_id)
        if a is not None:
            await self._push_create(a)

    async def _push_create(self, a: dict) -> bool:
        """Record the annotation in Data Points, and link it to the id Data
        Points gives it (from its recorded event: the service returns
        nothing)."""
        fields = dp.to_datapoints(a)
        key = _key(fields["message"], fields["timestamp"])
        future: asyncio.Future = self.hass.loop.create_future()
        self._outgoing[key] = future
        try:
            await self.hass.services.async_call(
                DATAPOINTS_DOMAIN,
                DATAPOINTS_RECORD,
                dp.record_data(fields),
                blocking=True,
            )
            note = await asyncio.wait_for(future, RECORD_WAIT_S)
        except TimeoutError:
            note = await self._find_recorded(fields)
        finally:
            self._outgoing.pop(key, None)
        if note is None:
            self._error(
                f"Data Points recorded annotation {a['id']} but did not say its "
                "id; it will be matched on the next sync"
            )
            return False
        await self._link(a, note)
        return True

    async def _find_recorded(self, fields: dict) -> dict | None:
        store = self._dp_store()
        if store is None or not self._has("async_get_events"):
            return None
        found = await store.async_get_events(fields["timestamp"], fields["timestamp"])
        start = dp.to_ms(fields["timestamp"])
        for note in found:
            if note.get("message") == fields["message"] and (
                dp.to_ms(note.get("timestamp")) == start
            ):
                return note
        return None

    async def _push_update(self, store, a: dict, note: dict) -> bool:
        if not self._has("async_update_event"):
            self._warn_once(
                "update",
                "Data Points' store has no async_update_event: annotation edits "
                "are not sent to Data Points",
            )
            return False
        fields = dp.to_datapoints(a, note)
        updated = await store.async_update_event(
            str(note["id"]), **dp.update_kwargs(fields)
        )
        if updated is None:
            raise ValueError("it is no longer in Data Points")
        await self._link(a, updated)
        return True

    async def _push_delete(self, store, note: dict) -> bool:
        if not self._has("async_delete_event"):
            self._warn_once(
                "delete",
                "Data Points' store has no async_delete_event: deleted "
                "annotations stay in Data Points",
            )
            return False
        await store.async_delete_event(str(note["id"]))
        return True


def _as_annotation(fields: dict) -> dict:
    """Annotation fields (start_ms, end_ms) as a stored annotation's keys."""
    out = {k: v for k, v in fields.items() if k not in ("start_ms", "end_ms")}
    out["start"] = fields["start_ms"]
    out["end"] = fields["end_ms"]
    return out


async def async_export(hass: HomeAssistant, store: AnnotationStore) -> list[dict]:
    """Every annotation as a Data Points event. One already synced keeps its
    Data Points id (and what only Data Points holds); the rest get a stable
    id from the annotation's, so exporting again makes no duplicates."""
    annotations = await hass.async_add_executor_job(store.all)
    links = {
        link["annotation_id"]: link
        for link in await hass.async_add_executor_job(store.dp_links)
    }
    out = []
    for a in annotations:
        link = links.get(a["id"])
        if link is not None:
            out.append(dp.export_note(a, link["datapoints_id"], link["note"]))
            continue
        source = a.get("source_id") or ""
        note_id = (
            source[len(DATAPOINTS_SOURCE) :]
            if source.startswith(DATAPOINTS_SOURCE)
            else dp.export_id(a["id"])
        )
        out.append(dp.export_note(a, note_id))
    return out
