"""Tests for stacked appliances: each one's own on and off on a power sensor."""

from __future__ import annotations

import random
from datetime import UTC

from custom_components.annotations.detect import describe, detect_changes
from custom_components.annotations.edges import (
    already_known,
    find_edges,
    on_off_runs,
    pair_edges,
)
from custom_components.annotations.usage import measure, propose_spans

M = 60_000
POWER = {"unit_of_measurement": "W", "device_class": "power"}


def noisy_house(seed: int = 1):
    """6 h every 10 s: a dryer 60–110 min with a kettle on top at 80–83, a
    20 s glitch at 200, and a 1.5 kW heater 250–262."""
    rng = random.Random(seed)
    points = []
    for s in range(6 * 60 * 6):
        t = s * 10_000
        v = 300 + rng.uniform(-50, 50)
        if 60 * M <= t < 110 * M:
            v += 5000
        if 80 * M <= t < 83 * M:
            v += 1800
        if 200 * M <= t < 200 * M + 20_000:
            v += 3000
        if 250 * M <= t < 262 * M:
            v += 1500
        points.append((t, v))
    return points


SPARSE = [
    (0, 300.0),
    (60 * M, 5300.0),
    (80 * M, 7100.0),
    (83 * M, 5300.0),
    (110 * M, 300.0),
]


