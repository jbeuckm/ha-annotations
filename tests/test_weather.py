"""Weather context: degree-days from the outdoor temperature (base, units,
part days, gaps), finding the source when it is obvious, and what Totals
and Compare say ("12% more gas, but 20% colder: 7% less per degree-day")."""

from __future__ import annotations

from types import SimpleNamespace

import pytest

from custom_components.annotations.weather import (
    BASE_C,
    BASE_F,
    HOUR_MS,
    compare_weather,
    default_base,
    degree_days,
    detect_source,
    from_daily_means,
    hourly_means,
    read_settings,
    season,
    sentence,
    to_unit,
)

H = HOUR_MS
DAY = 24 * H


def flat(value, start=0, end=DAY, every=H):
    return [(float(t), value) for t in range(int(start), int(end), int(every))]


def dd(points, base=65.0, start=0, end=DAY):
    return degree_days(hourly_means(points, start, end), base, start, end)


# ── degree-days ────────────────────────────────────────────────────────────


def it_counts_heating_degree_days_below_the_base():
    # A day at 45 °F against 65 °F: 20 HDD, no CDD.
    found = dd(flat(45.0))
    assert (found["hdd"], found["cdd"]) == (20.0, 0.0)
    assert found["mean"] == 45.0
    assert (found["hours"], found["of_hours"]) == (24, 24)


def it_counts_cooling_degree_days_above_the_base():
    found = dd(flat(85.0))
    assert (found["hdd"], found["cdd"]) == (0.0, 20.0)


def it_counts_each_hour_on_its_side_of_the_base():
    # 12 h at 55 and 12 h at 75: 5 HDD and 5 CDD, though the mean is 65.
    points = flat(55.0, 0, 12 * H) + flat(75.0, 12 * H, DAY)
    found = dd(points)
    assert (found["hdd"], found["cdd"]) == (5.0, 5.0)


def it_takes_the_base_and_units():
    assert dd(flat(10.0), base=BASE_C)["hdd"] == 8.0
    assert default_base("°F") == BASE_F == 65
    assert default_base("°C") == BASE_C == 18
    assert to_unit(18, "°C", "°F") == pytest.approx(64.4)
    assert to_unit(65, "°F", "°C") == pytest.approx(18.33, abs=0.01)


def it_counts_part_of_a_day():
    # Six hours at 41 °F: a quarter of a 24 HDD day.
    found = dd(flat(41.0, 0, 6 * H), start=0, end=6 * H)
    assert found["hdd"] == 6.0
    assert found["of_hours"] == 6


def it_weights_readings_by_how_long_they_held():
    # 30 min at 60, then 30 min at 40: the hour's mean is 50.
    [(_h, mean, share)] = hourly_means([(0.0, 60.0), (H / 2, 40.0)], 0, H)
    assert (mean, share) == (50.0, 1.0)


def it_leaves_a_gap_out_rather_than_holding_a_reading_for_hours():
    # Hourly readings stop at 5:00 and resume at 18:00: the last is held
    # for 3 h, to 8:00, and the 10 h after that have no temperature.
    points = flat(45.0, 0, 6 * H) + flat(45.0, 18 * H, DAY)
    found = dd(points)
    assert found["hours"] == 8 + 6
    assert found["hdd"] == pytest.approx(20 * 14 / 24, abs=0.01)


def it_works_from_daily_means_too():
    assert from_daily_means([45, 70, 60], 65) == {"hdd": 25.0, "cdd": 5.0}


# ── which season ───────────────────────────────────────────────────────────


def it_says_which_degree_days_matter():
    cold = {"hdd": 140, "cdd": 0, "hours": 168}
    hot = {"hdd": 0, "cdd": 90, "hours": 168}
    mixed = {"hdd": 20, "cdd": 15, "hours": 168}
    mild = {"hdd": 1, "cdd": 1, "hours": 168}
    assert season(cold, cold) == "heating"
    assert season(hot, hot) == "cooling"
    assert season(mixed, mixed) == "both"
    assert season(mild, mild) is None


