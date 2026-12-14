"""An entity with no state right now, as last known."""

import asyncio
from datetime import UTC, datetime
from types import SimpleNamespace

from custom_components.annotations import known

GAS = {
    "state_class": "total_increasing",
    "unit_of_measurement": "ft³",
    "device_class": "gas",
    "friendly_name": "gas_meter Reading",
}


def hass(states=None):
    states = states or {}
    return SimpleNamespace(states=SimpleNamespace(get=states.get), data={})


def state(value, attrs, minute):
    return SimpleNamespace(
        state=value,
        attributes=attrs,
        last_changed=datetime(2026, 12, 13, 23, minute, tzinfo=UTC),
    )


def it_gives_the_last_reading_past_unavailable_ones(monkeypatch):
    async def last(_hass, _entity_id):
        return [
            state("874326.0", GAS, 30),
            state("874330.0", GAS, 43),
            state("unavailable", {"friendly_name": "gas_meter Reading"}, 48),
        ]

    async def none(*_a):
        return {}

    monkeypatch.setattr(known, "_async_last_states", last)
    monkeypatch.setattr(known, "_async_metadata", none)
    monkeypatch.setattr(known, "_registry", lambda *_a: {})
    found = asyncio.run(known.async_last_known(hass(), "sensor.gas_meter_reading"))
    assert found["state"] == "874330.0"
    assert found["attributes"]["state_class"] == "total_increasing"
    assert found["attributes"]["unit_of_measurement"] == "ft³"
    assert (
        found["last_changed"]
        == datetime(2026, 12, 13, 23, 43, tzinfo=UTC).timestamp() * 1000
    )


def it_falls_back_to_statistics_then_the_registry(monkeypatch):
    async def last(*_a):
        return []

    async def meta(*_a):
        return {"statistics_unit_of_measurement": "ft³", "has_sum": True}

    monkeypatch.setattr(known, "_async_last_states", last)
    monkeypatch.setattr(known, "_async_metadata", meta)
    monkeypatch.setattr(
        known,
        "_registry",
        lambda *_a: {"friendly_name": "Gas meter", "device_class": "gas"},
    )
    found = asyncio.run(known.async_last_known(hass(), "sensor.gas"))
    assert found["state"] == "unknown"
    assert found["attributes"] == {
        "unit_of_measurement": "ft³",
        "state_class": "total_increasing",
        "friendly_name": "Gas meter",
        "device_class": "gas",
    }


def it_recalls_only_entities_with_no_state(monkeypatch):
    asked = []

    async def last_known(_hass, entity_id):
        asked.append(entity_id)
        return {"entity_id": entity_id, "state": "1", "attributes": GAS}

    monkeypatch.setattr(known, "async_last_known", last_known)

    async def prefs(_hass):
        return {
            "energy_sources": [
                {"type": "gas", "stat_energy_from": "sensor.gas_meter_reading"},
                {"type": "gas", "stat_energy_from": "xcel:gas"},
                {"type": "grid", "stat_energy_from": "sensor.grid"},
            ]
        }

    from custom_components.annotations import costs, manager

    monkeypatch.setattr(costs, "async_energy_prefs", prefs)
    monkeypatch.setattr(
        manager, "get_store", lambda _h: (_ for _ in ()).throw(LookupError())
    )
    live = {"sensor.grid": SimpleNamespace(attributes={})}
    found = asyncio.run(known.async_recall(hass(live), ["sensor.asked"]))
    assert sorted(found) == ["sensor.asked", "sensor.gas_meter_reading"]
    assert asked == ["sensor.asked", "sensor.gas_meter_reading"]


def test_recall_takes_the_restart_stand_in_as_no_reading(monkeypatch):
    """After a restart Home Assistant writes "unavailable" (restored, no
    unit) for a registry entity whose integration hasn't loaded: that is no
    reading, so the meter is recalled; a live reading is not."""

    async def last(_hass, entity_id):
        # Oldest first: a reading, then the stand-in written at restart.
        return [
            SimpleNamespace(
                state="1010",
                attributes={
                    "unit_of_measurement": "ft³",
                    "state_class": "total_increasing",
                },
                last_changed=None,
            ),
            SimpleNamespace(
                state="unavailable",
                # As recorded: the recorder drops "restored".
                attributes={
                    "state_class": "total_increasing",
                    "friendly_name": "Reading",
                },
                last_changed=None,
            ),
        ]

    async def prefs(_hass):
        return {"energy_sources": [{"type": "gas", "stat_energy_from": "sensor.gas"}]}

    from custom_components.annotations import costs, manager

    monkeypatch.setattr(known, "_async_last_states", last)
    monkeypatch.setattr(costs, "async_energy_prefs", prefs)
    monkeypatch.setattr(
        manager, "get_store", lambda _h: (_ for _ in ()).throw(LookupError())
    )
    live = {
        "sensor.gas": SimpleNamespace(
            state="unavailable",
            attributes={"restored": True, "state_class": "total_increasing"},
        ),
        "sensor.water": SimpleNamespace(state="12", attributes={}),
    }
    found = asyncio.run(known.async_recall(hass(live), ["sensor.water"]))
    assert sorted(found) == ["sensor.gas"]
    assert found["sensor.gas"]["attributes"]["unit_of_measurement"] == "ft³"
