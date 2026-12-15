"""A text entity for a quick note from anywhere: set it (a dashboard's
entities card, a phone widget, the Companion app, an automation's
text.set_value) and an annotation is made, labeled with what was typed.

A time phrase at the start or end of the first line sets when ("plumber
fixed the water heater yesterday 2-4pm", "this morning: furnace filter
changed"), and "on <entity>" at its end attaches an entity ("shower on
gas"). Without them it is a general moment now. The field is cleared after
saving, so the same text can be sent again."""

from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Any

from homeassistant.components.text import TextEntity, TextMode
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.restore_state import RestoreEntity
from homeassistant.util import dt as dt_util

from .const import MAX_LABEL, MAX_NOTE
from .entities import _words, resolve_entity
from .manager import async_create
from .when import parse_when

# How long a saved quick note shows before the field is cleared.
CLEAR_AFTER_S = 1


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([QuickNote(entry)])


def note_fields(text: str) -> dict | None:
    """A typed note as an annotation's label and note: the first line (cut
    to the label's length) is the label; the rest, or the whole text when
    it was cut, is the note. None for nothing but spaces."""
    text = text.strip()
    if not text:
        return None
    first, _, rest = text.partition("\n")
    first = first.strip()
    label = first[:MAX_LABEL].rstrip()
    note = rest.strip()
    if len(first) > MAX_LABEL:
        # Cut: the whole of it is kept as the note.
        note = text
    return {"label": label, "note": note[:MAX_NOTE]}


_CLOCK = r"\d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?"
_DAY = r"(?:yesterday|today)"
_PART = r"(?:(?:this|last|yesterday|tonight)\s+)?(?:morning|afternoon|evening|night)|tonight"
_PHRASES = [
    # "yesterday 2-4pm", "from 2 to 4 pm", "today 9:30–10am"
    rf"(?:{_DAY}\s+)?(?:from\s+|between\s+)?(?P<a>{_CLOCK})\s*(?:-|–|to|until|and)\s*(?P<b>{_CLOCK})(?:\s+{_DAY})?",
    # "yesterday afternoon", "this morning", "last night", "tonight", with
    # the words that lead into it: "for the evening", "in the morning"
    rf"(?:{_DAY}\s+)?(?:(?:for|in|during)\s+(?:the\s+)?)?(?:{_PART})",
    # "yesterday at 3pm", "at 3", "around 5:20", "3pm"
    rf"(?:{_DAY}\s+)?(?:at|around|about)\s+{_CLOCK}(?:\s+{_DAY})?",
    rf"(?:{_DAY}\s+)?\d{{1,2}}(?::\d{{2}})?\s*(?:am|pm)(?:\s+{_DAY})?",
    # "20 minutes ago", "an hour ago", "just now", "yesterday", "today"
    r"(?:\d+|an?|one|two|three|four|five|ten|fifteen|twenty|thirty|forty|half an?)"
    r"\s+(?:minute|min|hour|hr)s?\s+ago",
    r"just now|right now|earlier today|earlier|yesterday|today",
]
_PHRASE = "|".join(f"(?:{p})" for p in _PHRASES)
_TRAILING = re.compile(rf"(?:^|[\s,;:–-]+)(?P<when>{_PHRASE})[\s.!,]*$", re.I)
_LEADING = re.compile(rf"^(?P<when>{_PHRASE})(?:[\s,;:–-]+|$)", re.I)
_ON = re.compile(r"\s+on\s+(?:the\s+|my\s+)?(?P<what>[\w .'-]{2,40}?)[\s.!]*$", re.I)


def _meridiem(clock: str) -> str | None:
    found = re.search(r"([ap])\.?m\.?", clock, re.I)
    return f"{found.group(1).lower()}m" if found else None


def _hm(clock: str) -> tuple[int, int]:
    hour, _, minute = re.sub(r"[^0-9:]", "", clock).partition(":")
    return int(hour), int(minute or 0)


def _at(day: datetime, hour: int, minute: int, meridiem: str | None) -> datetime:
    if meridiem == "pm" and hour < 12:
        hour += 12
    elif meridiem == "am" and hour == 12:
        hour = 0
    return day.replace(hour=hour % 24, minute=minute, second=0, microsecond=0)


def time_phrase(phrase: str, now: datetime) -> tuple[datetime, datetime | None]:
    """When a time phrase means, never in the future: (start, end) for a
    range or a part of the day, (moment, None) otherwise. `now` is local."""
    text = " ".join(phrase.lower().split())
    day = now - timedelta(days=1) if "yesterday" in text else now
    rng = re.search(rf"(?P<a>{_CLOCK})\s*(?:-|–|to|until|and)\s*(?P<b>{_CLOCK})", text)
    if rng:
        (h1, m1), (h2, m2) = _hm(rng.group("a")), _hm(rng.group("b"))
        mer_b = _meridiem(rng.group("b"))
        mer_a = _meridiem(rng.group("a")) or mer_b
        if (
            mer_a == mer_b == "pm"
            and _meridiem(rng.group("a")) is None
            and h1 != 12
            and h2 != 12
            and h1 > h2
        ):
            mer_a = "am"  # "11-1pm": the start is the morning's.
        start = _at(day, h1, m1, mer_a)
        end = _at(day, h2, m2, mer_b)
        if mer_b is None and end <= start:
            end += timedelta(hours=12)
        if end <= start:
            end += timedelta(days=1)
        if start > now and day is now:
            start, end = start - timedelta(days=1), end - timedelta(days=1)
        return start, min(end, now)
    if re.search(r"morning|afternoon|evening|night|tonight", text):
        start, end, _around = parse_when(text, now)
        return start, end
    if text in ("yesterday", "today"):
        return parse_when(text, now)[2], None
    around = parse_when(text, now)[2]
    if around > now:
        around -= timedelta(days=1)
    return around, None


