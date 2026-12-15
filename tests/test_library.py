"""Tests for the library of known changes, starter guesses and measuring."""

from __future__ import annotations

import time
from datetime import UTC, datetime

import pytest

from custom_components.annotations.library import (
    build_library,
    forget_key,
    suggest,
    summarize,
    without_starters,
)
from custom_components.annotations.priors import family, starter_guesses
from custom_components.annotations.store import AnnotationStore
from custom_components.annotations.usage import measure

GAS = {
    "state_class": "total_increasing",
    "device_class": "gas",
    "unit_of_measurement": "ft³",
}
WATER_L = {"state_class": "total_increasing", "unit_of_measurement": "L"}
POWER = {"device_class": "power", "unit_of_measurement": "W"}
MIN = 60_000


def at(day: int, hour: int, minute: int = 0) -> float:
    return datetime(2026, 12, day, hour, minute, tzinfo=UTC).timestamp() * 1000


def example(i, label, start, minutes, amount, entity="sensor.gas"):
    return {
        "id": f"e{i}",
        "label": label,
        "start": start,
        "end": start + minutes * MIN,
        "amount": amount,
        "entity_ids": [entity],
    }


SHOWERS = [example(i, "shower", at(i + 1, 7, 5), 12, 12 + i % 3) for i in range(6)]
DRYER = [example(10 + i, "Dryer", at(i + 1, 18), 55, 9) for i in range(3)]


class DescribeFamily:
    def it_tells_gas_water_and_electricity_apart(self):
        assert family(GAS) == ("gas", 1.0)
        assert family({"unit_of_measurement": "m³", "device_class": "water"})[0] == (
            "water"
        )
        assert family({"unit_of_measurement": "m³"})[0] == "gas"
        assert family(WATER_L)[0] == "water"
        assert family(POWER) == ("electricity", 1.0)
        assert family({"unit_of_measurement": "kWh"}) == ("electricity", 1000.0)
        assert family({"unit_of_measurement": "°C"}) is None


class DescribeStarterGuesses:
    def it_guesses_a_shower_from_water_use(self):
        change = {"start": at(1, 7), "end": at(1, 7, 9), "amount": 60}  # litres
        guesses = starter_guesses(change, WATER_L)
        assert guesses[0]["label"] == "shower"
        assert guesses[0]["source"] == "typical"
        assert 0 < guesses[0]["confidence"] <= 0.6
        assert "gal" in guesses[0]["why"]

    def it_compares_power_on_average_draw(self):
        # 3 min at +1.8 kW is 90 Wh above baseline: a kettle.
        change = {"start": at(1, 8), "end": at(1, 8, 3), "amount": 90}
        assert starter_guesses(change, POWER)[0]["label"] == "kettle"
        # 50 min at +5 kW.
        change = {"start": at(1, 15), "end": at(1, 15, 50), "amount": 4167}
        assert starter_guesses(change, POWER)[0]["label"] == "electric dryer"

    def it_has_nothing_for_other_sensors_or_without_an_amount(self):
        change = {"start": at(1, 8), "end": at(1, 9), "amount": 3}
        assert starter_guesses(change, {"unit_of_measurement": "°C"}) == []
        assert starter_guesses({**change, "amount": None}, GAS) == []


