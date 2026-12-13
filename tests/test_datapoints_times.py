"""Data Points timestamps, in every shape Data Points has stored them, read
as the same instant Data Points itself shows.

The owner's April/May notes "around 10:30" show at 3:30 AM. That is how
Data Points stored them: before its fix of 2026-12-09 (cfc4734, "read
record times without a timezone in Home Assistant's time zone") its
`hass_datapoints.record` took a time with no offset, as Home Assistant's
datetime selector and most automations send it, as UTC. "2026-05-12
10:30:00" became "2026-05-12T10:30:00+00:00", which is 3:30 AM in a zone 7
hours behind UTC. Annotations reads that stored value correctly; the
offset is already lost in Data Points' store, so nothing in Annotations'
parsing or display can tell such a note from one really made at 10:30 UTC.
"""

from __future__ import annotations

from datetime import UTC, datetime
from zoneinfo import ZoneInfo

import pytest

from custom_components.annotations import datapoints as dp

HOME = ZoneInfo("America/Los_Angeles")


def stored_before_fix(date: str) -> str:
    """Data Points' store.record from April–December 2026 (6588b62): an
    offset is kept, a time without one is taken as UTC."""
    dt = datetime.fromisoformat(date)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.isoformat()


def stored_now(date: str) -> str:
    """Data Points today: the record service gives a time without an offset
    the home zone (localize_naive), and the store keeps UTC."""
    dt = datetime.fromisoformat(date)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=HOME)
    return dt.astimezone(UTC).isoformat()


def local(ms: int) -> str:
    return datetime.fromtimestamp(ms / 1000, HOME).strftime("%Y-%m-%d %H:%M")


@pytest.mark.parametrize(
    "stored",
    [
        # The card and the history panel send toISOString(): UTC with Z.
        "2026-05-12T17:30:00.000Z",
        # An automation with an offset, kept as given before the fix …
        "2026-05-12T10:30:00-07:00",
        # … and stored in UTC since.
        "2026-05-12T17:30:00+00:00",
        # A note recorded now, through the action UI's naive time.
        stored_now("2026-05-12 10:30:00"),
        # Microseconds, as datetime.now(UTC).isoformat() writes them.
        "2026-05-12T17:30:00.123456+00:00",
    ],
)
def it_reads_every_stored_shape_as_the_instant_data_points_shows(stored):
    assert local(dp.to_ms(stored)) == "2026-05-12 10:30"
    note = {"id": "n1", "message": "Window cleaner", "timestamp": stored}
    assert local(dp.to_annotation(note)["start_ms"]) == "2026-05-12 10:30"


def it_shows_a_naive_time_recorded_before_the_fix_where_data_points_put_it():
    # Typed as 10:30 in the action UI in May: Data Points stored 10:30 UTC.
    stored = stored_before_fix("2026-05-12 10:30:00")
    assert stored == "2026-05-12T10:30:00+00:00"
    # Data Points' own chart shows it at 3:30 AM too; Annotations agrees.
    assert local(dp.to_ms(stored)) == "2026-05-12 03:30"
    # The same note recorded today lands at 10:30.
    assert local(dp.to_ms(stored_now("2026-05-12 10:30:00"))) == "2026-05-12 10:30"


def it_reads_a_stored_time_without_an_offset_as_data_points_does():
    # Data Points' store never writes one now, but its reader
    # (_parse_event_time) takes one as UTC; so does Annotations.
    assert dp.to_ms("2026-05-12T17:30:00") == dp.to_ms("2026-05-12T17:30:00+00:00")


def it_sends_times_with_an_offset_so_data_points_never_guesses():
    fields = dp.to_datapoints(
        {
            "id": "a1",
            "start": dp.to_ms("2026-05-12T17:30:00+00:00"),
            "end": None,
            "label": "Window cleaner",
            "note": "",
            "tags": [],
            "entity_ids": [],
            "color": None,
        }
    )
    date = dp.record_data(fields)["date"]
    assert date.endswith("+00:00")
    assert local(dp.to_ms(stored_now(date))) == "2026-05-12 10:30"
