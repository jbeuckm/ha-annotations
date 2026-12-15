"""Tests for changes together across meters: grouping, the library of known
group changes, and suggestions."""

from __future__ import annotations

from datetime import UTC, datetime

from custom_components.annotations.detect import detect_changes
from custom_components.annotations.library import build_library, suggest
from custom_components.annotations.store import AnnotationStore
from custom_components.annotations.together import (
    describe_parts,
    for_entity,
    group_changes,
    suggest_group,
)

MIN = 60_000
GAS = {"device_class": "gas", "unit_of_measurement": "ft³"}
WATER = {"device_class": "water", "unit_of_measurement": "gal"}
POWER = {"device_class": "power", "unit_of_measurement": "W"}
STATES = {"sensor.gas": GAS, "sensor.water": WATER, "sensor.power": POWER}


def at(day: int, hour: int, minute: int = 0) -> float:
    return datetime(2026, 12, day, hour, minute, tzinfo=UTC).timestamp() * 1000


def change(start, minutes, amount, kind="rise"):
    return {
        "start_ms": start,
        "end_ms": start + minutes * MIN,
        "amount": amount,
        "kind": kind,
    }


def shower_at(start):
    return {
        "sensor.water": [change(start, 10, 18)],
        "sensor.gas": [change(start + 1 * MIN, 14, 12)],
    }


def dishwasher_at(start):
    """Fills at 0, 30 and 70 min; the pump and heater on from 3 to 88 min,
    about 1.2 kW on average."""
    return {
        "sensor.water": [
            change(start, 2, 1.5),
            change(start + 30 * MIN, 2, 1.5),
            change(start + 70 * MIN, 2, 1.5),
        ],
        "sensor.power": [
            # Energy above base in W·h.
            change(start + 3 * MIN, 85, 1200 * 85 / 60, "on_off"),
        ],
    }


def merge(*houses):
    out: dict[str, list] = {}
    for house in houses:
        for entity_id, changes in house.items():
            out.setdefault(entity_id, []).extend(changes)
    return out


class DescribeGrouping:
    def it_groups_water_and_gas_that_start_together(self):
        groups, singles = group_changes(shower_at(at(9, 7)))
        assert singles == []
        assert len(groups) == 1
        parts = groups[0]["parts"]
        assert [p["entity_id"] for p in parts] == ["sensor.water", "sensor.gas"]
        assert parts[1]["lag_ms"] == 1 * MIN

    def it_keeps_changes_far_apart_separate(self):
        house = {
            "sensor.water": [change(at(9, 7), 10, 18)],
            "sensor.gas": [change(at(9, 9), 14, 12)],
        }
        groups, singles = group_changes(house)
        assert groups == []
        assert len(singles) == 2

    def it_leaves_a_temperature_change_out_of_a_change_together(self):
        house = {
            "sensor.power": [change(at(10, 13, 2), 50, 4200, "on_off")],
            "sensor.temperature": [
                {
                    "start_ms": at(10, 13, 0),
                    "end_ms": at(10, 14, 0),
                    "kind": "rise",
                    "change": 2.4,
                }
            ],
        }
        groups, singles = group_changes(house)
        assert groups == []
        assert len(singles) == 2

    def it_adds_a_dishwashers_later_fills_to_its_water_part(self):
        groups, singles = group_changes(dishwasher_at(at(9, 20)))
        assert singles == []
        water = next(p for p in groups[0]["parts"] if p["entity_id"] == "sensor.water")
        assert water["pieces"] == 3
        assert water["amount"] == 4.5

    def it_tells_a_shower_during_a_dishwasher_run_apart(self):
        house = merge(dishwasher_at(at(9, 20)), shower_at(at(9, 20, 10)))
        groups, _ = group_changes(house)
        assert len(groups) == 2
        dishwasher, shower = groups
        assert {p["entity_id"] for p in dishwasher["parts"]} == {
            "sensor.water",
            "sensor.power",
        }
        assert {p["entity_id"] for p in shower["parts"]} == {
            "sensor.water",
            "sensor.gas",
        }
        assert (
            next(p for p in shower["parts"] if p["entity_id"] == "sensor.water")[
                "amount"
            ]
            == 18
        )


def readings(start, flows, step_s=30, value=1000.0):
    """Cumulative readings, one every `step_s` while something flows;
    flows are (minute, minutes, amount)."""
    points = [(start - 60 * MIN, value)]
    for minute, minutes, amount in flows:
        n = int(minutes * 60 / step_s)
        for i in range(n):
            value += amount / n
            points.append((start + minute * MIN + (i + 1) * step_s * 1000, value))
    return sorted(points)


