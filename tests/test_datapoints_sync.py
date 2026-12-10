"""Sync with Data Points (hass_datapoints), against a fake Data Points that
behaves like the real one: a record service that fires
`hass_datapoints_event_recorded`, and a store with get, update and delete
that fire nothing but its change listeners."""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from custom_components.annotations import datapoints as dp
from custom_components.annotations.const import (
    DATAPOINTS_EVENT_RECORDED,
    EVENT_CHANGED,
    MAX_LABEL,
)
from custom_components.annotations.dp_sync import DatapointsSync, async_export
from custom_components.annotations.store import AnnotationStore

HOUR = 3_600_000
T0 = int(datetime(2026, 12, 1, 12, 0, tzinfo=UTC).timestamp() * 1000)


def iso(ms: int) -> str:
    return datetime.fromtimestamp(ms / 1000, UTC).isoformat()


# ── a fake Home Assistant and Data Points ────────────────────────────────


class Bus:
    def __init__(self) -> None:
        self.listeners: dict[str, list] = {}
        self.fired: list[tuple[str, dict]] = []

    def async_listen(self, event_type, listener):
        self.listeners.setdefault(event_type, []).append(listener)
        return lambda: self.listeners[event_type].remove(listener)

    def async_fire(self, event_type, data=None):
        self.fired.append((event_type, dict(data or {})))
        for listener in list(self.listeners.get(event_type, [])):
            listener(SimpleNamespace(data=dict(data or {})))


class Services:
    def __init__(self, bus: Bus) -> None:
        self.bus = bus
        self.handlers: dict[tuple[str, str], object] = {}
        self.calls: list[tuple[str, str, dict]] = []

    def has_service(self, domain, service):
        return (domain, service) in self.handlers

    def register(self, domain, service, handler):
        self.handlers[(domain, service)] = handler
        self.bus.async_fire(
            "service_registered", {"domain": domain, "service": service}
        )

    def remove(self, domain, service):
        self.handlers.pop((domain, service), None)
        self.bus.async_fire("service_removed", {"domain": domain, "service": service})

    async def async_call(self, domain, service, data, blocking=False):
        self.calls.append((domain, service, dict(data)))
        handler = self.handlers.get((domain, service))
        if handler is None:
            raise RuntimeError(f"no service {domain}.{service}")
        await handler(dict(data))


class FakeDatapointsStore:
    """The parts of Data Points' DatapointsStore that sync uses."""

    def __init__(self) -> None:
        self.events: dict[str, dict] = {}
        self.listeners: list = []
        self.fail = False

    def async_add_listener(self, listener):
        self.listeners.append(listener)
        return lambda: self.listeners.remove(listener)

    def _notify(self):
        for listener in list(self.listeners):
            listener()

    async def async_record(
        self, message, annotation=None, date=None, end_date=None, **kw
    ):
        start = (
            datetime.fromisoformat(date).astimezone(UTC) if date else datetime.now(UTC)
        )
        end = datetime.fromisoformat(end_date).astimezone(UTC) if end_date else None
        event = {
            "id": str(uuid.uuid4()),
            "timestamp": start.isoformat(),
            "message": message,
            "annotation": annotation if annotation is not None else message,
            "entity_ids": kw.get("entity_ids") or [],
            "device_ids": kw.get("device_ids") or [],
            "area_ids": kw.get("area_ids") or [],
            "label_ids": kw.get("label_ids") or [],
            "icon": kw.get("icon") or "mdi:bookmark",
            "color": kw.get("color") or "#03a9f4",
            "dev": False,
            "automation_id": None,
            "end_timestamp": end.isoformat() if end and end != start else None,
            "tags": list(kw.get("tags") or []),
        }
        self.events[event["id"]] = event
        self._notify()
        return dict(event)

    async def async_get_events(
        self, start=None, end=None, entity_ids=None, limit=None, offset=0
    ):
        if self.fail:
            raise RuntimeError("database is closed")
        events = sorted(self.events.values(), key=lambda e: e["timestamp"])
        if start is not None:
            lo = dp.to_ms(start)
            events = [
                e
                for e in events
                if dp.to_ms(e["end_timestamp"] or e["timestamp"]) >= lo
            ]
        if end is not None:
            hi = dp.to_ms(end)
            events = [e for e in events if dp.to_ms(e["timestamp"]) <= hi]
        return [dict(e) for e in events]

    async def async_update_event(
        self, event_id, timestamp=None, end_timestamp=None, clear_end=False, **fields
    ):
        event = self.events.get(event_id)
        if event is None:
            return None
        for key, value in fields.items():
            if value is not None:
                event[key] = value
        if timestamp is not None:
            event["timestamp"] = timestamp
        if clear_end:
            event["end_timestamp"] = None
        elif end_timestamp is not None:
            event["end_timestamp"] = end_timestamp
        self._notify()
        return dict(event)

    async def async_delete_event(self, event_id):
        found = self.events.pop(event_id, None) is not None
        if found:
            self._notify()
        return found

    # A user editing in the Data Points panel.
    def edit(self, event_id, **fields):
        self.events[event_id].update(fields)
        self._notify()

    def remove(self, event_id):
        del self.events[event_id]
        self._notify()


