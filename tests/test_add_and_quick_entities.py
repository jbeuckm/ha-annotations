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
    add_fields,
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
    dt = SimpleNamespace(as_utc=lambda v: v, as_local=lambda v: v, utcnow=lambda: NOW)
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

    later = []
    monkeypatch.setattr(text, "async_create", create)
    monkeypatch.setattr(
        text,
        "async_call_later",
        lambda _hass, _delay, action: later.append(action) or (lambda: None),
    )
    entity = text.QuickNote(SimpleNamespace(entry_id="e1"))
    entity.hass = object()
    written = []
    entity.async_write_ha_state = lambda: written.append(entity._attr_native_value)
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
    # Cleared once saved, so the field is ready for the next note: shown
    # first, as the field was "" already and "" again is no change to it …
    assert written == ["Window cleaner came"]
    later.pop()()
    assert written == ["Window cleaner came", ""]
    assert entity._attr_native_value == ""
    # … and the same text sent again is saved again.
    asyncio.run(entity.async_set_value("Window cleaner came"))
    assert len(saved) == 2
    # Clearing it saves nothing.
    asyncio.run(entity.async_set_value(""))
    assert len(saved) == 2


CANDIDATES = [
    (
        "sensor.gas_meter",
        "Gas meter",
        {"device_class": "gas", "state_class": "total_increasing"},
    ),
    (
        "sensor.water_meter",
        "Water meter",
        {"device_class": "water", "state_class": "total_increasing"},
    ),
    ("sensor.house_power", "House power", {"device_class": "power"}),
]


def quick(value, now=NOW):
    return text.quick_fields(value, now, CANDIDATES)


def it_reads_a_trailing_time_range_in_a_quick_note():
    fields = quick("TEST- plumber fixed water heater yesterday 2-4pm")
    assert fields["label"] == "TEST- plumber fixed water heater"
    assert fields["start_ms"] == ms(datetime(2026, 12, 11, 14, 0, tzinfo=UTC))
    assert fields["end_ms"] == ms(datetime(2026, 12, 11, 16, 0, tzinfo=UTC))
    assert fields["entity_ids"] == []


def it_reads_a_leading_time_phrase_and_a_part_of_the_day():
    fields = quick("Yesterday afternoon: plumber fixed the water heater")
    assert fields["label"] == "plumber fixed the water heater"
    assert fields["start_ms"] == ms(datetime(2026, 12, 11, 12, 0, tzinfo=UTC))
    assert fields["end_ms"] == ms(datetime(2026, 12, 11, 17, 0, tzinfo=UTC))


def it_attaches_the_entity_a_note_names():
    fields = quick("Shower on gas")
    assert fields["label"] == "Shower" and fields["entity_ids"] == ["sensor.gas_meter"]
    fields = quick("Long shower on the water meter 20 minutes ago")
    assert fields["label"] == "Long shower"
    assert fields["entity_ids"] == ["sensor.water_meter"]
    assert fields["start_ms"] == ms(NOW - timedelta(minutes=20))
    # "on" that names no entity stays in the label.
    assert quick("Turned the lights on at noon party")["entity_ids"] == []
    assert quick("Left the porch light on")["label"] == "Left the porch light on"


def it_keeps_a_label_that_is_only_a_time():
    # Nothing would be left of the label: it stays as typed, now.
    fields = quick("this morning")
    assert fields["label"] == "this morning" and fields["start_ms"] == ms(NOW)


def it_never_puts_a_quick_note_in_the_future():
    just_after_midnight = datetime(2026, 12, 12, 0, 11, tzinfo=UTC)
    fields = quick("furnace filter changed this morning", just_after_midnight)
    assert fields["start_ms"] <= ms(just_after_midnight)
    assert (fields["end_ms"] or 0) <= ms(just_after_midnight)
    fields = quick("kettle at 3pm", datetime(2026, 12, 12, 9, 0, tzinfo=UTC))
    assert fields["start_ms"] == ms(datetime(2026, 12, 11, 15, 0, tzinfo=UTC))


def it_reads_tonight_as_today_in_a_quick_note():
    monday_evening = datetime(2026, 12, 14, 18, 7, tzinfo=UTC)
    fields = quick("Space heater in basement tonight", monday_evening)
    assert fields["label"] == "Space heater in basement"
    assert fields["start_ms"] == ms(datetime(2026, 12, 14, 17, 0, tzinfo=UTC))


@pytest.mark.parametrize(
    "note",
    [
        "Thermostat set to 76 for the evening",
        "Thermostat set to 76 in the evening",
        "Thermostat set to 76 for this evening",
        "Thermostat set to 76 for tonight",
    ],
)
def it_keeps_the_words_that_lead_into_a_part_of_the_day_out_of_the_label(note):
    evening = datetime(2026, 12, 14, 18, 8, tzinfo=UTC)
    fields = quick(note, evening)
    assert fields["label"] == "Thermostat set to 76"
    assert fields["start_ms"] == ms(datetime(2026, 12, 14, 17, 0, tzinfo=UTC))
    assert fields["end_ms"] == ms(evening)


def it_reads_the_words_that_lead_into_a_leading_part_of_the_day():
    fields = quick("In the morning: filter changed")
    assert fields["label"] == "filter changed"


def it_never_resolves_this_morning_to_the_future():
    just_after_midnight = datetime(2026, 12, 12, 0, 11, tzinfo=UTC)
    start, end = add_span({"when": "this morning"}, just_after_midnight)
    assert start <= ms(just_after_midnight)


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


def it_saves_now_to_the_minute():
    # Shown as 3:00 PM, saved as 3:00:00, not 3:00:34.
    later = NOW + timedelta(seconds=34, microseconds=5)
    assert add_span({}, later) == (ms(NOW), None)
    assert quick("Kettle on", later)["start_ms"] == ms(NOW)


def test_add_fields_one_off_defaults_off_and_passes_through() -> None:
    base = {"label": "Furnace filter changed", "tags": ["maintenance"]}
    assert add_fields(base, NOW)["one_off"] is False
    fields = add_fields({**base, "one_off": True}, NOW)
    assert fields["one_off"] is True
    assert fields["tags"] == ["maintenance"]
    assert fields["entity_ids"] == []
    assert (fields["start_ms"], fields["end_ms"]) == (ms(NOW), None)