def quick_fields(
    text: str, now: datetime, candidates: list[tuple[str, str, dict[str, Any]]]
) -> dict | None:
    """A typed quick note as annotation fields: label and note (as
    note_fields), start_ms and end_ms from a leading or trailing time phrase
    (now when there is none), and entity_ids from a trailing "on <entity>".
    `now` is local; `candidates` are (entity_id, name, attributes)."""
    fields = note_fields(text)
    if fields is None:
        return None
    first = text.strip().partition("\n")[0].strip()
    when: str | None = None
    entity_ids: list[str] = []

    def take_when(line: str) -> str:
        nonlocal when
        if when is not None:
            return line
        for pattern in (_TRAILING, _LEADING):
            found = pattern.search(line)
            rest = (
                (line[: found.start()] + line[found.end() :]).strip(" ,;:–-")
                if found
                else ""
            )
            if found and rest:
                when = found.group("when")
                return rest
        return line

    def take_entity(line: str) -> str:
        found = _ON.search(line)
        if not found or entity_ids:
            return line
        what = found.group("what")
        matches = resolve_entity(what, candidates, limit=1)
        if matches and _words(what) <= _entity_words(matches[0], candidates):
            entity_ids.append(matches[0])
            return line[: found.start()].strip()
        return line

    line = take_entity(take_when(take_entity(first)))
    start: datetime = now.replace(second=0, microsecond=0)
    end: datetime | None = None
    if when is not None:
        start, end = time_phrase(when, now)
    if line != first:
        label = line[:MAX_LABEL].rstrip()
        note = fields["note"] if len(first) <= MAX_LABEL else text.strip()
        fields = {"label": label, "note": note[:MAX_NOTE]}
    return {
        **fields,
        "entity_ids": entity_ids,
        "start_ms": int(start.timestamp() * 1000),
        "end_ms": None if end is None or end <= start else int(end.timestamp() * 1000),
    }


def _entity_words(entity_id: str, candidates: list) -> set[str]:
    for candidate_id, name, attributes in candidates:
        if candidate_id == entity_id:
            return (
                _words(name)
                | _words(entity_id)
                | _words(str(attributes.get("device_class") or ""))
            )
    return set()


class QuickNote(TextEntity, RestoreEntity):
    """Shows the last note; setting it saves a new general annotation."""

    _attr_has_entity_name = True
    _attr_translation_key = "quick_note"
    _attr_icon = "mdi:note-edit-outline"
    _attr_mode = TextMode.TEXT
    _attr_native_min = 0
    _attr_native_max = 255
    _attr_should_poll = False

    def __init__(self, entry: ConfigEntry) -> None:
        self._attr_unique_id = f"{entry.entry_id}_quick_note"
        self._attr_native_value = ""
        self._unclear: Any = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()

    async def async_set_value(self, value: str) -> None:
        now = dt_util.as_local(dt_util.utcnow())
        states = getattr(self.hass, "states", None)
        candidates = (
            [
                (
                    state.entity_id,
                    str(state.attributes.get("friendly_name") or ""),
                    dict(state.attributes),
                )
                for state in states.async_all()
            ]
            if states is not None
            else []
        )
        fields = quick_fields(value, now, candidates)
        if fields is not None:
            await async_create(
                self.hass,
                {**fields, "tags": ["quick note"]},
                measure=fields["end_ms"] is not None and bool(fields["entity_ids"]),
            )
        # Cleared once saved: the field is ready for the next note, and the
        # same text sent again is a change Home Assistant passes on. The
        # note is shown for a moment first: the dashboard's field follows the
        # state, which was "" already, and "" written over "" is no change,
        # so the field kept what was typed.
        self._cancel_clear()
        self._attr_native_value = value
        self.async_write_ha_state()
        if value:
            self._unclear = async_call_later(self.hass, CLEAR_AFTER_S, self._clear)

    @callback
    def _clear(self, _now: Any = None) -> None:
        self._unclear = None
        self._attr_native_value = ""
        self.async_write_ha_state()

    def _cancel_clear(self) -> None:
        if self._unclear is not None:
            self._unclear()
            self._unclear = None

    async def async_will_remove_from_hass(self) -> None:
        self._cancel_clear()
        await super().async_will_remove_from_hass()