class Datapoints:
    """Loads and unloads like the integration: store in hass.data, then the
    record service; unloading removes the service, then the store."""

    def __init__(self, hass) -> None:
        self.hass = hass
        self.store = FakeDatapointsStore()

    def load(self):
        self.hass.data["hass_datapoints"] = {"store": self.store}
        self.hass.config_entries.entries = ["entry"]
        self.hass.services.register("hass_datapoints", "record", self.record)

    def unload(self):
        self.hass.services.remove("hass_datapoints", "record")
        self.hass.data["hass_datapoints"].pop("store", None)

    async def record(self, data):
        event = await self.store.async_record(
            data["message"],
            annotation=data.get("annotation"),
            date=data.get("date"),
            end_date=data.get("end_date"),
            entity_ids=data.get("entity_ids"),
            device_ids=data.get("device_ids"),
            area_ids=data.get("area_ids"),
            label_ids=data.get("label_ids"),
            icon=data.get("icon"),
            color=data.get("color"),
            tags=data.get("tags"),
        )
        self.hass.bus.async_fire(DATAPOINTS_EVENT_RECORDED, event)
        return event


class Clock:
    def __init__(self) -> None:
        self.ms = T0 + 1000 * HOUR

    def __call__(self) -> int:
        return self.ms

    def tick(self, ms: int = 1000) -> int:
        self.ms += ms
        return self.ms


@pytest.fixture
def store(tmp_path):
    return AnnotationStore(str(tmp_path / "a.db"))


@pytest.fixture
def clock(monkeypatch, store):
    clock = Clock()
    # The store stamps created/updated with the wall clock; use ours.
    from custom_components.annotations import store as store_module

    monkeypatch.setattr(store_module, "_now_ms", clock)
    return clock


@pytest.fixture
async def hass():
    bus = Bus()

    async def run(fn, *args):
        return fn(*args)

    loop = asyncio.get_running_loop()
    entries = SimpleNamespace(entries=[])
    entries.async_entries = lambda domain: list(entries.entries)
    return SimpleNamespace(
        bus=bus,
        services=Services(bus),
        data={},
        loop=loop,
        config_entries=entries,
        async_add_executor_job=run,
        async_create_task=loop.create_task,
    )


@pytest.fixture
def datapoints(hass):
    return Datapoints(hass)


@pytest.fixture
async def sync(hass, store, clock):
    sync = DatapointsSync(hass, store, now=clock)
    sync.delay = 0
    yield sync
    sync.async_stop()


async def settle(sync: DatapointsSync) -> None:
    for _ in range(200):
        await asyncio.sleep(0)
        if sync._task is None or sync._task.done():
            await asyncio.sleep(0)
            if sync._task is None or sync._task.done():
                return
    raise AssertionError("sync did not settle")


