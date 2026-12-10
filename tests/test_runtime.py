"""Tests for scanning, labelling and notification handling."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock
from zoneinfo import ZoneInfo

import pytest
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from custom_components.household_activity import runtime as runtime_module
from custom_components.household_activity.events import encode_action
from custom_components.household_activity.runtime import EVENT_CHANGED, Runtime
from custom_components.household_activity.store import EventStore

NOW = datetime(2026, 1, 15, 16, 0, tzinfo=UTC)
BERLIN = ZoneInfo("Europe/Berlin")
METER = SimpleNamespace(
    attributes={
        "state_class": "total_increasing",
        "device_class": "water",
        "unit_of_measurement": "L",
        "friendly_name": "Water meter",
    }
)


def _ms(dt: datetime) -> float:
    return dt.timestamp() * 1000


@pytest.fixture(autouse=True)
def clock(monkeypatch):
    monkeypatch.setattr(
        runtime_module,
        "dt_util",
        SimpleNamespace(utcnow=lambda: NOW, get_default_time_zone=lambda: BERLIN),
    )


@pytest.fixture
def hass():
    async def run(fn, *args):
        return fn(*args)

    hass = MagicMock()
    hass.async_add_executor_job = AsyncMock(side_effect=run)
    hass.services.async_call = AsyncMock()
    hass.services.has_service = MagicMock(return_value=True)
    hass.states.get = MagicMock(return_value=METER)
    return hass


@pytest.fixture
def store(tmp_path):
    return EventStore(str(tmp_path / "events.db"))


def _runtime(hass, store, **options):
    return Runtime(hass, store, {"meters": ["sensor.water"], **options})


def _event(store, minutes_ago=30, length=10):
    end = _ms(NOW - timedelta(minutes=minutes_ago))
    start = end - length * 60_000
    [event] = store.upsert(
        [
            {
                "start": start,
                "end": end,
                "meters": {"sensor.water": {"amount": 40, "start": start, "end": end}},
            }
        ],
        120_000,
    )
    return event


class DescribeScan:
    async def it_stores_settled_bumps_as_events_and_skips_running_ones(
        self, hass, store
    ):
        runtime = _runtime(hass, store)
        t = NOW - timedelta(hours=1)
        points = [
            (_ms(t), 100.0),
            (_ms(t + timedelta(minutes=2)), 110.0),
            (_ms(t + timedelta(minutes=4)), 140.0),
            # A new bump 2 minutes ago, still running.
            (_ms(NOW - timedelta(minutes=2)), 150.0),
        ]
        runtime._async_points = AsyncMock(return_value=points)
        created = await runtime.async_scan()
        assert len(created) == 1
        assert created[0]["meters"]["sensor.water"]["amount"] == 40
        hass.bus.async_fire.assert_called_with(EVENT_CHANGED)
        assert store.get_meta("last_scan_ms") == str(int(_ms(NOW) - 10 * 60_000))

    async def it_skips_meters_that_are_not_cumulative(self, hass, store):
        hass.states.get = MagicMock(
            return_value=SimpleNamespace(attributes={"state_class": "measurement"})
        )
        runtime = _runtime(hass, store)
        runtime._async_points = AsyncMock(return_value=[(0, 1.0), (60_000, 5.0)])
        assert await runtime.async_scan() == []

    async def it_rescans_from_before_the_last_scan(self, hass, store):
        store.set_meta("last_scan_ms", str(int(_ms(NOW - timedelta(hours=1)))))
        runtime = _runtime(hass, store)
        runtime._async_points = AsyncMock(return_value=[])
        await runtime.async_scan()
        start = runtime._async_points.call_args.args[1]
        assert start == NOW - timedelta(hours=4)

    async def it_notifies_only_for_recent_events(self, hass, store):
        runtime = _runtime(hass, store, notify_service="notify.mobile_app_phone")
        t = NOW - timedelta(hours=5)
        runtime._async_points = AsyncMock(
            return_value=[(_ms(t), 1.0), (_ms(t + timedelta(minutes=1)), 2.0)]
        )
        await runtime.async_scan()
        hass.services.async_call.assert_not_called()


class DescribeLabel:
    async def it_records_a_data_points_note_then_marks_the_event(self, hass, store):
        runtime = _runtime(hass, store)
        event = _event(store)
        updated = await runtime.async_label(event["id"], " dish  washer ")
        domain, service, data = hass.services.async_call.call_args_list[0].args[:3]
        assert (domain, service) == ("hass_datapoints", "record")
        assert data["tags"] == ["dish washer"]
        assert data["entity_ids"] == ["sensor.water"]
        assert "end_date" in data
        assert updated["status"] == "labelled"
        assert updated["label"] == "dish washer"
        hass.bus.async_fire.assert_called_with(EVENT_CHANGED)

    async def it_refuses_without_data_points(self, hass, store):
        hass.services.has_service = MagicMock(return_value=False)
        runtime = _runtime(hass, store)
        event = _event(store)
        with pytest.raises(HomeAssistantError):
            await runtime.async_label(event["id"], "dishwasher")
        assert store.get(event["id"])["status"] == "new"

    async def it_refuses_unknown_or_already_handled_events(self, hass, store):
        runtime = _runtime(hass, store)
        with pytest.raises(ServiceValidationError):
            await runtime.async_label("missing", "dishwasher")
        event = _event(store)
        await runtime.async_ignore(event["id"])
        with pytest.raises(ServiceValidationError):
            await runtime.async_label(event["id"], "dishwasher")

    async def it_refuses_a_blank_label(self, hass, store):
        runtime = _runtime(hass, store)
        event = _event(store)
        with pytest.raises(ServiceValidationError):
            await runtime.async_label(event["id"], "   ")


class DescribeNotifications:
    async def it_offers_recent_labels_and_ignore(self, hass, store):
        runtime = _runtime(hass, store, notify_service="notify.mobile_app_phone")
        older = _event(store, minutes_ago=300)
        await runtime.async_label(older["id"], "laundry")
        hass.services.async_call.reset_mock()
        event = _event(store, minutes_ago=30)
        await runtime._async_notify(event)
        domain, service, data = hass.services.async_call.call_args.args[:3]
        assert (domain, service) == ("notify", "mobile_app_phone")
        assert data["message"].startswith("Water meter 40 L, ")
        assert data["data"]["actions"] == [
            {"action": encode_action(event["id"], "laundry"), "title": "laundry"},
            {"action": encode_action(event["id"]), "title": "Ignore"},
        ]

    async def it_does_nothing_without_a_notify_service(self, hass, store):
        runtime = _runtime(hass, store)
        await runtime._async_notify(_event(store))
        hass.services.async_call.assert_not_called()

    async def it_labels_or_ignores_from_an_action(self, hass, store):
        runtime = _runtime(hass, store)
        first = _event(store, minutes_ago=200)
        second = _event(store, minutes_ago=30)
        await runtime._handle_action(
            SimpleNamespace(data={"action": encode_action(first["id"], "shower")})
        )
        await runtime._handle_action(
            SimpleNamespace(data={"action": encode_action(second["id"])})
        )
        await runtime._handle_action(SimpleNamespace(data={"action": "OTHER|x"}))
        assert store.get(first["id"])["label"] == "shower"
        assert store.get(second["id"])["status"] == "ignored"

    async def it_logs_instead_of_raising_for_a_stale_action(self, hass, store):
        runtime = _runtime(hass, store)
        await runtime._handle_action(
            SimpleNamespace(data={"action": encode_action("gone")})
        )
