"""Tests for resolving spoken entity names and suggesting labels."""

from __future__ import annotations

from datetime import UTC, datetime

from custom_components.annotations.entities import resolve_entity
from custom_components.annotations.suggest import rank_labels

STATES = [
    (
        "sensor.gas_meter_total",
        "gas_meter Total",
        {
            "state_class": "total_increasing",
            "device_class": "gas",
            "unit_of_measurement": "ft³",
        },
    ),
    ("sensor.gas_price", "Gas price", {"unit_of_measurement": "$"}),
    (
        "sensor.dryer_power",
        "Dryer power",
        {"device_class": "power", "unit_of_measurement": "W"},
    ),
    (
        "sensor.living_room_temperature",
        "Living room temperature",
        {"device_class": "temperature", "unit_of_measurement": "°C"},
    ),
    ("light.living_room", "Living room", {}),
]


class DescribeResolveEntity:
    def it_matches_spoken_names(self):
        assert resolve_entity("the gas", STATES)[0] == "sensor.gas_meter_total"
        assert resolve_entity("dryer", STATES)[0] == "sensor.dryer_power"
        assert resolve_entity("living room temperature", STATES)[0] == (
            "sensor.living_room_temperature"
        )

    def it_prefers_meters_for_usage_words(self):
        assert resolve_entity("gas usage", STATES)[0] == "sensor.gas_meter_total"

    def it_accepts_an_entity_id_and_skips_non_sensors(self):
        assert resolve_entity("sensor.gas_price", STATES) == ["sensor.gas_price"]
        assert "light.living_room" not in resolve_entity("living room", STATES)
        assert resolve_entity("toaster", STATES) == []


MIN = 60_000


def _ex(i, label, hour, minutes, amount):
    start = datetime(2026, 1, 10 + i, hour, 0, tzinfo=UTC).timestamp() * 1000
    return {
        "id": f"{label}{i}",
        "label": label,
        "start": start,
        "end": start + minutes * MIN,
        "amount": amount,
    }


class DescribeRankLabels:
    def it_ranks_the_most_similar_label_first(self):
        examples = [
            *(_ex(i, "shower", 7, 12, 12) for i in range(3)),
            *(_ex(i, "furnace", h, 40, 30) for i, h in enumerate((1, 13, 19))),
        ]
        change = _ex(9, "?", 7, 11, 13)
        ranked = rank_labels(change, examples, UTC)
        assert [r["label"] for r in ranked] == ["shower", "furnace"]
        assert ranked[0]["confidence"] > ranked[1]["confidence"]
        assert ranked[0]["examples"][0].startswith("shower")

    def it_trusts_one_example_less_than_three(self):
        one = rank_labels(_ex(9, "?", 7, 12, 12), [_ex(0, "shower", 7, 12, 12)], UTC)
        three = rank_labels(
            _ex(9, "?", 7, 12, 12), [_ex(i, "shower", 7, 12, 12) for i in range(3)], UTC
        )
        assert one[0]["confidence"] < three[0]["confidence"]

    def it_handles_no_examples_and_missing_amounts(self):
        assert rank_labels(_ex(0, "?", 7, 12, 12), [], UTC) == []
        drawn = {**_ex(0, "window", 7, 30, None)}
        assert rank_labels(_ex(1, "?", 7, 30, 3), [drawn], UTC)[0]["label"] == "window"


class DescribePhoneServices:
    def it_lists_phones_and_what_is_already_chosen(self):
        from custom_components.annotations.config_flow import phone_services

        services = [
            "notify",
            "persistent_notification",
            "send_message",
            "mobile_app_pixel",
        ]
        assert phone_services(services, ["notify"]) == ["mobile_app_pixel", "notify"]
