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
        # Whole words: the "night" in "tonight" is not last night.
        if re.search(rf"\b{name}\b", text):
            base = datetime.combine(day.date(), time(0), now.tzinfo)
            if name == "night" and "last" in text:
                base -= timedelta(days=1)
            if day is now and base + timedelta(hours=first) > now:
                # "This morning" said at 00:11 is the morning just gone, not
                # one still to come: a past phrase never means the future.
                base -= timedelta(days=1)
                day = base
            start = base + timedelta(hours=first)
            end = min(base + timedelta(hours=last), now)
            if end <= start:
                end = base + timedelta(hours=last)
            return start, end, start + (end - start) / 2

    if "today" in text:
        start = datetime.combine(now.date(), time(0), now.tzinfo)
        return start, now, now
    return now - RECENT, now, now


_WEEKDAYS = {
    name: i
    for i, names in enumerate(
        (
            ("monday", "mon"),
            ("tuesday", "tue", "tues"),
            ("wednesday", "wed"),
            ("thursday", "thu", "thur", "thurs"),
            ("friday", "fri"),
            ("saturday", "sat"),
            ("sunday", "sun"),
        )
    )
    for name in names
}
_RANGE = re.compile(
    r"^(?:from\s+|between\s+)?(?P<a>.+?)\s+(?:to|until|till|through|thru|and|-)\s+(?P<b>.+)$"
)
_DATE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")

Period = tuple[datetime, datetime | None]


def _midnight(day: datetime) -> datetime:
    return day.replace(hour=0, minute=0, second=0, microsecond=0)


def _day(text: str, now: datetime, forward: bool = False) -> datetime | None:
    """The start of the day a word names: "today", "yesterday", "tomorrow",
    "friday" (the most recent one, today included; with `forward` the next
    one), "last friday", "next friday", or 2026-12-04."""
    text = text.strip().removeprefix("on ").strip()
    today = _midnight(now)
    if text in ("today", "now"):
        return today
    if text == "yesterday":
        return today - timedelta(days=1)
    if text == "tomorrow":
        return today + timedelta(days=1)
    if match := _DATE.match(text):
        year, month, day = (int(g) for g in match.groups())
        try:
            return today.replace(year=year, month=month, day=day)
        except ValueError:
            return None
    words = text.split()
    if not words or words[-1] not in _WEEKDAYS:
        return None
    weekday = _WEEKDAYS[words[-1]]
    if words[0] == "next" or (forward and words[0] != "last"):
        ahead = (weekday - now.weekday()) % 7 or (7 if words[0] == "next" else 0)
        return today + timedelta(days=ahead)
    back = (now.weekday() - weekday) % 7
    if words[0] == "last" and back == 0:
        back = 7
    return today - timedelta(days=back)


def parse_period(phrase: str | None, now: datetime) -> Period:
    """A period or a moment from speech, for a general note ("we were away
    from Friday to Sunday", "guests until Tuesday", "this weekend", "last
    week", "the furnace filter was changed this morning"): (start, end), or
    (moment, None). Whole days run from midnight to midnight. Phrases
    parse_when knows that name a time of day give that moment."""
    text = " ".join((phrase or "").lower().replace(",", " ").split())
    day = timedelta(days=1)
    today = _midnight(now)

    if text.startswith(("until ", "till ", "through ")):
        end = _day(text.split(" ", 1)[1], now, forward=True)
        if end is not None:
            return today, end + day
    if text.startswith("since "):
        start = _day(text.split(" ", 1)[1], now)
        if start is not None:
            return start, now
    if match := _RANGE.match(text):
        start = _day(match.group("a"), now)
        end = _day(match.group("b"), now, forward=start is not None and start >= today)
        if start is not None and end is not None:
            while end < start:
                end += timedelta(days=7)
            return start, end + day
    if "weekend" in text:
        recent = today - timedelta(days=(now.weekday() - 5) % 7)  # latest Saturday
        upcoming = today + timedelta(days=(5 - now.weekday()) % 7)
        on_weekend = now.weekday() >= 5
        if "last" in text:
            saturday = recent - 7 * day if on_weekend else recent
        elif "next" in text:
            saturday = recent + 7 * day if on_weekend else upcoming
        elif "this" in text:
            saturday = recent if on_weekend else upcoming
        else:
            saturday = recent
        return saturday, saturday + 2 * day
    if text in ("this week", "last week", "next week"):
        monday = today - timedelta(days=now.weekday())
        monday += {"this": 0, "last": -7, "next": 7}[text.split()[0]] * day
        return monday, monday + 7 * day
    if match := re.match(r"^(?:for )?(?:the )?(?:last|past) (\d+) days?$", text):
        return today - (int(match.group(1)) - 1) * day, now
    if (start := _day(text, now)) is not None:
        return start, start + day
    return parse_when(phrase, now)[2], None