async def started(sync, datapoints, first=True) -> DatapointsSync:
    datapoints.load()
    await sync.async_start()
    await settle(sync)
    return sync


def note(**fields) -> dict:
    return {
        "id": "n1",
        "timestamp": iso(T0),
        "message": "on holiday",
        "annotation": "on holiday",
        "entity_ids": [],
        "device_ids": [],
        "area_ids": [],
        "label_ids": [],
        "icon": "mdi:bookmark",
        "color": "#03a9f4",
        "dev": False,
        "automation_id": None,
        "end_timestamp": None,
        "tags": [],
        **fields,
    }


async def record(datapoints, **data) -> dict:
    """A note made in Data Points (its panel, a script)."""
    return await datapoints.record({"message": "kettle", **data})


# ── field mapping ────────────────────────────────────────────────────────


class DescribeMapping:
    def it_maps_a_note_to_annotation_fields(self):
        fields = dp.to_annotation(
            note(
                message="dryer",
                annotation="the big load",
                entity_ids=["sensor.power"],
                end_timestamp=iso(T0 + HOUR),
                tags=["laundry"],
                color="#f80",
            )
        )
        assert fields == {
            "start_ms": T0,
            "end_ms": T0 + HOUR,
            "label": "dryer",
            "note": "the big load",
            "tags": ["laundry"],
            "entity_ids": ["sensor.power"],
            "color": "#ff8800",
            "source_id": "datapoints:n1",
        }

    def it_keeps_a_long_message_whole_in_the_note(self):
        message = "Away at the lake " + "x" * 100
        fields = dp.to_annotation(note(message=message, annotation=message))
        assert len(fields["label"]) == MAX_LABEL
        assert fields["label"].endswith("…")
        assert fields["note"] == message
        back = dp.to_datapoints(
            {**_stored(fields), "id": "a"}, None
        )  # no previous: the note gives the message back
        assert back["message"] == message
        assert back["annotation"] == message

    def it_takes_the_first_line_of_a_message_as_the_label(self):
        fields = dp.to_annotation(
            note(message="Guests\nMum and Dad until Sunday", annotation="bring towels")
        )
        assert fields["label"] == "Guests"
        assert fields["note"] == "Guests\nMum and Dad until Sunday\n\nbring towels"
        back = dp.to_datapoints({**_stored(fields), "id": "a"})
        assert back["message"] == "Guests\nMum and Dad until Sunday"
        assert back["annotation"] == "bring towels"

    def it_maps_an_entity_less_note_to_a_general_annotation(self):
        fields = dp.to_annotation(note())
        assert fields["entity_ids"] == []
        assert fields["note"] == ""
        back = dp.to_datapoints({**_stored(fields), "id": "a"})
        assert back["message"] == back["annotation"] == "on holiday"
        assert back["entity_ids"] == []

    def it_keeps_what_annotations_cannot_hold_on_a_round_trip(self):
        original = note(
            message="m" * 200,
            annotation="details",
            device_ids=["dev1"],
            area_ids=["kitchen"],
            label_ids=["lbl"],
            icon="mdi:airplane",
            color="#abc",
            tags=[f"t{i}" for i in range(25)],
        )
        fields = dp.to_annotation(original)
        assert len(fields["tags"]) == 20
        back = dp.to_datapoints({**_stored(fields), "id": "a"}, original)
        for key in (
            "message",
            "annotation",
            "device_ids",
            "area_ids",
            "label_ids",
            "icon",
            "color",
            "tags",
        ):
            assert back[key] == original[key], key
        assert dp.note_hash({**original, **back}) == dp.note_hash(original)

    def it_sends_an_edited_label_as_the_message(self):
        original = note(message="kettle", annotation="kettle")
        fields = {**_stored(dp.to_annotation(original)), "label": "tea", "id": "a"}
        back = dp.to_datapoints(fields, original)
        assert back["message"] == "tea"
        assert back["annotation"] == "tea"

    def it_makes_record_service_data(self):
        data = dp.record_data(
            dp.to_datapoints(
                {
                    "id": "a",
                    "start": T0,
                    "end": T0 + HOUR,
                    "label": "x",
                    "note": "",
                    "tags": ["t"],
                    "entity_ids": ["sensor.a"],
                    "color": None,
                }
            )
        )
        assert data == {
            "message": "x",
            "annotation": "x",
            "date": iso(T0),
            "end_date": iso(T0 + HOUR),
            "entity_ids": ["sensor.a"],
            "tags": ["t"],
        }


