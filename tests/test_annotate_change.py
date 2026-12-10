"""Tests for annotations.annotate_change (dashboard buttons, NFC tags)."""

from __future__ import annotations

import asyncio
from datetime import datetime, timedelta
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest
from homeassistant.exceptions import ServiceValidationError

from custom_components.annotations import manager

ZONE = ZoneInfo("America/Chicago")
NOW = datetime(2026, 12, 10, 14, 8, tzinfo=ZONE)


def ms(value: datetime) -> int:
    return int(value.timestamp() * 1000)


@pytest.fixture
def patched(monkeypatch):
    created = []

    async def propose(_hass, _entity_id, _start, _end, _around):
        return list(patched.spans)

    async def create(_hass, data):
        created.append(data)
        return data

    monkeypatch.setattr(manager, "dt_util", SimpleNamespace(now=lambda: NOW))
    monkeypatch.setattr(manager, "async_propose", propose)
    monkeypatch.setattr(manager, "async_create", create)
    patched.spans = []
    patched.created = created
    return patched


def tick(minutes_ago: int) -> dict:
    at = ms(NOW - timedelta(minutes=minutes_ago))
    return {"start_ms": at, "end_ms": at, "kind": "usage", "amount": 2}


def it_saves_nothing_when_the_only_change_was_before_the_window(patched):
    # The last change, a 2 ft³ furnace tick, was 75 minutes ago.
    patched.spans = [tick(75)]
    with pytest.raises(ServiceValidationError):
        asyncio.run(manager.async_annotate_change(None, "sensor.gas", "shower"))
    assert patched.created == []


def it_labels_the_change_just_now(patched):
    shower = {
        "start_ms": ms(NOW - timedelta(minutes=14)),
        "end_ms": ms(NOW - timedelta(minutes=4)),
        "kind": "usage",
        "amount": 12,
    }
    patched.spans = [tick(75), shower]
    asyncio.run(manager.async_annotate_change(None, "sensor.gas", "shower"))
    assert patched.created[0]["start_ms"] == shower["start_ms"]
    assert patched.created[0]["amount"] == 12
