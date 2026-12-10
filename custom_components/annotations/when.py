"""Time phrases from speech ("just now", "this morning", "at 3", "around
5:20", "20 minutes ago", "yesterday evening") to a search window.

Pure: give it the local "now". Returns (start, end, around) as local
datetimes: where to look, and the moment the user most likely means.
"""

from __future__ import annotations

import re
from datetime import datetime, time, timedelta

_PARTS = {
    "morning": (5, 12),
    "afternoon": (12, 17),
    "evening": (17, 22),
    "night": (20, 28),  # into the small hours
    "tonight": (17, 28),
}
_NUMBERS = {
    "a": 1,
    "an": 1,
    "one": 1,
    "two": 2,
    "three": 3,
    "four": 4,
    "five": 5,
    "ten": 10,
    "fifteen": 15,
    "twenty": 20,
    "thirty": 30,
    "forty": 40,
    "forty-five": 45,
    "half": 0.5,
}
# A clock time the user says can be off by this much either way.
CLOCK_SLACK = timedelta(minutes=45)
RECENT = timedelta(hours=1)
# A bare "at 3" is not taken to mean these hours; say "3 am" for that.
SMALL_HOURS = range(1, 5)

Window = tuple[datetime, datetime, datetime]


def _clock(hour: int, minute: int, meridiem: str | None, now: datetime) -> datetime:
    if meridiem == "pm" and hour < 12:
        hour += 12
    elif meridiem == "am" and hour == 12:
        hour = 0
    at = now.replace(hour=hour % 24, minute=minute, second=0, microsecond=0)
    if meridiem is None and hour <= 12:
        # "at 3" means the most recent 3 o'clock, morning or afternoon, but
        # not one in the small hours: said at 1 pm it is yesterday's 3 pm.
        base = [at, at + timedelta(hours=12)] if hour < 12 else [at]
        candidates = [c - timedelta(days=days) for c in base for days in (0, 1)]
        past = [c for c in candidates if c <= now + CLOCK_SLACK]
        awake = [c for c in past if c.hour not in SMALL_HOURS]
        at = max(awake or past)
    elif at > now + CLOCK_SLACK:
        at -= timedelta(days=1)
    return at


def parse_when(phrase: str | None, now: datetime) -> Window:
    text = " ".join((phrase or "").lower().replace(".", "").split())
    day = now
    if "yesterday" in text:
        day = now - timedelta(days=1)
        text = text.replace("yesterday", "").strip()

    if not text or text in {"now", "just now", "right now", "recently", "earlier"}:
        if day is not now:
            start = datetime.combine(day.date(), time(0), now.tzinfo)
            return start, start + timedelta(days=1), start + timedelta(hours=12)
        return now - RECENT, now, now

    ago = re.search(r"(\d+(?:\.\d+)?|[a-z-]+)\s+(minute|min|hour|hr)s?\s+ago", text)
    if ago:
        raw = ago.group(1)
        amount = float(raw) if raw[0].isdigit() else _NUMBERS.get(raw)
        if amount is not None:
            unit = (
                timedelta(hours=1)
                if ago.group(2) in ("hour", "hr")
                else timedelta(minutes=1)
            )
            around = now - unit * amount
            slack = max(timedelta(minutes=15), unit * amount * 0.5)
            return around - slack, min(now, around + slack), around

    clock = re.search(
        r"(?:at|around|about|by)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?", text
    )
    if clock and (
        clock.group(2) or clock.group(3) or re.search(r"\b(at|around|about)\b", text)
    ):
        at = _clock(int(clock.group(1)), int(clock.group(2) or 0), clock.group(3), now)
        if day is not now:
            at = at.replace(year=day.year, month=day.month, day=day.day)
        return at - CLOCK_SLACK, at + CLOCK_SLACK, at

    for name, (first, last) in _PARTS.items():
        if name in text:
            base = datetime.combine(day.date(), time(0), now.tzinfo)
            if name == "night" and "last" in text:
                base -= timedelta(days=1)
            start = base + timedelta(hours=first)
            end = (
                min(base + timedelta(hours=last), now)
                if day is now
                else base + timedelta(hours=last)
            )
            if end <= start:
                end = base + timedelta(hours=last)
            return start, end, start + (end - start) / 2

    if "today" in text:
        start = datetime.combine(now.date(), time(0), now.tzinfo)
        return start, now, now
    return now - RECENT, now, now