def _stored(fields: dict) -> dict:
    out = {k: v for k, v in fields.items() if k not in ("start_ms", "end_ms")}
    return {**out, "start": fields["start_ms"], "end": fields["end_ms"]}


# ── starting, stopping, pausing ──────────────────────────────────────────


class DescribeLifecycle:
    async def it_does_nothing_without_data_points(self, hass, sync, store):
        store.create({"label": "shower", "start_ms": T0, "entity_ids": ["sensor.gas"]})
        await sync.async_start()
        await settle(sync)
        assert not sync.active
        assert hass.services.calls == []
        assert sync.status()["installed"] is False
        assert sync.status()["state"] == "absent"

    async def it_starts_when_data_points_loads_and_stops_when_it_unloads(
        self, hass, sync, store, datapoints
    ):
        await sync.async_start()
        assert not sync.active
        datapoints.load()  # registers hass_datapoints.record
        await settle(sync)
        assert sync.active
        assert sync.status()["state"] == "syncing"
        await record(datapoints)
        await settle(sync)
        assert [a["label"] for a in store.all()] == ["kettle"]

        datapoints.unload()
        await settle(sync)
        assert not sync.active
        assert sync.status()["state"] == "paused"
        assert datapoints.store.listeners == []

    async def it_pauses_without_deleting_when_data_points_goes_away(
        self, hass, sync, store, datapoints
    ):
        await started(sync, datapoints)
        await record(datapoints, message="dryer")
        await settle(sync)
        datapoints.unload()
        await settle(sync)
        datapoints.store.events.clear()  # its database is gone too
        assert await sync.async_sync() == dict.fromkeys(
            ("pulled", "pushed", "updated", "deleted", "linked", "failed"), 0
        )
        assert [a["label"] for a in store.all()] == ["dryer"]

    async def it_survives_data_points_failing_mid_sync(
        self, hass, sync, store, datapoints, caplog
    ):
        await started(sync, datapoints)
        await record(datapoints, message="dryer")
        await settle(sync)
        datapoints.store.fail = True
        with caplog.at_level(logging.WARNING):
            await sync.async_sync()
        assert "Could not read Data Points notes" in caplog.text
        assert len(store.all()) == 1
        assert sync.status()["last_error"]

    async def it_resumes_and_catches_up_when_data_points_is_back(
        self, hass, sync, store, datapoints, clock
    ):
        await started(sync, datapoints)
        made = await record(datapoints, message="dryer")
        await settle(sync)
        datapoints.unload()
        await settle(sync)
        # Edited in Annotations while Data Points was away.
        [a] = store.all()
        clock.tick()
        store.update(a["id"], {"label": "washer"})
        await settle(sync)
        assert datapoints.store.events[made["id"]]["message"] == "dryer"
        datapoints.load()
        await settle(sync)
        assert datapoints.store.events[made["id"]]["message"] == "washer"

    async def it_reports_its_status(self, hass, sync, store, datapoints):
        await started(sync, datapoints)
        await record(datapoints)
        await settle(sync)
        status = sync.status()
        assert status["installed"] is True
        assert status["state"] == "syncing"
        assert status["notes"] == 1
        assert status["last_checked"] is not None


# ── Data Points → Annotations ────────────────────────────────────────────