# ── finding the source ─────────────────────────────────────────────────────


def state(entity_id, **attrs):
    return SimpleNamespace(entity_id=entity_id, attributes=attrs)


def it_finds_the_one_outdoor_temperature_sensor():
    states = [
        state("sensor.outdoor_temperature", device_class="temperature"),
        state("sensor.thermostat_temperature", device_class="temperature"),
        state("sensor.indoor_humidity", device_class="humidity"),
    ]
    assert detect_source(states) == "sensor.outdoor_temperature"


def it_finds_one_by_its_name_or_area():
    states = [
        state("sensor.t1", device_class="temperature", friendly_name="Outside"),
        state("sensor.t2", device_class="temperature", friendly_name="Kitchen"),
    ]
    assert detect_source(states) == "sensor.t1"
    areas = {"sensor.t2": "Outdoor"}
    states[0].attributes["friendly_name"] = "Porch"
    assert detect_source(states, areas.get) == "sensor.t2"


def it_falls_back_to_a_single_weather_entity():
    states = [
        state("weather.home", temperature=31),
        state("sensor.kitchen", device_class="temperature"),
    ]
    assert detect_source(states) == "weather.home"


def it_leaves_it_unset_when_not_obvious():
    two = [
        state("sensor.outdoor_front", device_class="temperature"),
        state("sensor.outdoor_back", device_class="temperature"),
    ]
    assert detect_source(two) is None
    weathers = [state("weather.a"), state("weather.b")]
    assert detect_source(weathers) is None
    assert detect_source([]) is None


def it_reads_settings_as_automatic_until_set():
    assert read_settings(None) == {"source": "auto", "base": None}
    assert read_settings("junk") == {"source": "auto", "base": None}
    assert read_settings('{"source": "weather.home", "base": 60}') == {
        "source": "weather.home",
        "base": 60.0,
    }


# ── what Totals and Compare say ────────────────────────────────────────────


def it_says_more_gas_but_colder_and_less_per_degree_day():
    # 12% more gas over 20% more heating degree-days: 7% less per degree-day.
    text = sentence("gas", 12.0, 20.0, -6.7, "hdd")
    assert text == "12% more gas, but 20% colder: 7% less per degree-day"


def it_says_when_the_weather_doesnt_explain_it():
    text = sentence("gas", 10.0, -10.0, 22.2, "hdd")
    assert text == "10% more gas, and 10% milder: 22% more per degree-day"
    hot = sentence("electricity", 25.0, 40.0, -10.7, "cdd")
    assert hot == "25% more electricity, but 40% hotter: 11% less per degree-day"


def it_compares_gas_per_heating_degree_day():
    now = {"hdd": 120.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 48}
    then = {"hdd": 100.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 51}
    meters = [
        {"entity_id": "sensor.gas", "kind": "gas", "unit": "ft³", "now": 1120.0,
         "then": 1000.0},
        {"entity_id": "sensor.water", "kind": "water", "unit": "gal", "now": 900.0,
         "then": 800.0},
        {"entity_id": "sensor.grid", "kind": "electricity", "unit": "kWh",
         "now": 210.0, "then": 200.0},
    ]  # fmt: skip
    found = compare_weather(meters, now, then, {}, "sensor.out", "°F", 65)
    assert found["season"] == "heating"
    rows = {r["entity_id"]: r for r in found["per_degree_day"]}
    # No water per degree-day, and with gas heat no whole-house
    # electricity per heating degree-day.
    assert set(rows) == {"sensor.gas"}
    assert rows["sensor.gas"]["now"] == pytest.approx(1120 / 120, abs=1e-3)
    assert rows["sensor.gas"]["then"] == pytest.approx(10.0)
    assert rows["sensor.gas"]["per"] == "hdd"
    assert found["sentences"][0] == (
        "12% more gas, but 20% colder: 7% less per degree-day."
    )


