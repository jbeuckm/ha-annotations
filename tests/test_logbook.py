from datetime import UTC
from types import SimpleNamespace

from custom_components.annotations import logbook
from custom_components.annotations.logbook import message

H = 3_600_000


class DescribeLogbookMessage:
    def it_says_what_was_annotated(self):
        data = {
            "action": "create",
            "label": "shower",
            "entity_ids": ["sensor.water", "sensor.gas"],
            "start": 7 * H,
            "end": 7 * H + 15 * 60_000,
        }
        names = {"sensor.water": "Water meter", "sensor.gas": "Gas meter"}
        assert message(data, names, UTC) == (
            "created “shower” on Water meter and Gas meter, 07:00–07:15"
        )

    def it_describes_a_moment_and_a_deletion(self):
        data = {
            "action": "delete",
            "label": "window open",
            "entity_ids": ["sensor.office"],
            "start": 10 * H,
            "end": None,
        }
        assert message(data, {}, UTC) == "deleted “window open” on sensor.office, 10:00"

    def it_leaves_out_changes_without_an_annotation(self):
        assert message({"action": "library"}, {}, UTC) is None

    def it_uses_a_12_hour_clock_where_the_home_does(self):
        data = {
            "action": "create",
            "label": "charging",
            "entity_ids": ["sensor.ev"],
            "start": 20 * H,
            "end": 28 * H,
        }
        names = {"sensor.ev": "EV charger"}
        assert message(data, names, UTC, hour12=True) == (
            "created “charging” on EV charger, 8:00 PM–4:00 AM"
        )
        assert message(data, names, UTC).endswith(", 20:00–04:00")


def it_writes_the_activity_line_on_the_homes_clock(monkeypatch):
    monkeypatch.setattr(
        logbook, "dt_util", SimpleNamespace(get_default_time_zone=lambda: UTC)
    )
    found = {}
    hass = SimpleNamespace(
        states=SimpleNamespace(get=lambda _e: None),
        config=SimpleNamespace(country="US"),
    )
    logbook.async_describe_events(
        hass, lambda _domain, _event, fn: found.setdefault("fn", fn)
    )
    event = SimpleNamespace(
        data={"action": "create", "label": "x", "start": 20 * H, "end": 21 * H}
    )
    assert found["fn"](event)["message"] == "created “x”, 8:00–9:00 PM"
    hass.config.country = "DE"
    assert found["fn"](event)["message"] == "created “x”, 20:00–21:00"