def detected(points, attributes):
    return detect_changes(
        points,
        {**attributes, "state_class": "total_increasing"},
        since_ms=0,
        now_ms=points[-1][0] + 60 * MIN,
        settle_ms=10 * MIN,
        min_steps=3,
        gap_minutes=10,
        min_share=0.25,
    )


class DescribeGroupingMeterReadings:
    """The detector joins a meter's increases less than 10 min apart, so a
    shower starting during a dishwasher run is one water change with it."""

    def it_tells_a_shower_during_a_dishwasher_run_apart(self):
        start = at(9, 19, 30)
        water = readings(start, [(0, 2, 1.5), (10, 10, 18), (30, 2, 1.5), (70, 2, 1.5)])
        gas = readings(start, [(11, 14, 12)], step_s=60)
        found = {
            "sensor.water": detected(water, WATER),
            "sensor.gas": detected(gas, GAS),
            "sensor.power": dishwasher_at(start)["sensor.power"],
        }
        # The first fill and the shower are one water change, in two runs.
        assert round(found["sensor.water"][0]["amount"], 3) == 19.5
        assert len(found["sensor.water"][0]["runs"]) == 2
        groups, singles = group_changes(found)
        assert singles == []
        dishwasher, shower = groups
        water_of = {
            g["parts"][0]["start_ms"]: next(
                p for p in g["parts"] if p["entity_id"] == "sensor.water"
            )
            for g in groups
        }
        assert {p["entity_id"] for p in dishwasher["parts"]} == {
            "sensor.water",
            "sensor.power",
        }
        assert {p["entity_id"] for p in shower["parts"]} == {
            "sensor.water",
            "sensor.gas",
        }
        dish_water = water_of[dishwasher["parts"][0]["start_ms"]]
        assert round(dish_water["amount"], 3) == 4.5
        assert dish_water["pieces"] == 3
        assert round(water_of[shower["parts"][0]["start_ms"]]["amount"], 3) == 18

    def it_keeps_a_lone_change_with_pauses_whole(self):
        start = at(9, 7)
        water = readings(start, [(0, 3, 4), (7, 3, 4)])
        found = {"sensor.water": detected(water, WATER), "sensor.gas": []}
        assert len(found["sensor.water"][0]["runs"]) == 2
        groups, singles = group_changes(found)
        assert groups == []
        [(_, change)] = singles
        assert round(change["amount"], 3) == 8


def annotation(i, label, start, parts):
    return {
        "id": f"a{i}",
        "label": label,
        "start": start,
        "end": start + max(lag + m for _a, lag, m in parts.values()) * MIN,
        "amount": None,
        "entity_ids": list(parts),
        "parts": {
            # Each part over the annotation's span (0.4.1).
            e: {"amount": a, "start": start, "end": None}
            for e, (a, _lag, _m) in parts.items()
        },
    }


SHOWERS = [
    annotation(
        i,
        "shower",
        at(i + 1, 7),
        {"sensor.water": (16 + i, 0, 10), "sensor.gas": (11 + i % 2, 1, 14)},
    )
    for i in range(5)
]
BATHS = [
    annotation(
        10 + i,
        "bath",
        at(i + 1, 20),
        {"sensor.water": (45, 0, 15), "sensor.gas": (30, 1, 30)},
    )
    for i in range(3)
]


class DescribeLibrary:
    def it_learns_a_label_across_meters(self):
        library = build_library(SHOWERS + BATHS, STATES, UTC, set())
        shower = next(g for g in library["together"] if g["label"] == "shower")
        assert shower["count"] == 5
        assert shower["entity_ids"] == ["sensor.gas", "sensor.water"]
        # All over one span: no lag between them to tell.
        assert shower["typical"] == "gas 11–12 ft³ + water 16–20 gal"

    def it_learns_each_meter_from_its_own_amount(self):
        library = build_library(SHOWERS, STATES, UTC, set())
        known = {(k["entity_id"], k["label"]): k for k in library["known"]}
        assert known[("sensor.gas", "shower")]["amount"]["median"] == 11
        assert known[("sensor.water", "shower")]["amount"]["median"] == 18

    def it_offers_starter_combinations_for_the_meters_you_have(self):
        library = build_library(
            [], {"sensor.gas": GAS, "sensor.water": WATER}, UTC, set()
        )
        labels = [s["label"] for s in library["starters_together"]]
        assert labels == ["shower", "bath"]

    def it_reads_one_meter_of_a_group_annotation(self):
        seen = for_entity(SHOWERS[0], "sensor.gas")
        assert seen["amount"] == 11
        # Every meter over the annotation's span.
        assert seen["start"] == SHOWERS[0]["start"]


