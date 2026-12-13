"""Guesses for unlabeled changes, from your own labels: which are offered,
why, and "No" remembered for that change."""

from __future__ import annotations

import asyncio
import zoneinfo
from datetime import datetime
from types import SimpleNamespace

import pytest

from custom_components.annotations import websocket_api
from custom_components.annotations.guesses import (
    MIN_CONFIDENCE,
    is_rejected,
    likelihood,
    offerable,
    plural,
    reason,
    reject_key,
)
from custom_components.annotations.library import suggest
from custom_components.annotations.store import AnnotationStore

CHICAGO = zoneinfo.ZoneInfo("America/Chicago")
MIN = 60_000
GAS = {
    "unit_of_measurement": "ft³",
    "device_class": "gas",
    "state_class": "total_increasing",
}


def ms(*args) -> int:
    return int(datetime(*args, tzinfo=CHICAGO).timestamp() * 1000)


def own(label, confidence, count=6):
    return {
        "label": label,
        "confidence": confidence,
        "examples": ["a"] * min(count, 3),
        "source": "yours",
        "count": count,
    }


def showers(n, *, one_off=False, amount=15.0):
    """`n` morning showers on the gas meter, 12 min and about `amount`."""
    return [
        {
            "id": f"s{i}",
            "label": "Shower",
            "entity_ids": ["sensor.gas"],
            "start": ms(2026, 12, 1 + i, 7, 10),
            "end": ms(2026, 12, 1 + i, 7, 22),
            "amount": amount + (i % 3) - 1,
            "one_off": one_off,
        }
        for i in range(n)
    ]


class DescribeOfferable:
    def it_offers_your_labels_learned_from_three_examples(self):
        found = offerable([own("Shower", 0.5), own("Dryer", 0.9, count=2)])
        assert [g["label"] for g in found] == ["Shower"]
        assert found[0]["likelihood"] == "maybe"

    def it_leaves_out_poor_matches(self):
        assert offerable([own("Shower", MIN_CONFIDENCE - 0.01)]) == []
        assert likelihood(0.6) == "likely" and likelihood(0.4) == "maybe"

    def it_offers_starter_guesses_only_when_they_are_turned_on(self):
        starter = {"label": "Furnace cycle", "confidence": 0.8, "source": "typical"}
        assert offerable([starter]) == []
        assert [g["label"] for g in offerable([starter], starters=True)] == [
            "Furnace cycle"
        ]

    def it_offers_two_at_most(self):
        found = offerable([own("A", 0.9), own("B", 0.8), own("C", 0.7)])
        assert [g["label"] for g in found] == ["A", "B"]

    def it_never_offers_again_what_you_said_no_to_for_that_change(self):
        at = ms(2026, 12, 9, 7, 10)
        rejected = [reject_key("sensor.gas", at, "shower")]
        guesses = [own("Shower", 0.7), own("Bath", 0.6)]
        # The same change, found again a minute off: still no.
        found = offerable(guesses, rejected, ["sensor.gas"], at + MIN)
        assert [g["label"] for g in found] == ["Bath"]
        # Another change, or another meter: offered.
        assert len(offerable(guesses, rejected, ["sensor.gas"], at + 60 * MIN)) == 2
        assert len(offerable(guesses, rejected, ["sensor.water"], at)) == 2

    def it_reads_a_no_whatever_the_case(self):
        rejected = [reject_key("sensor.gas", 0, "  SHOWER ")]
        assert is_rejected(rejected, ["sensor.gas"], 0, "shower")


class DescribeReason:
    def it_says_how_many_and_what_they_are_like(self):
        assert reason("Shower", 6, "15 ft³", "mornings") == (
            "like your 6 showers: ~15 ft³, mornings"
        )
        assert reason("Dryer at 3 am", 3, None, "nights") == (
            "like your 3 × Dryer at 3 am: nights"
        )
        assert plural("Glass", 2) == "2 glass"

    def it_counts_one(self):
        assert plural("Shower", 1) == "1 shower"


class DescribeMatching:
    """The matching behind a guess: the meter, the amount and duration,
    and the time of day, against your labelled annotations."""

    def change(self, amount, hour=7, minutes=12):
        start = ms(2026, 12, 12, hour, 5)
        return {"start": start, "end": start + minutes * MIN, "amount": amount}

    def offered(self, change, examples):
        return offerable(
            suggest(change, "sensor.gas", examples, GAS, CHICAGO, set(), 3)
        )

    def it_offers_shower_for_a_shower_sized_morning_change(self):
        found = self.offered(self.change(15), showers(6))
        assert [g["label"] for g in found] == ["Shower"]
        assert found[0]["likelihood"] == "likely"
        assert found[0]["reason"] == "like your 6 showers: ~15 ft³, mornings"

    def it_offers_nothing_for_a_change_far_bigger(self):
        assert self.offered(self.change(160, minutes=90), showers(6)) == []

    def it_needs_three_labelled_examples(self):
        assert self.offered(self.change(15), showers(2)) == []

    def it_never_learns_from_one_offs(self):
        assert self.offered(self.change(15), showers(6, one_off=True)) == []

    def it_is_less_sure_at_another_time_of_day(self):
        morning = self.offered(self.change(15), showers(6))[0]["confidence"]
        night = self.offered(self.change(15, hour=23), showers(6))
        assert not night or night[0]["confidence"] < morning

    def it_only_learns_from_that_meter(self):
        water = [{**e, "entity_ids": ["sensor.water"]} for e in showers(6)]
        assert self.offered(self.change(15), water) == []


class DescribeRejectedStore:
    @pytest.fixture
    def store(self, tmp_path):
        return AnnotationStore(str(tmp_path / "a.db"))

    def it_remembers_a_no_for_each_meter_of_the_change(self, store):
        store.reject_guess(["sensor.gas", "sensor.water"], 1000, "Shower")
        store.reject_guess(["sensor.gas"], 1000, "shower")  # once only
        assert store.rejected_guesses() == [
            "sensor.gas|1000|shower",
            "sensor.water|1000|shower",
        ]


class DescribeOption:
    def hass(self, options):
        entry = SimpleNamespace(options=options)
        return SimpleNamespace(
            config_entries=SimpleNamespace(async_entries=lambda _d: [entry]),
            data={},
        )

    def it_is_on_unless_turned_off(self):
        assert websocket_api.guesses_on(self.hass({})) is True
        assert websocket_api.guesses_on(self.hass({"guesses": False})) is False

    def it_offers_nothing_while_off(self, monkeypatch):
        called = []

        async def never(*args, **kwargs):
            called.append(args)
            return [own("Shower", 0.9)]

        monkeypatch.setattr(websocket_api, "async_suggest", never)
        msg = {"entity_id": "sensor.gas", "start_ms": 0, "end_ms": MIN}
        off = asyncio.run(websocket_api._suggest(self.hass({"guesses": False}), msg))
        assert off == [] and called == []
        on = asyncio.run(websocket_api._suggest(self.hass({}), msg))
        assert [g["label"] for g in on] == ["Shower"]

    def it_leaves_the_what_was_that_prompts_alone(self):
        # Prompts keep their own, stricter guesses: without_starters, not
        # offerable. Turning guesses off changes nothing there.
        from custom_components.annotations import runtime

        assert "offerable" not in vars(runtime)