class DescribeSuggest:
    def it_prefers_your_own_known_changes(self):
        change = {"start": at(9, 7, 10), "end": at(9, 7, 22), "amount": 13}
        out = suggest(change, "sensor.gas", SHOWERS + DRYER, GAS, UTC, set())
        assert out[0]["label"] == "shower"
        assert out[0]["source"] == "yours"
        assert out[0]["why"].startswith("like your shower ×6 (usually ")
        assert "mornings" in out[0]["why"]

    def it_does_not_let_one_own_example_outrank_a_starter_that_fits(self):
        # One 7:12 am shower of 12 ft³; a 12 ft³ change at 12:32 pm. One
        # example is not enough to lead the guesses on the own-label margin.
        shower = [example(1, "shower", at(10, 7, 12), 10, 12)]
        change = {"start": at(10, 12, 32), "end": at(10, 12, 42), "amount": 12}
        out = suggest(change, "sensor.gas", shower, GAS, UTC, set())
        assert out[0]["source"] == "typical"
        mine = next(s for s in out if s["label"] == "shower")
        assert (mine["source"], mine["count"]) == ("yours", 1)

    def it_puts_a_well_learned_own_label_first(self):
        # Six 7 am showers of about 12 ft³; another at 7 am.
        change = {"start": at(9, 7, 5), "end": at(9, 7, 18), "amount": 12}
        out = suggest(change, "sensor.gas", SHOWERS, GAS, UTC, set())
        assert (out[0]["label"], out[0]["source"]) == ("shower", "yours")
        assert out[0]["confidence"] >= 0.6

    def it_leaves_out_own_labels_that_are_nothing_alike(self):
        shower = [example(1, "shower", at(10, 7, 12), 10, 12)]
        serviced = [example(2, "furnace serviced", at(10, 13), 60, 0)]
        change = {"start": at(10, 12, 32), "end": at(10, 12, 42), "amount": 12}
        out = suggest(change, "sensor.gas", shower + serviced, GAS, UTC, set())
        labels = [s["label"] for s in out]
        assert "shower" in labels
        assert "furnace serviced" not in labels

    def it_falls_back_to_starters_with_no_examples(self):
        change = {"start": at(9, 7, 10), "end": at(9, 7, 25), "amount": 18}
        out = suggest(change, "sensor.gas", [], GAS, UTC, set())
        assert out and all(s["source"] == "typical" for s in out)
        assert "shower (water heater)" in [s["label"] for s in out]

    def it_never_suggests_a_forgotten_label(self):
        change = {"start": at(9, 7, 10), "end": at(9, 7, 22), "amount": 13}
        forgotten = {forget_key("sensor.gas", "Shower")}
        out = suggest(change, "sensor.gas", SHOWERS, GAS, UTC, forgotten)
        assert "shower" not in [s["label"] for s in out]


class DescribeBuildLibrary:
    def it_summarizes_each_label_on_each_entity(self):
        states = {"sensor.gas": GAS, "sensor.power": POWER}
        library = build_library(SHOWERS + DRYER, states, UTC, set())
        shower, dryer = library["known"]
        assert shower["label"] == "shower"
        assert shower["count"] == 6
        assert shower["amount"] == {"low": 12.25, "median": 13.0, "high": 13.75}
        assert shower["minutes"]["median"] == 12
        assert shower["when"] == "mornings"
        assert shower["typical"] == "12–14 ft³, 12 min, mornings"
        assert shower["examples"][0] == "e5"
        assert dryer["label"] == "Dryer"
        assert dryer["when"] == "evenings"
        families = {s["family"] for s in library["starters"]}
        assert families == {"gas", "electricity"}

    def it_marks_forgotten_ones(self):
        library = build_library(DRYER, {}, UTC, {forget_key("sensor.gas", "dryer")})
        assert library["known"][0]["forgotten"] is True


class DescribeMeasure:
    def it_measures_meter_usage(self):
        points = [(at(1, 7), 100.0), (at(1, 7, 4), 106.0), (at(1, 7, 10), 112.0)]
        assert measure(points, GAS, at(1, 7, 1), at(1, 7, 12)) == 12

    def it_counts_a_reading_at_the_very_start_of_a_span(self):
        # Quiet overnight, then the first new reading is where the change starts.
        points = [(at(1, 1), 100.0), (at(1, 7), 102.0), (at(1, 7, 2), 104.0)]
        assert measure(points, GAS, at(1, 7), at(1, 7, 2)) == 4

    def it_measures_the_energy_over_the_span_on_power(self):
        # 10 min at 300 W, an hour at 5.3 kW, 10 min at 300 W: 5.4 kWh.
        points = [(at(1, 14), 300.0), (at(1, 15), 5300.0), (at(1, 16), 300.0)]
        assert measure(points, POWER, at(1, 14, 50), at(1, 16, 10)) == 5400

    def it_measures_how_far_a_level_moved(self):
        temp = {"unit_of_measurement": "°C"}
        points = [(at(1, 8), 21.0), (at(1, 8, 10), 19.0), (at(1, 8, 20), 17.5)]
        assert measure(points, temp, at(1, 8), at(1, 8, 25)) == -3.5

    def it_is_none_for_a_moment_or_no_history(self):
        assert measure([], GAS, at(1, 7), at(1, 8)) is None
        assert measure([(at(1, 7), 1.0)], GAS, at(1, 7), None) is None