def group_of(house):
    groups, _ = group_changes(house)
    return groups[0]


def it_shows_power_by_its_draw_in_a_known_change_together():
    dishwashers = [
        annotation(
            20 + i,
            "dishwasher",
            at(i + 1, 19),
            {"sensor.water": (4.5, 0, 72), "sensor.power": (1700, 3, 85)},
        )
        for i in range(3)
    ]
    [known] = build_library(dishwashers, STATES, UTC, set())["together"]
    assert known["typical"] == "power 1.2 kW + water 4.5 gal"


def it_names_two_meters_of_the_same_kind_by_their_friendly_names():
    states = {
        "sensor.kitchen_power": {**POWER, "friendly_name": "Kitchen power"},
        "sensor.garage_power": {**POWER, "friendly_name": "Garage_power"},
        "sensor.water": WATER,
    }
    parts = [
        {"entity_id": e, "amount": 1650, "start_ms": 0, "end_ms": 30 * MIN}
        for e in ("sensor.kitchen_power", "sensor.garage_power")
    ] + [{"entity_id": "sensor.water", "amount": 4.5}]
    assert describe_parts(parts, states) == (
        "Kitchen power 3.3 kW + Garage power 3.3 kW + water 4.5 gal"
    )


class DescribeSuggesting:
    def it_recognises_your_shower_from_water_and_gas(self):
        out = suggest_group(
            group_of(shower_at(at(9, 7))), SHOWERS + BATHS, STATES, set()
        )
        assert out[0]["label"] == "shower"
        assert out[0]["source"] == "yours"
        assert out[0]["confidence"] >= 0.6
        assert out[0]["why"].startswith(
            "water 18 gal + gas 12 ft³, like your shower ×5"
        )

    def it_tells_a_bath_from_a_shower_by_size(self):
        house = {
            "sensor.water": [change(at(9, 20), 15, 44)],
            "sensor.gas": [change(at(9, 20, 1), 30, 29)],
        }
        out = suggest_group(group_of(house), SHOWERS + BATHS, STATES, set())
        assert out[0]["label"] == "bath"

    def it_is_less_sure_when_an_expected_meter_did_not_change(self):
        both = suggest_group(group_of(shower_at(at(9, 7))), SHOWERS, STATES, set())
        house = {
            "sensor.water": [change(at(9, 7), 10, 18)],
            "sensor.power": [change(at(9, 7, 1), 5, 100, "on_off")],
        }
        water_only = suggest_group(group_of(house), SHOWERS, STATES, set())
        shower = next(s for s in water_only if s["label"] == "shower")
        assert shower["confidence"] < both[0]["confidence"]
        assert shower["extra"] == 1

    def it_guesses_a_dishwasher_from_water_and_power_before_you_have_any(self):
        groups, _ = group_changes(dishwasher_at(at(9, 20)))
        out = suggest_group(groups[0], [], STATES, set())
        assert out[0]["label"] == "dishwasher"
        assert out[0]["source"] == "typical"

    def it_guesses_a_shower_from_water_and_gas_before_you_have_any(self):
        out = suggest_group(group_of(shower_at(at(9, 7))), [], STATES, set())
        assert out[0]["label"] == "shower"

    def it_counts_a_label_you_gave_each_meter_separately(self):
        single = {
            "sensor.water": [{"label": "shower", "confidence": 0.8, "source": "yours"}],
            "sensor.gas": [{"label": "shower", "confidence": 0.7, "source": "yours"}],
        }
        out = suggest_group(group_of(shower_at(at(9, 7))), [], STATES, set(), single)
        assert out[0]["label"] == "shower"
        assert out[0]["source"] == "yours"
        assert out[0]["confidence"] == 0.75

    def it_keeps_single_meter_suggestions_honest(self):
        # A group shower annotation must not teach gas "18 gal".
        out = suggest(
            {"start": at(9, 7, 1), "end": at(9, 7, 15), "amount": 12},
            "sensor.gas",
            SHOWERS,
            GAS,
            UTC,
            set(),
        )
        assert out[0]["label"] == "shower"
        assert out[0]["confidence"] >= 0.5