def spans(runs):
    return [(r["start_ms"] // M, r["end_ms"] // M, round(r["step"], -2)) for r in runs]


class DescribeOnOffRuns:
    def it_separates_an_appliance_running_on_top_of_another(self):
        runs = on_off_runs(noisy_house(), POWER)
        assert spans(runs) == [(60, 110, 5000), (80, 83, 1800), (250, 262, 1500)]
        kettle = runs[1]
        assert kettle["base"] > 5000  # It sat on top of the dryer.
        assert abs(kettle["amount"] - 90) < 5  # 1.8 kW for 3 min, its own.

    def it_works_on_sensors_that_report_only_on_change(self):
        assert spans(on_off_runs(SPARSE, POWER)) == [(60, 110, 5000), (80, 83, 1800)]

    def it_finds_a_fridge_on_a_day_with_a_dryer_and_a_kettle(self):
        # Base load jitters ±15 W, the dryer's motor ±60 W: the 120 W fridge
        # is found on either side of the dryer, and the dryer's own jitter
        # is not taken for small appliances.
        rng = random.Random(3)
        points = []
        for m in range(6 * 60):
            v = 290 + rng.uniform(-15, 15)
            if m % 60 >= 10 and m % 60 < 30 and not 120 <= m < 180:
                v += 120
            if 120 <= m < 170:
                v += 5000 + rng.uniform(-60, 60)
            if 140 <= m < 143:
                v += 1800
            points.append((m * M, v))
        found = spans(on_off_runs(points, POWER))
        assert (120, 170, 5000) in found
        assert (140, 143, 1800) in found
        fridge = [(a, b) for a, b, step in found if step == 100]
        assert fridge == [(10, 30), (70, 90), (190, 210), (250, 270), (310, 330)]
        assert len(found) == 7

    def it_ignores_glitches_shorter_than_a_minute(self):
        assert all(r["start_ms"] != 200 * M for r in on_off_runs(noisy_house(), POWER))

    def it_is_only_for_power_sensors(self):
        assert on_off_runs(SPARSE, {"unit_of_measurement": "°C"}) == []

    def it_leaves_an_appliance_that_is_still_on_unpaired(self):
        edges = find_edges(SPARSE[:4])
        runs, unpaired = pair_edges(edges)
        assert spans(runs) == [(80, 83, 1800)]
        assert [round(e["delta"], -2) for e in unpaired] == [5000]

    def it_does_not_let_a_missed_off_shift_later_runs(self):
        # A fridge cycles 20 min every hour; one off is hidden under a
        # dishwasher's noise. Later cycles still pair with their own ons.
        rng = random.Random(5)
        points = []
        for m in range(8 * 60):
            v = 290 + rng.uniform(-15, 15)
            if m % 60 < 20:
                v += 120 + rng.uniform(-8, 8)
            if 70 <= m < 150:
                v += 1200 + rng.uniform(-40, 40)
            points.append((m * M, v))
        found = spans(on_off_runs(points, POWER))
        fridge = [(a, b) for a, b, step in found if step == 100]
        assert (180, 200) in fridge
        assert (240, 260) in fridge
        assert all(b - a <= 25 for a, b in fridge)

    def it_pairs_by_size_not_order(self):
        # A on, B on, A off, B off: overlapping, not nested.
        points = [
            (0, 100.0),
            (10 * M, 1100.0),
            (20 * M, 3100.0),
            (30 * M, 2100.0),
            (40 * M, 100.0),
        ]
        assert spans(on_off_runs(points, POWER)) == [(10, 30, 1000), (20, 40, 2000)]


class DescribeUsingRuns:
    def it_snaps_to_the_appliance_that_started_nearest_the_time(self):
        window = (75 * M, 90 * M)
        kettle = propose_spans(SPARSE, POWER, window, around_ms=81 * M)[0]
        assert (kettle["kind"], kettle["start_ms"], kettle["end_ms"]) == (
            "on_off",
            80 * M,
            83 * M,
        )
        dryer = propose_spans(SPARSE, POWER, (55 * M, 70 * M), around_ms=60 * M)[0]
        assert (dryer["start_ms"], dryer["end_ms"]) == (60 * M, 110 * M)

    def it_measures_all_the_energy_over_a_span_drawn_around_an_appliance(self):
        # Everything the house drew over the span: the dryer, the kettle on
        # top and the 300 W floor, not just the dryer's step.
        energy = measure(SPARSE, POWER, 60 * M, 110 * M)
        assert energy > 5000 * 50 / 60 + 300 * 50 / 60

    def it_asks_about_each_appliance_separately(self):
        found = detect_changes(
            noisy_house(),
            POWER,
            since_ms=0,
            now_ms=6 * 60 * M,
            settle_ms=10 * M,
            min_steps=3,
            gap_minutes=10,
            min_share=0.25,
        )
        on_off = [c for c in found if c["kind"] == "on_off"]
        assert spans(on_off) == [(60, 110, 5000), (80, 83, 1800), (250, 262, 1500)]
        # The dryer's own steps are not asked about again as a rise and a drop.
        assert not [c for c in found if c["kind"] in ("rise", "drop")]

    def it_describes_a_run_by_its_draw(self):
        item = {"kind": "on_off", "start": 0, "end": 3 * M, "amount": 90}
        assert describe(item, "House power", "W", UTC) == (
            "Something drew 1.8 kW for 3 min on House power, 00:00–00:03"
        )

    def it_does_not_let_a_long_run_hide_one_on_top(self):
        dryer = (60 * M, 110 * M)
        kettle = {"kind": "on_off", "start_ms": 80 * M, "end_ms": 83 * M}
        assert not already_known(kettle, [dryer])
        assert already_known(kettle, [(80 * M + 30_000, 83 * M)])
        usage = {"kind": "usage", "start_ms": 80 * M, "end_ms": 83 * M}
        assert already_known(usage, [dryer])


class DescribeSnapAcrossAWideDrag:
    def it_prefers_the_change_dragged_over_to_one_reaching_in(self):
        from custom_components.annotations.usage import _rank

        H = 3_600_000
        rise = {"start_ms": 0, "end_ms": 3 * H, "kind": "rise", "change": 4}
        drop = {"start_ms": 4 * H, "end_ms": 5 * H, "kind": "drop", "change": -2}
        ranked = _rank([rise, drop], window=(2 * H, 6 * H), around=4 * H)
        assert ranked[0] is drop