@pytest.fixture
def store(tmp_path):
    return AnnotationStore(str(tmp_path / "a.db"))


class DescribeStoreLibrary:
    def it_renames_and_merges_labels_per_entity(self, store):
        a = store.create(
            {"start_ms": 1, "end_ms": 2, "label": "Shower", "entity_ids": ["sensor.a"]}
        )
        b = store.create(
            {"start_ms": 3, "end_ms": 4, "label": "shower", "entity_ids": ["sensor.b"]}
        )
        store.set_forgotten("sensor.a", "shower", True)
        assert store.rename_label("SHOWER", "bath", "sensor.a") == [a["id"]]
        assert store.get(a["id"])["label"] == "bath"
        assert store.get(b["id"])["label"] == "shower"
        assert store.forgotten() == {"sensor.a|bath"}
        assert len(store.rename_label("shower", "bath")) == 1

    def it_forgets_and_remembers(self, store):
        store.set_forgotten("sensor.a", "Furnace  cycle", True)
        assert store.forgotten() == {"sensor.a|furnace cycle"}
        store.set_forgotten("sensor.a", "furnace cycle", False)
        assert store.forgotten() == set()

    def it_has_no_way_to_write_an_amount_behind_the_users_back(self, store):
        # Amounts are only written by create and update, which move `updated`.
        assert not hasattr(store, "set_amount")
        assert not hasattr(store, "missing_amounts")
        a = store.create(
            {"start_ms": 1, "end_ms": 2, "label": "x", "entity_ids": ["sensor.a"]}
        )
        time.sleep(0.002)
        b = store.update(a["id"], {"amount": 4.5})
        assert b["amount"] == 4.5
        assert b["updated"] > a["updated"]


def it_shows_power_changes_by_their_draw_and_energy():
    dryer = [example(i, "dryer", at(i + 1, 18), 50, 4200, "sensor.p") for i in range(2)]
    library = build_library(dryer, {"sensor.p": POWER}, UTC, set())
    assert library["known"][0]["typical"].startswith("5 kW · 4.2 kWh, 50 min")


def it_still_knows_a_shower_at_lunchtime():
    change = {"start": at(9, 12, 30), "end": at(9, 12, 42), "amount": 13}
    out = suggest(change, "sensor.gas", SHOWERS, GAS, UTC, set())
    shower = next(s for s in out if s["label"] == "shower")
    assert shower["confidence"] >= 0.5


def it_shows_one_amount_when_the_range_rounds_to_it():
    showers = [
        example(i, "shower", at(i + 1, 7), 14, 11.6 + i % 3 / 5) for i in range(6)
    ]
    library = build_library(showers, {"sensor.gas": GAS}, UTC, set())
    assert library["known"][0]["typical"] == "12 ft³, 14 min, mornings"


def it_writes_long_lengths_in_hours_or_days():
    def typical(minutes):
        found = [
            {"id": str(i), "start": at(i + 1, 7), "end": at(i + 1, 7) + minutes * MIN}
            for i in range(3)
        ]
        return summarize(found, UTC)["typical"]

    assert typical(14).startswith("14 min")
    assert typical(960).startswith("16 h")
    assert typical(90).startswith("1.5 h")
    assert typical(4320).startswith("3 days")
    assert typical(1440).startswith("1 day")