class DescribeStore:
    def it_keeps_each_meters_amount(self, tmp_path):
        store = AnnotationStore(str(tmp_path / "a.db"))
        created = store.create(
            {
                "label": "shower",
                "start_ms": at(9, 7),
                "end_ms": at(9, 7, 15),
                "entity_ids": ["sensor.water", "sensor.gas"],
                "parts": {
                    "sensor.water": {"amount": 18},
                    "sensor.gas": {"amount": 12, "start_ms": at(9, 7, 1)},
                },
            }
        )
        assert created["amount"] == 18
        assert created["parts"]["sensor.gas"] == {
            "amount": 12,
            "start": at(9, 7, 1),
            "end": None,
        }

    def it_keeps_meters_added_later_unmeasured_until_saved(self, tmp_path):
        store = AnnotationStore(str(tmp_path / "a.db"))
        created = store.create(
            {
                "label": "shower",
                "start_ms": at(9, 7),
                "end_ms": at(9, 7, 15),
                "entity_ids": ["sensor.water", "sensor.gas"],
                "amount": 18,
            }
        )
        assert created["parts"] == {
            "sensor.water": {"amount": 18, "start": None, "end": None}
        }
        saved = store.update(
            created["id"],
            {"parts": {"sensor.water": {"amount": 18}, "sensor.gas": {"amount": 12}}},
        )
        assert saved["amount"] == 18
        assert saved["parts"]["sensor.gas"]["amount"] == 12

    def it_asks_once_about_a_group(self, tmp_path):
        store = AnnotationStore(str(tmp_path / "a.db"))
        groups, _ = group_changes(shower_at(at(9, 7)))
        first = store.add_pending("sensor.water", groups, at(9, 8))
        assert len(first) == 1
        assert first[0]["entity_ids"] == ["sensor.water", "sensor.gas"]
        # The gas part alone is not asked about again.
        gas = shower_at(at(9, 7))["sensor.gas"]
        assert store.add_pending("sensor.gas", gas, at(9, 8)) == []
        assert (
            store.get_pending(first[0]["id"])["parts"][1]["entity_id"] == "sensor.gas"
        )


class DescribeEditing:
    def it_keeps_parts_when_only_the_label_changes(self, tmp_path):
        store = AnnotationStore(str(tmp_path / "a.db"))
        created = store.create(
            {
                "label": "shower",
                "start_ms": at(9, 7),
                "end_ms": at(9, 7, 15),
                "entity_ids": ["sensor.water", "sensor.gas"],
                "parts": {"sensor.water": {"amount": 18}, "sensor.gas": {"amount": 12}},
            }
        )
        updated = store.update(
            created["id"],
            {
                "label": "Shower",
                "start_ms": at(9, 7),
                "end_ms": at(9, 7, 15),
                "entity_ids": ["sensor.water", "sensor.gas"],
                "amount": 18,
            },
        )
        assert updated["parts"]["sensor.gas"]["amount"] == 12

    def it_drops_measurements_when_the_span_moves(self, tmp_path):
        store = AnnotationStore(str(tmp_path / "a.db"))
        created = store.create(
            {
                "label": "shower",
                "start_ms": at(9, 7),
                "end_ms": at(9, 7, 15),
                "entity_ids": ["sensor.water", "sensor.gas"],
                "parts": {"sensor.water": {"amount": 18}, "sensor.gas": {"amount": 12}},
            }
        )
        updated = store.update(created["id"], {"end_ms": at(9, 7, 30)})
        assert updated["parts"] == {}
        assert updated["amount"] is None


class DescribeMinimumPower:
    def it_drops_small_appliance_runs_on_power_sensors(self):
        from custom_components.annotations.detect import big_enough

        runs = [
            {"kind": "on_off", "step": 120, "start_ms": 0, "end_ms": 1},
            {"kind": "on_off", "step": 1800, "start_ms": 2, "end_ms": 3},
        ]
        assert [r["step"] for r in big_enough(runs, POWER, 300)] == [1800]
        kw = {"device_class": "power", "unit_of_measurement": "kW"}
        small = [{"kind": "on_off", "step": 0.12, "start_ms": 0, "end_ms": 1}]
        assert big_enough(small, kw, 300) == []
        assert big_enough(runs, GAS, 300) == runs
        assert big_enough(runs, POWER, 0) == runs