class DescribeFromDatapoints:
    async def it_copies_a_new_note(self, hass, sync, store, datapoints):
        await started(sync, datapoints)
        made = await record(
            datapoints,
            message="guests staying",
            date=iso(T0),
            end_date=iso(T0 + 48 * HOUR),
            tags=["family"],
        )
        await settle(sync)
        [a] = store.all()
        assert (a["label"], a["start"], a["end"]) == (
            "guests staying",
            T0,
            T0 + 48 * HOUR,
        )
        assert a["entity_ids"] == []  # a general annotation
        assert a["tags"] == ["family"]
        assert a["source_id"] == f"datapoints:{made['id']}"
        assert (
            EVENT_CHANGED,
            {"action": "create", "id": a["id"], "origin": "datapoints"},
        ) in hass.bus.fired

    async def it_copies_an_edit(self, hass, sync, store, datapoints):
        await started(sync, datapoints)
        made = await record(datapoints, message="kettle", entity_ids=["sensor.power"])
        await settle(sync)
        datapoints.store.edit(made["id"], message="tea", entity_ids=[])
        await settle(sync)
        [a] = store.all()
        assert a["label"] == "tea"
        assert a["entity_ids"] == []

    async def it_copies_a_delete(self, hass, sync, store, datapoints):
        await started(sync, datapoints)
        made = await record(datapoints)
        await record(datapoints, message="other")
        await settle(sync)
        datapoints.store.remove(made["id"])
        await settle(sync)
        assert [a["label"] for a in store.all()] == ["other"]

    async def it_finds_edits_by_polling_without_the_listener(
        self, hass, sync, store, datapoints
    ):
        await started(sync, datapoints)
        made = await record(datapoints)
        await settle(sync)
        datapoints.store.events[made["id"]]["message"] = "tea"  # no listener call
        await sync._on_poll()
        await settle(sync)
        assert store.all()[0]["label"] == "tea"

    async def it_skips_development_notes(self, hass, sync, store, datapoints):
        datapoints.store.events["d"] = note(id="d", dev=True)
        await started(sync, datapoints)
        assert store.all() == []


# ── Annotations → Data Points ────────────────────────────────────────────


class DescribeToDatapoints:
    async def it_records_a_new_annotation_and_learns_its_id(
        self, hass, sync, store, datapoints
    ):
        await started(sync, datapoints)
        a = store.create(
            {
                "label": "on holiday",
                "start_ms": T0,
                "end_ms": T0 + 72 * HOUR,
                "note": "lake",
            }
        )
        hass.bus.async_fire(EVENT_CHANGED, {"action": "create", "id": a["id"]})
        await settle(sync)
        [event] = datapoints.store.events.values()
        assert event["message"] == "on holiday"
        assert event["annotation"] == "lake"
        assert event["entity_ids"] == []
        assert dp.to_ms(event["end_timestamp"]) == T0 + 72 * HOUR
        [link] = store.dp_links()
        assert (link["annotation_id"], link["datapoints_id"]) == (a["id"], event["id"])

    async def it_sends_an_edit(self, hass, sync, store, datapoints, clock):
        await started(sync, datapoints)
        a = store.create(
            {"label": "kettle", "start_ms": T0, "entity_ids": ["sensor.power"]}
        )
        await sync.async_sync()
        clock.tick()
        store.update(a["id"], {"label": "tea", "end_ms": T0 + HOUR})
        hass.bus.async_fire(EVENT_CHANGED, {"action": "update", "id": a["id"]})
        await settle(sync)
        [event] = datapoints.store.events.values()
        assert event["message"] == "tea"
        assert dp.to_ms(event["end_timestamp"]) == T0 + HOUR

    async def it_sends_a_delete(self, hass, sync, store, datapoints):
        await started(sync, datapoints)
        a = store.create({"label": "kettle", "start_ms": T0})
        store.create({"label": "other", "start_ms": T0})
        await sync.async_sync()
        store.delete(a["id"])
        await sync.async_sync()
        assert [e["message"] for e in datapoints.store.events.values()] == ["other"]
        assert len(store.dp_links()) == 1

    async def it_matches_a_recorded_note_it_was_not_told_about(
        self, hass, sync, store, datapoints, monkeypatch
    ):
        from custom_components.annotations import dp_sync

        monkeypatch.setattr(dp_sync, "RECORD_WAIT_S", 0.01)
        await started(sync, datapoints)

        async def silent(data):  # records, but fires no event
            await datapoints.store.async_record(data["message"], date=data["date"])

        hass.services.handlers[("hass_datapoints", "record")] = silent
        store.create({"label": "kettle", "start_ms": T0})
        await sync.async_sync()
        assert len(store.dp_links()) == 1
        assert len(datapoints.store.events) == 1


