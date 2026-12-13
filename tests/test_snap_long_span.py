"""Snap on a long selection, and a long load among small ones.

A space heater (1.5 kW for 4.5 h) on a house with an 800 W floor and a
furnace blower that comes on for 8 min every 40 min: snapping a rough
selection of the afternoon must give the heater, not an 8-minute blip, and
the heater must be marked on the chart, not folded into the small changes.
"""

from __future__ import annotations

from datetime import UTC, datetime

from custom_components.annotations.detect import background, detect_changes
from custom_components.annotations.usage import propose_spans

M = 60_000
H = 60 * M
T0 = int(datetime(2026, 12, 11, 0, 0, tzinfo=UTC).timestamp() * 1000)
POWER = {"device_class": "power", "unit_of_measurement": "W"}
HEATER = (T0 + 13 * H, T0 + 17 * H + 30 * M)


def house(heater: bool = True) -> list[tuple[float, float]]:
    out = []
    for minute in range(24 * 60):
        t = T0 + minute * M
        watts = 800.0
        if minute % 40 < 8:
            watts += 450  # the furnace blower
        if heater and HEATER[0] <= t < HEATER[1]:
            watts += 1500
        out.append((float(t), watts))
    return out


def it_snaps_a_rough_selection_to_the_heater_that_covers_it():
    rough = (HEATER[0] + 10 * M, HEATER[1] - 15 * M)
    best = propose_spans(house(), POWER, rough, sum(rough) / 2, 5)[0]
    assert abs(best["start_ms"] - HEATER[0]) <= 2 * M
    assert abs(best["end_ms"] - HEATER[1]) <= 2 * M
    assert best["cover"] == 1.0


def it_says_when_no_one_change_covers_a_long_selection():
    # No heater: the selection is far longer than any blower run.
    span = (T0 + 13 * H, T0 + 18 * H)
    found = propose_spans(house(heater=False), POWER, span, sum(span) / 2, 5)
    assert found[0]["cover"] < 0.5
    biggest = [c for c in found if c.get("biggest_inside")]
    assert len(biggest) == 1 and biggest[0]["inside"]


def it_marks_a_long_heater_among_small_changes():
    changes = detect_changes(
        house(),
        POWER,
        since_ms=T0,
        now_ms=T0 + 24 * H,
        settle_ms=0,
        min_steps=3,
        gap_minutes=5,
        min_share=0.25,
        step=None,
        small=True,
    )
    heater = [
        c
        for c in changes
        if c.get("kind") == "on_off" and c["end_ms"] - c["start_ms"] > 4 * H
    ]
    assert len(heater) == 1
    assert abs(heater[0]["start_ms"] - HEATER[0]) <= 2 * M
    assert background(heater[0], POWER, 500) is False
    # The blower runs stay small ones.
    blower = [c for c in changes if c["end_ms"] - c["start_ms"] < 10 * M]
    assert blower and all(background(c, POWER, 500) for c in blower)
