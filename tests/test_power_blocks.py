"""High power blocks found from rise to fall, on readings shaped like the
solar gateway's household consumption sensor (docs/analysis): kW, about
one reading every 62 s with a few seconds' jitter, an "unavailable" now and
then, a 0.6–1 kW floor with a 300 W cycler and a fridge on top."""

from __future__ import annotations

import math
import random

from custom_components.annotations.detect import background, detect_changes
from custom_components.annotations.edges import on_off_runs

KW = {
    "unit_of_measurement": "kW",
    "device_class": "power",
    "state_class": "measurement",
}
M = 60_000
T0 = 1_796_800_000_000


def gateway(minutes: int, loads, seed: int = 5, gaps=()) -> list:
    """Readings every ~62 s. `loads(m)` is the kW drawn on top of the floor
    at minute m; `gaps` are minutes when the gateway reads "unavailable"."""
    rnd = random.Random(seed)
    points, t = [], 0.0
    while t < minutes * M:
        m = t / M
        if any(g <= m < g + 3 for g in gaps):
            points.append((T0 + t, None))
            t += 195_000
            continue
        kw = 0.75 + rnd.uniform(-0.05, 0.05)
        kw += 0.3 if m % 25 < 7 else 0.0  # the 300 W cycler
        kw += 0.12 if (m + 9) % 17 < 6 else 0.0  # the fridge
        kw += loads(m, rnd)
        points.append((T0 + t + rnd.randint(0, 999), round(kw, 3)))
        t += 62_000 + rnd.randint(-3000, 3000)
    return points


def sauna(m: float, rnd) -> float:
    """A 4 min pre-run, then a 6–7 kW block for 43 min that drifts up as it
    heats; its fall is read half-way down."""
    if 38 <= m < 42:
        return 6.1
    if 61 <= m < 104:
        return 5.8 + 0.6 * math.sin((m - 61) / 14) + rnd.uniform(-0.1, 0.1)
    if 104 <= m < 105:
        return 3.4
    return 0.0


def dinner(m: float, rnd) -> float:
    """3.8 kW for 4 min, one 1.2 kW burner off, 2.6 kW until 22 min in;
    then an element cycling 2.3 kW every couple of minutes."""
    if 16 <= m < 20:
        return 3.8
    if 20 <= m < 38:
        return 2.6 + rnd.uniform(-0.2, 0.2)
    if 40 <= m < 48 and int(m) % 2 == 0:
        return 2.3
    return 0.0


def found(points, minutes):
    return detect_changes(
        points,
        KW,
        since_ms=T0,
        now_ms=T0 + minutes * M,
        settle_ms=0,
        min_steps=3,
        gap_minutes=5,
        min_share=0.25,
        small=True,
    )


def marked(points, minutes):
    return [c for c in found(points, minutes) if not background(c, KW, 500)]


def near(ms: float, minute: float, slack: float = 1.5) -> bool:
    return abs(ms - (T0 + minute * M)) <= slack * M


def it_finds_the_sauna_as_one_change_from_rise_to_fall():
    points = gateway(150, sauna, gaps=(85,))
    big = [c for c in marked(points, 150) if c["step"] >= 3]
    assert len(big) == 2
    pre, main = big
    assert near(pre["start_ms"], 38) and near(pre["end_ms"], 42)
    assert near(main["start_ms"], 61) and near(main["end_ms"], 104.5)
    assert 5.3 <= main["step"] <= 6.8


def it_finds_a_block_whose_fall_does_not_match_its_rise():
    points = gateway(70, dinner)
    big = [c for c in marked(points, 70) if c["step"] >= 1.5]
    block = big[0]
    # One change from the rise to the fall, though it came down in two steps.
    assert near(block["start_ms"], 16) and near(block["end_ms"], 38)
    assert 2.3 <= block["step"] <= 3.3
    # The cycling element after it is one block of its own.
    assert len(big) == 2
    assert near(big[1]["start_ms"], 40) and big[1].get("cycles", 1) >= 3


def it_does_not_pair_a_rise_with_a_fall_long_after_it_went_off():
    def two(m: float, _rnd) -> float:
        # 1.4 kW for 2 min; much later, a 1.7 kW load for 4 min.
        return 1.4 if 10 <= m < 12 else 1.7 if 150 <= m < 154 else 0.0

    points = gateway(170, two)
    runs = [r for r in on_off_runs(points, KW) if r["step"] >= 1]
    assert all(r["end_ms"] - r["start_ms"] < 10 * M for r in runs)
    assert any(near(r["start_ms"], 10) for r in runs)