# ── no loops, no duplicates ──────────────────────────────────────────────


class DescribeNoLoops:
    async def it_ignores_the_echo_of_its_own_writes(
        self, hass, sync, store, datapoints
    ):
        await started(sync, datapoints)
        a = store.create(
            {"label": "shower", "start_ms": T0, "entity_ids": ["sensor.gas"]}
        )
        hass.bus.async_fire(EVENT_CHANGED, {"action": "create", "id": a["id"]})
        await settle(sync)
        # The recorded event and the store listener both fired; neither came
        # back as a second annotation or a second note.
        assert len(store.all()) == 1
        assert len(datapoints.store.events) == 1
        quiet = await sync.async_sync()
        assert not any(quiet.values())

    async def it_settles_after_an_edit_on_each_side(
        self, hass, sync, store, datapoints, clock
    ):
        await started(sync, datapoints)
        made = await record(datapoints)
        await settle(sync)
        datapoints.store.edit(made["id"], message="tea")
        await settle(sync)
        [a] = store.all()
        clock.tick()
        store.update(a["id"], {"note": "green"})
        hass.bus.async_fire(EVENT_CHANGED, {"action": "update", "id": a["id"]})
        await settle(sync)
        assert datapoints.store.events[made["id"]]["annotation"] == "green"
        record_calls = len(hass.services.calls)
        assert not any((await sync.async_sync()).values())
        assert len(hass.services.calls) == record_calls
        assert len(store.all()) == 1 and len(datapoints.store.events) == 1

    async def it_ignores_its_own_annotation_changes(
        self, hass, sync, store, datapoints
    ):
        await started(sync, datapoints)
        hass.bus.async_fire(
            EVENT_CHANGED, {"action": "update", "id": "x", "origin": "datapoints"}
        )
        assert sync._task is None or sync._task.done()


# ── conflicts ────────────────────────────────────────────────────────────


class DescribeLatestEditWins:
    async def _both_edited(self, hass, sync, store, datapoints, clock, annotation_last):
        await started(sync, datapoints)
        made = await record(datapoints)
        await settle(sync)
        [a] = store.all()
        sync.active = False  # hold the sync while both sides change
        if annotation_last:
            clock.tick()
            datapoints.store.edit(made["id"], message="from data points")
            clock.tick()
            store.update(a["id"], {"label": "from annotations"})
        else:
            clock.tick()
            store.update(a["id"], {"label": "from annotations"})
            clock.tick()
            datapoints.store.edit(made["id"], message="from data points")
        clock.tick()
        sync.active = True
        await sync.async_sync()
        return store.all()[0], datapoints.store.events[made["id"]]

    async def it_keeps_the_annotation_edited_last(
        self, hass, sync, store, datapoints, clock
    ):
        a, event = await self._both_edited(hass, sync, store, datapoints, clock, True)
        assert a["label"] == event["message"] == "from annotations"

    async def it_keeps_the_note_edited_last(self, hass, sync, store, datapoints, clock):
        a, event = await self._both_edited(hass, sync, store, datapoints, clock, False)
        assert a["label"] == event["message"] == "from data points"


# ── the first sync ───────────────────────────────────────────────────────