def it_compares_electricity_per_cooling_degree_day_in_the_south():
    now = {"hdd": 0.0, "cdd": 70.0, "hours": 168, "of_hours": 168, "mean": 82}
    then = {"hdd": 2.0, "cdd": 50.0, "hours": 168, "of_hours": 168, "mean": 78}
    meters = [
        {"entity_id": "sensor.smt", "kind": "electricity", "unit": "kWh",
         "now": 420.0, "then": 400.0},
    ]  # fmt: skip
    found = compare_weather(meters, now, then, {}, "sensor.out", "°F", 65)
    assert found["season"] == "cooling"
    assert found["per_degree_day"][0]["per"] == "cdd"
    assert found["sentences"] == [
        "5% more electricity, but 40% hotter: 25% less per degree-day."
    ]


def it_says_plainly_when_there_is_no_temperature():
    found = compare_weather([], None, None, {}, "sensor.out", "°F", 65)
    assert found["missing"] == "no_data"
    assert found["sentences"] == []


# ── wired together ─────────────────────────────────────────────────────────


async def it_works_out_both_periods_from_the_source(monkeypatch):
    from custom_components.annotations import weather

    async def settings(_hass):
        return {"entity_id": "sensor.out", "unit": "°F", "base": 65.0}

    # This week 45 °F (20 HDD a day), last week 49 °F (16 a day).
    async def temperatures(_hass, _entity, start, end, _unit):
        value = 45.0 if start >= 7 * DAY - weather.HOLD_MS else 49.0
        return flat(value, start, end)

    monkeypatch.setattr(weather, "async_settings", settings)
    monkeypatch.setattr(weather, "async_temperatures", temperatures)
    meters = [
        {"entity_id": "sensor.gas", "kind": "gas", "unit": "ft³", "now": 1400.0,
         "then": 1250.0},
    ]  # fmt: skip
    found = await weather.async_weather(None, (7 * DAY, 14 * DAY), (0, 7 * DAY), meters)
    assert (found["now"]["hdd"], found["then"]["hdd"]) == (140.0, 112.0)
    assert found["sentences"] == [
        "12% more gas, but 25% colder: 10% less per degree-day."
    ]


async def it_has_none_without_a_source_and_skips_short_spans(monkeypatch):
    from custom_components.annotations import weather

    async def settings(_hass):
        return {"entity_id": None, "unit": "°F", "base": 65.0}

    monkeypatch.setattr(weather, "async_settings", settings)
    found = await weather.async_weather(None, (DAY, 2 * DAY), (0, DAY), [])
    assert found["missing"] == "no_source"
    assert await weather.async_weather(None, (0, H), (-H, 0), []) is None


def it_compares_how_cold_per_hour_of_readings():
    # Monday so far (24 h at 20 HDD a day) against all of last week (7
    # days at 16): 25% colder, not 82% less.
    now = {"hdd": 20.0, "cdd": 0.0, "hours": 24, "of_hours": 24, "mean": 45}
    then = {"hdd": 112.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 49}
    meters = [
        {"entity_id": "sensor.gas", "kind": "gas", "unit": "ft³", "now": 200.0,
         "then": 1120.0},
    ]  # fmt: skip
    found = compare_weather(meters, now, then, {}, "sensor.out", "°F", 65)
    assert found["sentences"] == [
        "82% less gas, and 25% colder: about the same per degree-day."
    ]


def it_names_each_meter_when_two_are_of_a_kind():
    now = {"hdd": 120.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 48}
    then = {"hdd": 100.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 51}
    meters = [
        {"entity_id": "sensor.grid", "kind": "electricity", "unit": "kWh",
         "now": 220.0, "then": 200.0},
        {"entity_id": "sensor.cable", "kind": "electricity", "unit": "kWh",
         "now": 60.0, "then": 40.0},
    ]  # fmt: skip
    names = {"sensor.grid": "Grid", "sensor.cable": "Heat cable"}
    found = compare_weather(meters, now, then, names, "sensor.out", "°F", 65)
    assert [s.split(",")[0] for s in found["sentences"]] == [
        "10% more on Grid",
        "50% more on Heat cable",
    ]


