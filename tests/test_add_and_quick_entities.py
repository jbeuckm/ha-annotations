"""annotations.add's span, the quick-note text entity and the Mark now
button."""

from __future__ import annotations

import asyncio
import enum
import sys
from datetime import UTC, datetime, timedelta
from types import ModuleType, SimpleNamespace

import pytest

for name, cls in (
    ("homeassistant.components.text", "TextEntity"),
    ("homeassistant.components.button", "ButtonEntity"),
    ("homeassistant.helpers.restore_state", "RestoreEntity"),
):
    module = sys.modules.get(name)
    if not isinstance(module, ModuleType):
        module = ModuleType(name)
        sys.modules[name] = module
    if not hasattr(module, cls):

        async def _added(self):
            return None

        setattr(module, cls, type(cls, (), {"async_added_to_hass": _added}))


class TextMode(enum.StrEnum):
    TEXT = "text"


sys.modules["homeassistant.components.text"].TextMode = TextMode
platform = sys.modules.setdefault(
    "homeassistant.helpers.entity_platform", ModuleType("entity_platform")
)
platform.AddEntitiesCallback = object

from custom_components.annotations import (  # noqa: E402
    add_span,
    button,  # noqa: E402
    text,
)

NOW = datetime(2026, 12, 12, 15, 0, tzinfo=UTC)


def ms(value: datetime) -> int:
    return int(value.timestamp() * 1000)


@pytest.fixture(autouse=True)
def utc(monkeypatch):
    # `from homeassistant.util import dt` gets the package's attribute.
    dt = SimpleNamespace(as_utc=lambda v: v, utcnow=lambda: NOW)
    monkeypatch.setattr(sys.modules["homeassistant.util"], "dt", dt, raising=False)
    monkeypatch.setattr(text, "dt_util", dt)


def it_adds_a_moment_now_by_default():
    assert add_span({}, NOW) == (ms(NOW), None)


def it_takes_start_and_end_and_swaps_them_if_reversed():
    a, b = NOW - timedelta(hours=1), NOW
    assert add_span({"start": a, "end": b}, NOW) == (ms(a), ms(b))
    assert add_span({"start": b, "end": a}, NOW) == (ms(a), ms(b))


def it_reads_a_when_phrase():
    start, end = add_span({"when": "20 minutes ago"}, NOW)
    assert start == ms(NOW - timedelta(minutes=20))
    assert end is None


def it_makes_a_span_from_a_duration():
    d = timedelta(minutes=15)
    # Ending now.
    assert add_span({"duration": d}, NOW) == (ms(NOW - d), ms(NOW))
    # From a start.
    a = NOW - timedelta(hours=2)
    assert add_span({"start": a, "duration": d}, NOW) == (ms(a), ms(a + d))
    # Ending at an end.
    assert add_span({"end": a, "duration": d}, NOW) == (ms(a - d), ms(a))


def it_turns_a_typed_note_into_a_label_and_note():
    assert text.note_fields("  ") is None
    assert text.note_fields("Plumber came") == {"label": "Plumber came", "note": ""}
    assert text.note_fields("Plumber\nfixed the leak") == {
        "label": "Plumber",
        "note": "fixed the leak",
    }
    long = "x" * 80
    fields = text.note_fields(long)
    assert fields["label"] == "x" * 64
    assert fields["note"] == long


def it_saves_a_general_moment_when_the_quick_note_is_set(monkeypatch):
    saved = []

    async def create(hass, data, measure=False):
        saved.append(data)
        return data

    monkeypatch.setattr(text, "async_create", create)
    entity = text.QuickNote(SimpleNamespace(entry_id="e1"))
    entity.hass = object()
    entity.async_write_ha_state = lambda: None
    asyncio.run(entity.async_set_value("Window cleaner came"))
    assert saved == [
        {
            "label": "Window cleaner came",
            "note": "",
            "entity_ids": [],
            "start_ms": ms(NOW),
            "end_ms": None,
            "tags": ["quick note"],
        }
    ]
    assert entity._attr_native_value == "Window cleaner came"
    # Clearing it saves nothing.
    asyncio.run(entity.async_set_value(""))
    assert len(saved) == 1


def it_marks_now_on_the_chosen_entities():
    fields = button.mark_fields(
        {"mark_entities": ["sensor.gas_meter"], "mark_label": "Odd noise"}, 1000
    )
    assert fields == {
        "label": "Odd noise",
        "entity_ids": ["sensor.gas_meter"],
        "start_ms": 1000,
        "end_ms": None,
        "note": "",
        "tags": ["marked"],
    }
    # No options: a general "Something happened".
    assert button.mark_fields({}, 5)["label"] == "Something happened"
    assert button.mark_fields({}, 5)["entity_ids"] == []
