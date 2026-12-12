"""Tests for "what was that?" prompts: detection, throttling and answers."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from homeassistant.exceptions import ServiceValidationError

from custom_components.annotations import runtime as runtime_module
from custom_components.annotations.const import DOMAIN, KEY_STORE
from custom_components.annotations.detect import encode_action
from custom_components.annotations.runtime import Prompter
from custom_components.annotations.store import AnnotationStore

NOW = datetime(2026, 1, 15, 16, 0, tzinfo=UTC)
MIN = 60_000
GAS = SimpleNamespace(
    attributes={
        "state_class": "total_increasing",
        "device_class": "gas",
        "unit_of_measurement": "ft³",
        "friendly_name": "gas_meter Total",
    }
)


def _ms(dt):
    return int(dt.timestamp() * 1000)


@pytest.fixture(autouse=True)
def clock(monkeypatch):
    monkeypatch.setattr(
        runtime_module,
        "dt_util",
        SimpleNamespace(
            utcnow=lambda: NOW,
            as_local=lambda d: d,
            get_default_time_zone=lambda: UTC,
        ),
    )


@pytest.fixture
def store(tmp_path):
    return AnnotationStore(str(tmp_path / "a.db"))


@pytest.fixture
def hass(store):
    async def run(fn, *args):
        return fn(*args)

    hass = MagicMock()
    hass.async_add_executor_job = AsyncMock(side_effect=run)
    hass.services.async_call = AsyncMock()
    hass.services.has_service = MagicMock(return_value=False)
    hass.states.get = MagicMock(return_value=GAS)
    hass.data = {DOMAIN: {KEY_STORE: store}}
    return hass


def _shower_points():
    """Quiet, then 6 × 2 ft³ ticks starting 40 minutes ago."""
    start = NOW - timedelta(minutes=40)
    pts = [(_ms(NOW - timedelta(hours=5)), 1000.0)]
    for i in range(7):
        pts.append((_ms(start + timedelta(minutes=2 * i)), 1000.0 + 2 * (i + 1)))
    return pts


# Both off by default; most tests here are about prompts and guesses.
ON = {"detect": True, "suggest_starters": True}


def _prompter(hass, store, **options):
    prompter = Prompter(
        hass,
        store,
        {
            "quiet_start": "00:00",
            "quiet_end": "00:00",
            **ON,
            **options,
        },
    )
    prompter._async_points = AsyncMock(return_value=_shower_points())
    return prompter


def _annotate(store, label="shower", hours_ago=24, amount=14):
    start = _ms(NOW - timedelta(hours=hours_ago))
    return store.create(
        {
            "label": label,
            "start_ms": start,
            "end_ms": start + 12 * MIN,
            "entity_ids": ["sensor.gas"],
            "amount": amount,
        }
    )


class DescribeScan:
    async def it_watches_only_annotated_entities(self, hass, store):
        prompter = _prompter(hass, store)
        assert await prompter.async_scan() == []
        prompter._async_points.assert_not_called()

    async def it_raises_a_prompt_but_saves_no_annotation(self, hass, store):
        _annotate(store)
        prompter = _prompter(hass, store)
        [item] = await prompter.async_scan()
        assert item["amount"] == 14
        assert len(store.list()) == 1  # only the user's own annotation
        assert store.open_pending()[0]["id"] == item["id"]

    async def it_notifies_with_the_best_guesses_first(self, hass, store):
        _annotate(store, "laundry", hours_ago=30, amount=60)
        # Learned from three showers: a guess of your own needs at least 3.
        for days in (1, 2, 3):
            _annotate(store, "shower", hours_ago=24 * days, amount=14)
        prompter = _prompter(hass, store, notify_targets=["notify.mobile_app_phone"])
        [item] = await prompter.async_scan()
        call = hass.services.async_call.call_args_list[0]
        assert call.args[:2] == ("notify", "mobile_app_phone")
        data = call.args[2]
        assert "Looks like shower?" in data["message"]
        titles = [a["title"] for a in data["data"]["actions"]]
        assert titles[0] == "shower"
        assert titles[-2:] == ["Something else…", "Dismiss"]
        assert data["data"]["actions"][0]["action"] == encode_action(
            item["id"], "label", "shower"
        )

    async def it_leaves_out_quick_labels_when_turned_off(self, hass, store):
        _annotate(store)
        prompter = _prompter(
            hass, store, notify_targets=["mobile_app_phone"], quick_labels=False
        )
        await prompter.async_scan()
        titles = [
            a["title"]
            for a in hass.services.async_call.call_args.args[2]["data"]["actions"]
        ]
        assert titles == ["Something else…", "Dismiss"]

    async def it_throttles_and_respects_quiet_hours(self, hass, store):
        _annotate(store)
        store.mark_prompted("sensor.gas", _ms(NOW - timedelta(minutes=10)))
        prompter = _prompter(hass, store, notify_targets=["mobile_app_phone"])
        assert len(await prompter.async_scan()) == 1
        hass.services.async_call.assert_not_called()

        quiet = _prompter(
            hass, store, notify_targets=["p"], quiet_start="15:00", quiet_end="17:00"
        )
        store.mark_prompted("sensor.gas", 0)
        store.close_pending(store.open_pending()[0]["id"], "dismissed")
        store.expire_pending(_ms(NOW) + 1)
        assert len(await quiet.async_scan()) == 1
        hass.services.async_call.assert_not_called()

    async def it_can_announce_out_loud(self, hass, store):
        _annotate(store)
        prompter = _prompter(hass, store, announce_entity="assist_satellite.kitchen")
        await prompter.async_scan()
        domain, service, data = hass.services.async_call.call_args.args
        assert (domain, service) == ("assist_satellite", "announce")
        assert data["message"].startswith("What was that?")

    async def it_does_nothing_when_turned_off_or_per_entity_off(self, hass, store):
        _annotate(store)
        assert await _prompter(hass, store, detect=False).async_scan() == []
        store.set_watched("sensor.gas", enabled=False)
        assert await _prompter(hass, store).async_scan() == []

    async def it_uses_a_per_entity_minimum(self, hass, store):
        _annotate(store)
        store.set_watched("sensor.gas", min_steps=20)
        assert await _prompter(hass, store).async_scan() == []


class DescribeAnswer:
    async def it_creates_the_annotation_from_the_answer(self, hass, store):
        _annotate(store)
        prompter = _prompter(hass, store)
        [item] = await prompter.async_scan()
        created = await prompter.async_answer(item["id"], "hot shower")
        assert created["label"] == "hot shower"
        assert (created["start"], created["end"]) == (item["start"], item["end"])
        assert created["amount"] == 14
        assert store.open_pending() == []
        with pytest.raises(ServiceValidationError):
            await prompter.async_answer(item["id"], "again")

    async def it_answers_from_notification_buttons_and_replies(self, hass, store):
        _annotate(store)
        prompter = _prompter(hass, store)
        [item] = await prompter.async_scan()
        await prompter._handle_action(
            SimpleNamespace(
                data={
                    "action": encode_action(item["id"], "reply"),
                    "reply_text": "bath",
                }
            )
        )
        assert store.list(label="bath")

    async def it_closes_a_prompt_answered_in_the_editor(self, hass, store):
        from custom_components.annotations.const import KEY_PROMPTER
        from custom_components.annotations.manager import async_create

        _annotate(store)
        prompter = _prompter(hass, store, notify_targets=["mobile_app_phone"])
        hass.services.has_service = MagicMock(return_value=True)
        hass.data[DOMAIN][KEY_PROMPTER] = prompter
        [item] = await prompter.async_scan()
        # A rough drag in the panel, snapped to about the same span.
        await async_create(
            hass,
            {
                "label": "shower",
                "start_ms": item["start"] - MIN,
                "end_ms": item["end"] + MIN,
                "entity_ids": ["sensor.gas"],
                "parts": {
                    "sensor.gas": {
                        "amount": 12,
                        "start_ms": item["start"],
                        "end_ms": item["end"],
                    }
                },
            },
        )
        assert store.open_pending() == []
        cleared = hass.services.async_call.call_args.args[2]
        assert cleared["message"] == "clear_notification"
        assert cleared["data"]["tag"].endswith(item["id"])

    async def it_dismisses(self, hass, store):
        _annotate(store)
        prompter = _prompter(hass, store)
        [item] = await prompter.async_scan()
        await prompter._handle_action(
            SimpleNamespace(data={"action": encode_action(item["id"], "dismiss")})
        )
        assert store.open_pending() == []
        assert len(store.list()) == 1


WATER = SimpleNamespace(
    attributes={
        "state_class": "total_increasing",
        "device_class": "water",
        "unit_of_measurement": "gal",
        "friendly_name": "Water",
    }
)


def _water_points():
    """Quiet, then 9 × 2 gal over 9 minutes starting 41 minutes ago."""
    start = NOW - timedelta(minutes=41)
    pts = [(_ms(NOW - timedelta(hours=5)), 5000.0)]
    for i in range(10):
        pts.append((_ms(start + timedelta(minutes=i)), 5000.0 + 2 * (i + 1)))
    return pts


class DescribeTogether:
    @pytest.fixture
    def house(self, hass, store):
        hass.states.get = MagicMock(
            side_effect=lambda e: {"sensor.gas": GAS, "sensor.water": WATER}.get(e)
        )
        _annotate(store)
        start = _ms(NOW - timedelta(hours=30))
        store.create(
            {
                "label": "toilet",
                "start_ms": start,
                "end_ms": start + MIN,
                "entity_ids": ["sensor.water"],
                "amount": 1.5,
            }
        )
        prompter = Prompter(
            hass, store, {"quiet_start": "00:00", "quiet_end": "00:00", **ON}
        )
        prompter._async_points = AsyncMock(
            side_effect=lambda e, *_: (
                _water_points() if e == "sensor.water" else _shower_points()
            )
        )
        prompter._async_prompt = AsyncMock()
        return prompter

    async def it_asks_once_about_meters_that_changed_together(self, house, store):
        [item] = await house.async_scan()
        assert item["entity_ids"] == ["sensor.water", "sensor.gas"]
        house._async_prompt.assert_awaited_once()
        assert "Water 20 gal + gas 14 ft³ changed together" in house.describe(item)
        guesses = await house.async_suggest(item)
        # One shower of yours is not learned yet: only typical guesses.
        assert guesses
        assert all(g["source"] == "typical" for g in guesses)
        assert await house.async_scan() == []  # not asked again

    async def it_saves_the_answer_on_every_meter_with_its_own_amount(
        self, house, store
    ):
        [item] = await house.async_scan()
        created = await house.async_answer(item["id"], "shower")
        assert created["entity_ids"] == ["sensor.water", "sensor.gas"]
        assert created["parts"]["sensor.water"]["amount"] == 20
        assert created["parts"]["sensor.gas"]["amount"] == 14

    async def it_names_meters_of_known_changes_that_did_not_change(
        self, house, hass, store
    ):
        power = SimpleNamespace(
            attributes={"device_class": "power", "unit_of_measurement": "W"}
        )
        hass.states.get = MagicMock(
            side_effect=lambda e: {
                "sensor.gas": GAS,
                "sensor.water": WATER,
                "sensor.power": power,
            }.get(e)
        )
        for hours in (26, 50, 74):
            start = _ms(NOW - timedelta(hours=hours))
            store.create(
                {
                    "label": "dishwasher",
                    "start_ms": start,
                    "end_ms": start + 88 * MIN,
                    "entity_ids": ["sensor.water", "sensor.power"],
                    "parts": {
                        "sensor.water": {"amount": 4.5, "start_ms": start},
                        "sensor.power": {"amount": 1700, "start_ms": start + 3 * MIN},
                    },
                }
            )
        [item] = await house.async_scan()
        house.options["suggest_starters"] = False
        guesses = await house.async_suggest(item)
        # Your dishwasher always drew power too; it didn't this time, so it
        # falls below the 0.6 a guess of yours needs to be offered.
        assert all(g["label"] != "dishwasher" for g in guesses)


POWER = SimpleNamespace(
    attributes={
        "device_class": "power",
        "unit_of_measurement": "W",
        "friendly_name": "House power",
    }
)


def _fridge_points():
    """200 W with a 120 W fridge cycle from 50 to 30 minutes ago."""
    pts = []
    t = NOW - timedelta(hours=5)
    i = 0
    while t <= NOW:
        on = NOW - timedelta(minutes=50) <= t < NOW - timedelta(minutes=30)
        jitter = (i * 7 % 5) - 2  # a real meter wobbles by a few watts
        pts.append((_ms(t), (320.0 if on else 200.0) + jitter))
        t += timedelta(minutes=1)
        i += 1
    return pts


class DescribeSmallAppliances:
    @pytest.fixture
    def fridge(self, hass, store):
        hass.states.get = MagicMock(return_value=POWER)
        start = _ms(NOW - timedelta(hours=30))
        store.create(
            {
                "label": "kettle",
                "start_ms": start,
                "end_ms": start + 3 * MIN,
                "entity_ids": ["sensor.power"],
            }
        )

        def make(**options):
            prompter = Prompter(
                hass,
                store,
                {"quiet_start": "00:00", "quiet_end": "00:00", **ON, **options},
            )
            prompter._async_points = AsyncMock(return_value=_fridge_points())
            prompter._async_prompt = AsyncMock()
            return prompter

        return make

    async def it_does_not_ask_about_a_fridge_by_default(self, fridge):
        prompter = fridge()
        assert await prompter.async_scan() == []
        prompter._async_prompt.assert_not_awaited()

    async def it_asks_when_the_minimum_is_lowered(self, fridge):
        [item] = await fridge(min_power=100).async_scan()
        assert item["kind"] == "on_off"

    async def it_asks_about_every_appliance_at_a_minimum_of_0_w(self, fridge, store):
        store.set_watched("sensor.power", min_power=0)
        [item] = await fridge().async_scan()
        assert item["kind"] == "on_off"

    async def it_takes_a_per_entity_minimum(self, fridge, store):
        store.set_watched("sensor.power", min_power=50)
        [item] = await fridge().async_scan()
        assert item["kind"] == "on_off"


class DescribeOwnLabelsVsStarters:
    async def it_guesses_a_furnace_cycle_not_your_shower(self, hass, store):
        for day in range(1, 5):
            start = _ms(NOW - timedelta(days=day, hours=9))
            store.create(
                {
                    "label": "shower",
                    "start_ms": start,
                    "end_ms": start + 12 * MIN,
                    "entity_ids": ["sensor.gas"],
                    "amount": 13,
                }
            )
        prompter = Prompter(hass, store, dict(ON))
        item = {
            "entity_id": "sensor.gas",
            "entity_ids": ["sensor.gas"],
            "start": _ms(NOW - timedelta(minutes=30)),
            "end": _ms(NOW - timedelta(minutes=20)),
            "amount": 5,
            "kind": "usage",
        }
        [best, *_] = await prompter.async_suggest(item)
        assert (best["label"], best["source"]) == ("furnace cycle", "typical")

    async def it_doubts_your_shower_on_gas_alone_when_water_stayed_still(
        self, hass, store
    ):
        hass.states.get = MagicMock(
            side_effect=lambda e: {"sensor.gas": GAS, "sensor.water": WATER}.get(e)
        )
        for day in range(1, 5):
            start = _ms(NOW - timedelta(days=day, hours=9))
            store.create(
                {
                    "label": "shower",
                    "start_ms": start,
                    "end_ms": start + 14 * MIN,
                    "entity_ids": ["sensor.water", "sensor.gas"],
                    "parts": {
                        "sensor.water": {"amount": 18},
                        "sensor.gas": {"amount": 13},
                    },
                }
            )
        prompter = Prompter(hass, store, dict(ON))
        flat = [(_ms(NOW - timedelta(hours=2)), 5000.0), (_ms(NOW), 5000.0)]
        prompter._async_points = AsyncMock(return_value=flat)
        item = {
            "entity_id": "sensor.gas",
            "entity_ids": ["sensor.gas"],
            "start": _ms(NOW - timedelta(minutes=30)),
            "end": _ms(NOW - timedelta(minutes=16)),
            "amount": 13,
            "kind": "usage",
        }
        guesses = await prompter.async_suggest(item)
        # Your showers always used water too: gas alone is not offered.
        assert all(g["label"] != "shower" for g in guesses)


def _busy_day_points():
    """200 W base, a 5 kW dryer 3–2 h ago, and a 120 W fridge cycle 50–30
    minutes ago, with a few watts of wobble."""
    pts = []
    t = NOW - timedelta(hours=5)
    i = 0
    while t <= NOW:
        value = 200.0 + (i * 7 % 5) - 2
        if NOW - timedelta(hours=3) <= t < NOW - timedelta(hours=2):
            value += 5000
        if NOW - timedelta(minutes=50) <= t < NOW - timedelta(minutes=30):
            value += 120
        pts.append((_ms(t), value))
        t += timedelta(minutes=1)
        i += 1
    return pts


class DescribeSmallSignals:
    def it_finds_a_fridge_cycle_next_to_a_dryer_for_the_timeline(self):
        from custom_components.annotations.detect import detect_changes

        args = {
            "since_ms": _ms(NOW - timedelta(hours=5)),
            "now_ms": _ms(NOW),
            "settle_ms": 0,
            "min_steps": 3,
            "gap_minutes": 10,
            "min_share": 0.1,
        }
        points = _busy_day_points()
        attrs = POWER.attributes
        steps = sorted(
            round(c["step"], -1)
            for c in detect_changes(points, attrs, small=True, **args)
        )
        assert steps == [120, 5000]
        assert [c["step"] for c in detect_changes(points, attrs, **args)] == [
            pytest.approx(5000, abs=10)
        ]

    def it_snaps_to_the_fridge_cycle_for_voice_and_the_editor(self):
        from custom_components.annotations.usage import propose_spans

        around = _ms(NOW - timedelta(minutes=40))
        [best, *_] = propose_spans(
            _busy_day_points(),
            POWER.attributes,
            (around - 15 * MIN, around + 15 * MIN),
            around,
        )
        assert best["kind"] == "on_off"
        assert best["step"] == pytest.approx(120, abs=10)

    @pytest.fixture
    def labelled(self, hass, store):
        """Two fridge cycles you labelled on the power sensor."""
        hass.states.get = MagicMock(return_value=POWER)
        for day in (1, 2):
            start = _ms(NOW - timedelta(days=day, minutes=50))
            store.create(
                {
                    "label": "fridge",
                    "start_ms": start,
                    "end_ms": start + 20 * MIN,
                    "entity_ids": ["sensor.power"],
                    "amount": 40,  # 120 W for 20 min, in W·h
                }
            )

        def make(**options):
            prompter = Prompter(
                hass,
                store,
                {"quiet_start": "00:00", "quiet_end": "00:00", **ON, **options},
            )
            prompter._async_points = AsyncMock(return_value=_busy_day_points())
            prompter._async_prompt = AsyncMock()
            return prompter

        return make

    async def it_only_suggests_a_labelled_fridge_by_default(self, labelled, store):
        found = await labelled().async_scan()
        assert [round(i["amount"] / 1000) for i in found] == [5]  # the dryer only

    async def it_asks_about_the_fridge_when_you_set_it_to_ask(self, labelled, store):
        store.set_prompt_mode("sensor.power", "fridge", "ask")
        found = await labelled().async_scan()
        assert len(found) == 2

    async def it_does_not_ask_about_a_big_one_you_set_to_suggest(self, labelled, store):
        start = _ms(NOW - timedelta(days=1, hours=3))
        for day in (1, 2):
            start = _ms(NOW - timedelta(days=day, hours=3))
            store.create(
                {
                    "label": "dryer",
                    "start_ms": start,
                    "end_ms": start + 60 * MIN,
                    "entity_ids": ["sensor.power"],
                    "amount": 5000,
                }
            )
        store.set_prompt_mode("sensor.power", "dryer", "suggest")
        assert await labelled().async_scan() == []


class DescribeCalmerDefaults:
    """0.3.1: prompts and starter guesses are opt-in."""

    def it_asks_nothing_and_guesses_no_starters_by_default(self, hass, store):
        prompter = Prompter(hass, store, {})
        assert prompter.enabled is False
        assert prompter.suggest_starters is False

    def it_keeps_prompts_on_where_they_were_turned_on(self, hass, store):
        # Saving the options stores every field, so an install that chose
        # prompts keeps them.
        assert Prompter(hass, store, {"detect": True}).enabled is True

    async def it_offers_only_your_own_labels_without_starters(self, hass, store):
        for day in range(1, 5):
            start = _ms(NOW - timedelta(days=day, minutes=30))
            store.create(
                {
                    "label": "shower",
                    "start_ms": start,
                    "end_ms": start + 12 * MIN,
                    "entity_ids": ["sensor.gas"],
                    "amount": 13,
                }
            )
        prompter = Prompter(hass, store, {"detect": True})
        item = {
            "entity_id": "sensor.gas",
            "entity_ids": ["sensor.gas"],
            "start": _ms(NOW - timedelta(minutes=30)),
            "end": _ms(NOW - timedelta(minutes=18)),
            "amount": 13,
            "kind": "usage",
        }
        guesses = await prompter.async_suggest(item)
        assert guesses
        assert all(g["source"] == "yours" for g in guesses)
        # How many of your own examples it rests on, for the timeline.
        assert guesses[0]["count"] == 4

    async def it_prompts_with_no_starter_guess(self, hass, store):
        prompter = _prompter(hass, store, suggest_starters=False)
        prompter._async_call = AsyncMock()
        prompter.options["notify_targets"] = ["mobile_app_phone"]
        item = {
            "id": "p1",
            "entity_id": "sensor.gas",
            "entity_ids": ["sensor.gas"],
            "start": _ms(NOW - timedelta(minutes=30)),
            "end": _ms(NOW - timedelta(minutes=20)),
            "amount": 5,
            "kind": "usage",
        }
        await prompter._async_prompt(item)
        message = prompter._async_call.await_args.args[2]["message"]
        assert "Maybe" not in message
        assert message.startswith("5 ft³ on")


class DescribeTurnedOff:
    async def it_shows_no_prompts_left_from_when_it_was_on(self, hass, store):
        store.add_pending(
            "sensor.gas",
            [{"start_ms": 0, "end_ms": 10, "kind": "usage", "amount": 6}],
            0,
        )
        assert len(await Prompter(hass, store, dict(ON)).async_open_pending()) == 1
        off = Prompter(hass, store, {"detect": False})
        assert await off.async_open_pending() == []
        assert await off.async_scan() == []