def it_leaves_solar_battery_and_export_out_of_use_per_degree_day():
    from custom_components.annotations.pricing import production_meters

    prefs = {
        "energy_sources": [
            {
                "type": "grid",
                "stat_energy_from": "sensor.grid_import",
                "stat_energy_to": "sensor.grid_export",
            },
            {
                "type": "grid",
                "flow_from": [{"stat_energy_from": "sensor.old_import"}],
                "flow_to": [{"stat_energy_to": "sensor.old_export"}],
            },
            {
                "type": "solar",
                "stat_energy_from": "sensor.solar_energy",
                "stat_rate": "sensor.solar_power",
            },
            {"type": "battery", "stat_energy_from": "sensor.battery_out"},
            {"type": "gas", "stat_energy_from": "sensor.gas"},
        ]
    }
    assert production_meters(prefs) == {
        "sensor.grid_export",
        "sensor.old_export",
        "sensor.solar_energy",
        "sensor.solar_power",
        "sensor.battery_out",
    }


def it_keeps_use_per_degree_day_to_what_follows_the_weather():
    from custom_components.annotations.weather import weather_driven

    assert weather_driven("gas", "house", "sensor.gas_meter Gas meter")
    assert weather_driven("electricity", "house", "sensor.house_power House power")
    assert weather_driven("electricity", "device", "sensor.heat_pump_power Heat pump")
    assert weather_driven("electricity", "device", "sensor.roof_heat_cable_power")
    assert weather_driven("electricity", "device", "sensor.ac_power AC")
    assert not weather_driven("electricity", "device", "sensor.ev_charger_energy")
    assert not weather_driven("electricity", "device", "sensor.pool_pump_power")
    assert not weather_driven("electricity", "device", "sensor.dehumidifier_power")
    assert not weather_driven("water", "house", "sensor.water_meter")


def it_gives_electricity_per_heating_degree_day_only_where_it_heats():
    now = {"hdd": 120.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 48}
    then = {"hdd": 100.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 51}
    grid = {"entity_id": "sensor.grid", "kind": "electricity", "unit": "kWh",
            "now": 220.0, "then": 200.0}  # fmt: skip
    cable = {"entity_id": "sensor.cable", "kind": "electricity", "unit": "kWh",
             "now": 60.0, "then": 40.0, "climate": True}  # fmt: skip
    gas = {"entity_id": "sensor.gas", "kind": "gas", "unit": "ft³",
           "now": 1100.0, "then": 1000.0}  # fmt: skip

    def rows(meters):
        found = compare_weather(meters, now, then, {}, "sensor.out", "°F", 65)
        return {r["entity_id"] for r in found["per_degree_day"]}

    # All-electric: the house's electricity heats it.
    assert rows([grid]) == {"sensor.grid"}
    # Gas heat: gas, and a heat cable, but not the whole house's electricity.
    assert rows([grid, cable, gas]) == {"sensor.gas", "sensor.cable"}


def it_rounds_a_percent_as_the_panel_does():
    # 70.5% more: "71% more", as the Totals headline says, not Python's
    # half-to-even 70%.
    now = {"hdd": 120.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 48}
    then = {"hdd": 100.0, "cdd": 0.0, "hours": 168, "of_hours": 168, "mean": 51}
    gas = {"entity_id": "sensor.gas", "kind": "gas", "unit": "ft³",
           "now": 170.5, "then": 100.0}  # fmt: skip
    found = compare_weather([gas], now, then, {}, "sensor.out", "°F", 65)
    assert found["sentences"][0].startswith("71% more gas")