class DescribePromptModes:
    def it_only_suggests_appliances_below_the_minimum_by_default(self):
        fridge = [
            example(i, "fridge", at(i + 1, 3), 20, 40, "sensor.power") for i in range(3)
        ]
        dryer = [
            example(9, "dryer", at(1, 18), 60, 5000, "sensor.power"),
        ]
        library = build_library(
            fridge + dryer,
            {"sensor.power": POWER},
            UTC,
            set(),
            {"sensor.power|dryer": "suggest"},
            {"sensor.power": 300},
        )
        modes = {
            k["label"]: (k["prompt"], k["prompt_default"]) for k in library["known"]
        }
        assert modes == {"fridge": ("suggest", "suggest"), "dryer": ("suggest", "ask")}

    def it_has_a_starter_guess_for_a_fridge_cycle(self):
        change = {"start": at(9, 3), "end": at(9, 3, 20), "amount": 40}
        assert starter_guesses(change, POWER)[0]["label"] == "fridge cycle"


class DescribeSizeMatters:
    """The tester's cases: suggestions must weigh how big a change is."""

    def shown(self, change, examples, attrs, starters=False):
        return without_starters(
            suggest(change, "sensor.p", examples, attrs, UTC, set(), 3, starters),
            starters,
        )

    def it_never_offers_a_6_kw_sauna_for_a_small_draw(self):
        sauna = [
            example(i, "Sauna", at(i + 1, 19), 45, 6000 * 0.75, "sensor.p")
            for i in range(3)
        ]
        for watts in (300, 600, 900):
            change = {"start": at(9, 19), "end": at(9, 19, 45), "amount": watts * 0.75}
            assert self.shown(change, sauna, POWER) == []
        # ...and still offers it for a real one.
        big = {"start": at(9, 19), "end": at(9, 19, 45), "amount": 6500 * 0.75}
        assert [s["label"] for s in self.shown(big, sauna, POWER)] == ["Sauna"]

    def it_offers_nothing_for_a_change_of_nothing(self):
        flat = {"start": at(9, 7, 5), "end": at(9, 7, 17), "amount": 0}
        assert suggest(flat, "sensor.gas", SHOWERS, GAS, UTC, set()) == []
        assert self.shown(flat, SHOWERS, GAS, starters=True) == []

    def it_offers_no_label_learned_from_fewer_than_3_examples(self):
        one = [example(0, "Shower", at(1, 17, 21), 12, 18)]
        burst = {"start": at(9, 17, 21), "end": at(9, 17, 39), "amount": 24}
        assert (
            without_starters(suggest(burst, "sensor.gas", one, GAS, UTC, set()), False)
            == []
        )

    def it_does_not_match_a_sized_change_to_an_example_without_a_size(self):
        unsized = [example(i, "Shower", at(i + 1, 7, 5), 12, None) for i in range(3)]
        change = {"start": at(9, 7, 5), "end": at(9, 7, 17), "amount": 2}
        assert (
            without_starters(
                suggest(change, "sensor.gas", unsized, GAS, UTC, set()), False
            )
            == []
        )

    def it_offers_no_starter_dryer_for_a_half_kilowatt(self):
        change = {"start": at(9, 14), "end": at(9, 14, 50), "amount": 500 * 50 / 60}
        labels = [s["label"] for s in starter_guesses(change, POWER)]
        assert "electric dryer" not in labels


def it_groups_thousands_in_a_typical_amount():
    heat_tape = [example(i, "heat tape", at(i + 1, 7), 60, 3288) for i in range(3)]
    library = build_library(heat_tape, {"sensor.gas": GAS}, UTC, set())
    assert library["known"][0]["typical"].startswith("3,288 ft³")


def it_groups_thousands_in_an_amount_text():
    from custom_components.annotations.pricing import amount_text

    assert amount_text(3288, "ft³") == "3,288 ft³"
    assert amount_text(12.5, "gal") == "12.5 gal"
    assert amount_text(1_234_567, "W") == "1,235 kWh"
    assert amount_text(0.004, "gal") == "0 gal"