class DescribeFirstSync:
    async def it_brings_both_sides_together(self, hass, sync, store, datapoints):
        store.create({"label": "shower", "start_ms": T0, "entity_ids": ["sensor.gas"]})
        datapoints.store.events["n1"] = note()
        await started(sync, datapoints)
        assert sorted(a["label"] for a in store.all()) == ["on holiday", "shower"]
        assert sorted(e["message"] for e in datapoints.store.events.values()) == [
            "on holiday",
            "shower",
        ]
        assert len(store.dp_links()) == 2

    async def it_maps_notes_imported_before_instead_of_copying_them(
        self, hass, sync, store, datapoints
    ):
        # Imported once with the old Import button; edited in Data Points since.
        imported = store.create(
            {
                "label": "kettle",
                "start_ms": T0,
                "entity_ids": ["sensor.power"],
                "source_id": "datapoints:n1",
            }
        )
        datapoints.store.events["n1"] = note(message="tea", entity_ids=["sensor.power"])
        await started(sync, datapoints)
        [a] = store.all()
        assert a["id"] == imported["id"]
        assert a["label"] == "tea"  # the edit since the import came in
        assert len(datapoints.store.events) == 1
        assert store.dp_links()[0]["datapoints_id"] == "n1"

    async def it_never_deletes(self, hass, sync, store, datapoints):
        # Imported once, then deleted in Data Points before sync began.
        store.create(
            {"label": "kettle", "start_ms": T0, "source_id": "datapoints:gone"}
        )
        # And a stale mapping from an interrupted first sync.
        kept = store.create({"label": "dryer", "start_ms": T0 + HOUR})
        store.dp_link(kept["id"], "missing", "x", "y", note(id="missing"))
        datapoints.store.events["n1"] = note()
        await started(sync, datapoints)
        labels = sorted(a["label"] for a in store.all())
        assert labels == ["dryer", "kettle", "on holiday"]
        assert "kettle" in [e["message"] for e in datapoints.store.events.values()]

    async def it_does_not_delete_everything_when_data_points_comes_back_empty(
        self, hass, sync, store, datapoints
    ):
        await started(sync, datapoints)
        await record(datapoints)
        await record(datapoints, message="dryer")
        await settle(sync)
        datapoints.store.events.clear()
        await sync.async_sync()
        assert len(store.all()) == 2


# ── limited Data Points (no store methods) ───────────────────────────────


class DescribeLimited:
    async def it_syncs_creates_from_events_alone(
        self, hass, sync, store, datapoints, caplog
    ):
        datapoints.load()
        hass.data["hass_datapoints"]["store"] = object()  # internals changed
        with caplog.at_level(logging.WARNING):
            await sync.async_start()
            await settle(sync)
            await record(datapoints, message="dryer")
            await settle(sync)
        assert [a["label"] for a in store.all()] == ["dryer"]
        assert sync.status()["state"] == "limited"
        a = store.create({"label": "kettle", "start_ms": T0})
        hass.bus.async_fire(EVENT_CHANGED, {"action": "create", "id": a["id"]})
        for _ in range(20):
            await asyncio.sleep(0)
        assert [c[2]["message"] for c in hass.services.calls] == ["kettle"]
        assert sorted(a["label"] for a in store.all()) == ["dryer", "kettle"]
        assert len(store.dp_links()) == 2


# ── export ───────────────────────────────────────────────────────────────


class DescribeExport:
    async def it_exports_without_duplicates(self, hass, sync, store, datapoints):
        await started(sync, datapoints)
        made = await record(
            datapoints, message="dryer", icon="mdi:tumble-dryer", device_ids=["d1"]
        )
        await settle(sync)
        datapoints.unload()
        store.create({"label": "on holiday", "start_ms": T0, "end_ms": T0 + 24 * HOUR})
        store.create({"label": "old", "start_ms": T0, "source_id": "datapoints:n9"})
        first = await async_export(hass, store)
        again = await async_export(hass, store)
        ids = [e["id"] for e in first]
        assert ids == [e["id"] for e in again]
        assert len(set(ids)) == 3
        synced = next(e for e in first if e["id"] == made["id"])
        assert synced["icon"] == "mdi:tumble-dryer"
        assert synced["device_ids"] == ["d1"]
        assert "n9" in ids
        holiday = next(e for e in first if e["message"] == "on holiday")
        assert holiday["entity_ids"] == []
        assert set(holiday) == set(made)  # Data Points' event shape
