"""Detection on a synthetic week shaped like a real house (see
synthetic_week.py): what the timeline and prompts get to see."""

from __future__ import annotations

from custom_components.annotations.const import DEFAULT_MIN_POWER, GAP_MINUTES
from custom_components.annotations.detect import background, detect_changes
from custom_components.annotations.edges import merge_cycling
from custom_components.annotations.priors import starter_guesses

from .synthetic_week import (
    GAS,
    POWER,
    T0,
    WEEK,
    H,
    M,
    gas_burns,
    gas_points,
    power_points,
)


def _found(points, attributes):
    # As the timeline's annotations/changes call runs it.
    return detect_changes(
        points,
        attributes,
        since_ms=T0,
        now_ms=T0 + WEEK,
        settle_ms=0,
        min_steps=3,
        gap_minutes=GAP_MINUTES,
        min_share=0.25,
        step=None,
        small=True,
    )


def _minutes(c):
    return (c["end_ms"] - c["start_ms"]) / M


class DescribeGasWeek:
    def it_splits_heating_bursts_instead_of_merging_them_into_showers(self):
        found = _found(gas_points(), GAS)
        assert len(found) > 150
        # The longest real burn is 18 min; a 10 min gap merged bursts into
        # 25–70 min "changes".
        assert max(_minutes(c) for c in found) <= 20

    def it_marks_only_isolated_big_burns_about_once_or_twice_a_day(self):
        found = _found(gas_points(), GAS)
        marked = [c for c in found if not background(c, GAS, DEFAULT_MIN_POWER)]
        assert 7 <= len(marked) <= 14
        _, isolated = gas_burns()
        hits = [
            s for s in isolated if any(abs(c["start_ms"] - s) <= 5 * M for c in marked)
        ]
        assert len(hits) >= len(isolated) - 1

    def it_only_guesses_a_shower_after_a_quiet_spell(self):
        for c in _found(gas_points(), GAS):
            change = {
                "start": c["start_ms"],
                "end": c["end_ms"],
                "amount": c["amount"],
                "quiet_before_ms": c["quiet_before_ms"],
            }
            labels = [g["label"] for g in starter_guesses(change, GAS)]
            if c["quiet_before_ms"] < 20 * M:
                assert "shower (water heater)" not in labels


class DescribePowerWeek:
    def it_pairs_no_rise_with_a_fall_hours_later(self):
        found = _found(power_points(), POWER)
        assert max(_minutes(c) for c in found) <= 3 * 60

    def it_makes_a_cycling_element_one_block_not_dozens_of_kettles(self):
        found = _found(power_points(), POWER)
        kettles = [
            c for c in found if 1 <= _minutes(c) <= 4 and 2000 <= c["step"] <= 3500
        ]
        assert kettles == []
        blocks = [c for c in found if c.get("cycles", 0) >= 10]
        assert len(blocks) == 5
        assert all(50 <= _minutes(b) <= 65 for b in blocks)

    def it_marks_only_appliances_of_500_w_or_more(self):
        found = _found(power_points(), POWER)
        marked = [c for c in found if not background(c, POWER, DEFAULT_MIN_POWER)]
        assert all(c["step"] >= 500 for c in marked)
        assert any(c["step"] > 6000 for c in marked)  # the sauna
        # Kettles, the oven, lunch and the sauna: a few a day, not 128.
        assert len(marked) <= 30
        assert len(found) - len(marked) > 300  # fridge and cycler, summarised


def it_merges_runs_of_the_same_draw_close_together():
    runs = [
        {"start_ms": 0, "end_ms": 2 * M, "step": 2800, "amount": 93},
        {"start_ms": 4 * M, "end_ms": 6 * M, "step": 2700, "amount": 90},
        # A kettle during the block's pause is its own run.
        {"start_ms": 4 * M + 10_000, "end_ms": 5 * M, "step": 1800, "amount": 25},
        {"start_ms": 8 * M, "end_ms": 10 * M, "step": 2900, "amount": 96},
        # Too long a pause: a new block.
        {"start_ms": 30 * M, "end_ms": 32 * M, "step": 2800, "amount": 93},
    ]
    out = merge_cycling(runs)
    assert [(r["start_ms"], r["end_ms"], r.get("cycles")) for r in out] == [
        (0, 10 * M, 3),
        (4 * M + 10_000, 5 * M, None),
        (30 * M, 32 * M, None),
    ]
    assert out[0]["amount"] == 279


def it_folds_furnace_bursts_and_small_appliances_into_the_background():
    burst = {"kind": "usage", "start_ms": 0, "end_ms": 5 * M, "amount": 6}
    assert background({**burst, "quiet_before_ms": 3 * H}, GAS, 500)
    shower = {**burst, "amount": 18, "end_ms": 13 * M}
    assert not background({**shower, "quiet_before_ms": 45 * M}, GAS, 500)
    assert background({**shower, "quiet_before_ms": 9 * M}, GAS, 500)
    run = {"kind": "on_off", "start_ms": 0, "end_ms": 10 * M}
    assert background({**run, "step": 300}, POWER, 500)
    assert not background({**run, "step": 1800}, POWER, 500)
    assert background({**run, "step": 1800, "end_ms": 4 * H}, POWER, 500)
    assert background({**run, "step": 1800, "end_ms": M}, POWER, 500)


def it_fits_the_measured_furnace_and_shower_ranges():
    def best(amount, minutes, quiet=None):
        change = {
            "start": 0,
            "end": minutes * M,
            "amount": amount,
            "quiet_before_ms": quiet,
        }
        return [g["label"] for g in starter_guesses(change, GAS)]

    assert best(4, 4)[0] == "furnace cycle"
    assert best(10, 11)[0] == "furnace cycle"
    assert best(18, 12.5, quiet=53 * M)[0] == "shower (water heater)"
    assert "shower (water heater)" not in best(18, 12.5, quiet=9 * M)
