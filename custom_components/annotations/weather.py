"""Weather context: the outdoor temperature, and heating and cooling
degree-days beside Totals and Compare ("12% more gas, but 20% colder: 7%
less per degree-day"). The maths is pure (no Home Assistant imports);
`async_*` read the source's history through the recorder.

The source is a weather entity's `temperature` attribute or an outdoor
temperature sensor, picked in the panel's Settings or found when obvious:
one temperature sensor with "outdoor" or "outside" in its name, id or area,
else a single weather entity.

Degree-days are from hourly mean temperatures (each hour's readings, time
weighted, or the hourly statistics' mean): an hour below the base adds
(base − mean) / 24 heating degree-days, an hour above adds (mean − base) /
24 cooling degree-days. An hour with no reading (a gap) adds nothing and is
counted as missing. The base defaults to 65 °F, or 18 °C in metric.

No attribution model: just use per degree-day, where it means something.
"""

from __future__ import annotations

import contextlib
import json
import logging
import re
from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any

_LOGGER = logging.getLogger(__name__)

HOUR_MS = 3_600_000
# A reading is held this long at most; past it, hours are a gap.
HOLD_MS = 3 * HOUR_MS
# Degree-days are worth showing over at least this long.
MIN_SPAN_MS = 12 * HOUR_MS
BASE_F = 65.0
BASE_C = 18.0
META_KEY = "weather"
AUTO = "auto"
NONE = "none"
# One season "dominates" when its degree-days are this many times the other's.
DOMINATES = 2.0
# Fewer degree-days than this a day is no weather to speak of.
NEGLIGIBLE_PER_DAY = 0.5
_OUTDOOR = re.compile(r"outdoor|outside|exterior", re.IGNORECASE)


# ── units ──────────────────────────────────────────────────────────────────


def _norm_unit(unit: Any) -> str:
    text = str(unit or "").strip().replace("º", "°")
    if text.upper() in ("°F", "F", "FAHRENHEIT"):
        return "°F"
    if text.upper() in ("°C", "C", "CELSIUS"):
        return "°C"
    return text


def default_base(unit: str) -> float:
    """65 °F, or 18 °C."""
    return BASE_F if _norm_unit(unit) == "°F" else BASE_C


def to_unit(value: float, from_unit: str, to: str) -> float:
    """A temperature in another of °F and °C (unchanged otherwise)."""
    a, b = _norm_unit(from_unit), _norm_unit(to)
    if a == b:
        return value
    if a == "°C" and b == "°F":
        return value * 9 / 5 + 32
    if a == "°F" and b == "°C":
        return (value - 32) * 5 / 9
    return value


# ── the source ─────────────────────────────────────────────────────────────


def detect_source(
    states: list[Any],
    area_of: Callable[[str], str | None] = lambda _e: None,
) -> str | None:
    """The outdoor temperature when it is obvious: the one temperature
    sensor with outdoor or outside in its name, id or area, else the one
    weather entity. None when there are none or several."""
    outdoor, weather = [], []
    for state in states:
        entity_id = getattr(state, "entity_id", "")
        attrs = getattr(state, "attributes", {}) or {}
        if entity_id.startswith("weather."):
            weather.append(entity_id)
            continue
        if not entity_id.startswith("sensor."):
            continue
        if attrs.get("device_class") != "temperature":
            continue
        text = " ".join(
            str(x or "")
            for x in (entity_id, attrs.get("friendly_name"), area_of(entity_id))
        )
        if _OUTDOOR.search(text.replace("_", " ")):
            outdoor.append(entity_id)
    if len(outdoor) == 1:
        return outdoor[0]
    if not outdoor and len(weather) == 1:
        return weather[0]
    return None


def read_settings(raw: str | None) -> dict[str, Any]:
    """{source: "auto" | "none" | entity id, base: number or None} from the
    store; automatic with the default base when never set."""
    found: dict[str, Any] = {}
    with contextlib.suppress(ValueError, TypeError):
        found = json.loads(raw) if raw else {}
    if not isinstance(found, dict):
        found = {}
    source = found.get("source")
    if not isinstance(source, str) or not source:
        source = AUTO
    base = found.get("base")
    base = float(base) if isinstance(base, (int, float)) else None
    return {"source": source, "base": base}


# ── degree-days ────────────────────────────────────────────────────────────


def hourly_means(
    points: list[tuple[float, float | None]], start_ms: float, end_ms: float
) -> list[tuple[float, float, float]]:
    """(hour start, mean, share of the hour inside [start, end)) for each
    hour with a reading held over it: readings are a step function, each
    held until the next or for `HOLD_MS` at most. Hours with none (a gap)
    are left out."""
    clean = sorted((t, v) for t, v in points if v is not None)
    sums: dict[float, list[float]] = {}
    for i, (at, value) in enumerate(clean):
        nxt = clean[i + 1][0] if i + 1 < len(clean) else float("inf")
        lo, hi = max(at, start_ms), min(nxt, at + HOLD_MS, end_ms)
        while lo < hi:
            hour = lo // HOUR_MS * HOUR_MS
            upto = min(hi, hour + HOUR_MS)
            found = sums.setdefault(hour, [0.0, 0.0])
            found[0] += value * (upto - lo)
            found[1] += upto - lo
            lo = upto
    out = []
    for hour in sorted(sums):
        weighted, covered = sums[hour]
        if covered <= 0:
            continue
        share = (min(hour + HOUR_MS, end_ms) - max(hour, start_ms)) / HOUR_MS
        out.append((hour, weighted / covered, share))
    return out


def degree_days(
    means: list[tuple[float, float, float]],
    base: float,
    start_ms: float,
    end_ms: float,
) -> dict[str, Any]:
    """{hdd, cdd, hours (with a temperature), of_hours, mean} from hourly
    means (see `hourly_means`; a part hour counts for its share)."""
    hdd = cdd = hours = total = 0.0
    for _hour, mean, share in means:
        hdd += max(0.0, base - mean) * share / 24
        cdd += max(0.0, mean - base) * share / 24
        hours += share
        total += mean * share
    return {
        "hdd": round(hdd, 2),
        "cdd": round(cdd, 2),
        "hours": round(hours, 2),
        "of_hours": round((end_ms - start_ms) / HOUR_MS, 2),
        "mean": round(total / hours, 1) if hours else None,
    }


def from_daily_means(days: list[float], base: float) -> dict[str, float]:
    """Degree-days from daily mean temperatures (the classic method):
    {hdd, cdd}. Each day adds max(0, base − mean) and max(0, mean − base)."""
    return {
        "hdd": round(sum(max(0.0, base - d) for d in days), 2),
        "cdd": round(sum(max(0.0, d - base) for d in days), 2),
    }


def season(now: dict[str, Any] | None, then: dict[str, Any] | None) -> str | None:
    """ "heating", "cooling" or "both": which degree-days matter over the two
    periods; None when the weather was mild throughout."""
    hdd = sum((d or {}).get("hdd", 0) for d in (now, then))
    cdd = sum((d or {}).get("cdd", 0) for d in (now, then))
    days = sum((d or {}).get("hours", 0) for d in (now, then)) / 24
    if days <= 0 or (hdd + cdd) / days < NEGLIGIBLE_PER_DAY:
        return None
    if hdd >= DOMINATES * cdd:
        return "heating"
    if cdd >= DOMINATES * hdd:
        return "cooling"
    return "both"


def _pct(now: float | None, then: float | None, digits: int | None = 1) -> float | None:
    if now is None or then is None or not then:
        return None
    pct = (now - then) / then * 100
    return pct if digits is None else round(pct, digits)


def _whole(pct: float) -> int:
    """A percent as said: half away from zero, as the panel rounds (not
    Python's half to even), from the unrounded figure, so "71% more" here
    is "71% more" in the Totals headline."""
    return int(abs(pct) + 0.5)


def _per(
    kind: str | None, which: str, gas_heat: bool = False, climate: bool = False
) -> str | None:
    """What a meter's use is per: gas (heating fuel) per heating
    degree-day; electricity per the season's (heat pump, AC); water and
    others not at all. In a house heated with gas, the whole house's
    electricity is per cooling degree-day only: its heating isn't
    electric, so "per heating degree-day" would mean nothing. A device
    that heats (a heat cable) still is."""
    if kind == "gas":
        return "hdd" if which in ("heating", "both") else None
    if kind == "electricity":
        if gas_heat and not climate:
            return "cdd" if which in ("cooling", "both") else None
        return {"heating": "hdd", "cooling": "cdd", "both": "dd"}.get(which)
    return None


def _dd(days: dict[str, Any] | None, per: str) -> float | None:
    if not days or not days.get("hours"):
        return None
    if per == "dd":
        return days["hdd"] + days["cdd"]
    return days[per]


_CLIMATE = re.compile(
    r"heat|furnace|boiler|hvac|air.?con|\bac\b|a/c|cool|chiller|radiator|"
    r"thermostat|climate|ice.?dam|de.?ic",
    re.IGNORECASE,
)


def is_climate(name: str) -> bool:
    """Named for heating or cooling: a heat pump, a heat cable, AC."""
    return bool(_CLIMATE.search(name.replace("_", " ")))


def weather_driven(kind: str | None, level: str, name: str) -> bool:
    """Whether use per degree-day means something for a meter: gas, the
    whole house's electricity, or a device that heats or cools (a heat
    pump, a heat cable). An EV charger or a pool pump doesn't follow the
    weather, so is left out."""
    if kind == "gas":
        return True
    if kind != "electricity":
        return False
    return level == "house" or is_climate(name)


def colder_pct(
    now: dict[str, Any] | None, then: dict[str, Any] | None, per: str
) -> float | None:
    """How much colder (or hotter) now was than then, in %: degree-days per
    hour with a reading, so a week so far against a whole week, or a week
    with a gap in its readings, compare fairly."""
    if not now or not then or not now.get("hours") or not then.get("hours"):
        return None
    a, b = _dd(now, per), _dd(then, per)
    if a is None or b is None:
        return None
    return _pct(a / now["hours"], b / then["hours"], None)


def per_degree_day(
    meters: list[dict[str, Any]],
    now: dict[str, Any] | None,
    then: dict[str, Any] | None,
    which: str | None,
) -> list[dict[str, Any]]:
    """Each heating or cooling meter's use per degree-day in both periods:
    {entity_id, kind, unit, per, now, then, change}. `meters` are {entity_id,
    kind, unit, now, then} with amounts."""
    out = []
    if which is None:
        return out
    gas_heat = any(m.get("kind") == "gas" for m in meters)
    for meter in meters:
        per = _per(meter.get("kind"), which, gas_heat, bool(meter.get("climate")))
        if per is None:
            continue
        a, b = _dd(now, per), _dd(then, per)
        use_now, use_then = meter.get("now"), meter.get("then")
        value_now = use_now / a if use_now is not None and a else None
        value_then = use_then / b if use_then is not None and b else None
        if value_now is None and value_then is None:
            continue
        change = None
        if value_now is not None and value_then is not None:
            change = {
                "abs": round(value_now - value_then, 4),
                "pct": _pct(value_now, value_then),
            }
        out.append(
            {
                "entity_id": meter["entity_id"],
                "kind": meter.get("kind"),
                "unit": meter.get("unit", ""),
                "per": per,
                "now": None if value_now is None else round(value_now, 4),
                "then": None if value_then is None else round(value_then, 4),
                "change": change,
            }
        )
    return out


_KIND_WORDS = {"gas": "gas", "electricity": "electricity", "water": "water"}


def _more(pct: float | None, word: str, same: str = "about the same") -> str:
    if pct is None:
        return ""
    n = _whole(pct)
    if n == 0:
        return f"{same} {word}".strip()
    return f"{n}% {'more' if pct > 0 else 'less'} {word}".strip()


def sentence(
    name: str,
    use_pct: float | None,
    dd_pct: float | None,
    per_pct: float | None,
    per: str,
) -> str:
    """ "12% more gas, but 20% colder: 7% less per degree-day". "" when
    there is nothing to compare."""
    if use_pct is None or dd_pct is None or per_pct is None:
        return ""
    use = _more(use_pct, name)
    n = _whole(dd_pct)
    if per == "cdd":
        weather = (
            "about as hot" if n == 0 else f"{n}% {'hotter' if dd_pct > 0 else 'cooler'}"
        )
    elif per == "hdd":
        weather = (
            "about as cold"
            if n == 0
            else f"{n}% {'colder' if dd_pct > 0 else 'milder'}"
        )
    else:
        weather = (
            "about the same weather"
            if n == 0
            else f"{n}% {'more' if dd_pct > 0 else 'fewer'} degree-days"
        )
    # "but" where the weather explains the change, "and" where it doesn't.
    same_way = n and _whole(use_pct) and (use_pct > 0) == (dd_pct > 0)
    joint = "but" if same_way else "and"
    return f"{use}, {joint} {weather}: {_more(per_pct, 'per degree-day')}"


def compare_weather(
    meters: list[dict[str, Any]],
    now: dict[str, Any] | None,
    then: dict[str, Any] | None,
    names: dict[str, str],
    entity_id: str | None,
    unit: str,
    base: float,
) -> dict[str, Any]:
    """Degree-days in both periods, each heating or cooling meter's use per
    degree-day, and the sentences that say it. `meters` are {entity_id,
    kind, unit, now, then}."""
    which = season(now, then)
    rows = per_degree_day(meters, now, then, which)
    sentences = []
    kinds = [row["kind"] for row in rows]
    for row in rows:
        meter = next(m for m in meters if m["entity_id"] == row["entity_id"])
        # "gas", unless two gas meters are compared: then "on" each by name.
        word = _KIND_WORDS.get(row["kind"] or "")
        if not word or kinds.count(row["kind"]) > 1:
            word = f"on {names.get(row['entity_id'], row['entity_id'])}"
        text = sentence(
            word,
            _pct(meter.get("now"), meter.get("then"), None),
            colder_pct(now, then, row["per"]),
            (row["change"] or {}).get("pct"),
            row["per"],
        )
        if text:
            sentences.append(text[:1].upper() + text[1:] + ".")
    missing = None
    if not (now and now.get("hours")) and not (then and then.get("hours")):
        missing = "no_data"
    return {
        "entity_id": entity_id,
        "unit": unit,
        "base": base,
        "season": which,
        "now": now,
        "then": then,
        "per_degree_day": rows,
        "sentences": sentences,
        "missing": missing,
    }


def no_weather(reason: str) -> dict[str, Any]:
    """What Totals and Compare say without an outdoor temperature."""
    return {
        "entity_id": None,
        "unit": "",
        "base": None,
        "season": None,
        "now": None,
        "then": None,
        "per_degree_day": [],
        "sentences": [],
        "missing": reason,
    }


# ── reading it from Home Assistant ─────────────────────────────────────────


def _area_lookup(hass) -> Callable[[str], str | None]:
    try:
        from homeassistant.helpers import (  # noqa: PLC0415
            area_registry as ar,
        )
        from homeassistant.helpers import (  # noqa: PLC0415
            device_registry as dr,
        )
        from homeassistant.helpers import (  # noqa: PLC0415
            entity_registry as er,
        )

        areas, devices, entities = (
            ar.async_get(hass),
            dr.async_get(hass),
            er.async_get(hass),
        )
    except Exception:  # noqa: BLE001
        return lambda _e: None

    def area(entity_id: str) -> str | None:
        with contextlib.suppress(Exception):
            entry = entities.async_get(entity_id)
            area_id = getattr(entry, "area_id", None)
            if not area_id and getattr(entry, "device_id", None):
                device = devices.async_get(entry.device_id)
                area_id = getattr(device, "area_id", None)
            found = areas.async_get_area(area_id) if area_id else None
            return getattr(found, "name", None)
        return None

    return area


def system_unit(hass) -> str:
    """The home's temperature unit (°F for US units, else °C)."""
    units = getattr(getattr(hass, "config", None), "units", None)
    unit = getattr(units, "temperature_unit", None)
    return _norm_unit(unit) if unit else "°C"


async def async_settings(hass) -> dict[str, Any]:
    """The source as set, what it resolves to, and the base: {source,
    entity_id, detected, base, unit, default_base}."""
    from .manager import get_store  # noqa: PLC0415

    raw = None
    with contextlib.suppress(Exception):
        raw = await hass.async_add_executor_job(get_store(hass).get_meta, META_KEY)
    settings = read_settings(raw)
    detected = None
    with contextlib.suppress(Exception):
        detected = detect_source(hass.states.async_all(), _area_lookup(hass))
    source = settings["source"]
    entity_id = detected if source == AUTO else (None if source == NONE else source)
    unit = system_unit(hass)
    return {
        "source": source,
        "entity_id": entity_id,
        "detected": detected,
        "base": settings["base"]
        if settings["base"] is not None
        else default_base(unit),
        "base_set": settings["base"] is not None,
        "unit": unit,
        "default_base": default_base(unit),
    }


async def async_set_settings(
    hass, source: str | None = None, base: float | None = None, clear_base=False
) -> dict[str, Any]:
    from .manager import get_store  # noqa: PLC0415

    store = get_store(hass)
    current = read_settings(await hass.async_add_executor_job(store.get_meta, META_KEY))
    if source is not None:
        current["source"] = source
    if base is not None:
        current["base"] = float(base)
    if clear_base:
        current["base"] = None
    await hass.async_add_executor_job(
        store.set_meta, META_KEY, json.dumps(current, sort_keys=True)
    )
    return await async_settings(hass)


async def async_temperatures(
    hass, entity_id: str, start_ms: float, end_ms: float, unit: str
) -> list[tuple[float, float | None]]:
    """The outdoor temperature over [start, end] in `unit`, as readings
    [(ms, value)]: a sensor's hourly statistics' mean where it has them
    (long-term, kept beyond the recorder's purge), else its recorded
    states; a weather entity's `temperature` attribute from its recorded
    states (it has no statistics)."""
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415

    instance = get_instance(hass)
    start = datetime.fromtimestamp(start_ms / 1000, UTC)
    end = datetime.fromtimestamp(end_ms / 1000, UTC)
    state = hass.states.get(entity_id)
    attrs = dict(state.attributes) if state else {}
    if entity_id.startswith("weather."):
        from homeassistant.components.recorder.history import (  # noqa: PLC0415
            state_changes_during_period,
        )

        rows = await instance.async_add_executor_job(
            lambda: state_changes_during_period(
                hass,
                start,
                end,
                entity_id,
                no_attributes=False,
                include_start_time_state=True,
            )
        )
        out = []
        for row in rows.get(entity_id, []):
            value = row.attributes.get("temperature")
            row_unit = row.attributes.get("temperature_unit") or attrs.get(
                "temperature_unit", unit
            )
            with contextlib.suppress(TypeError, ValueError):
                out.append(
                    (
                        row.last_updated.timestamp() * 1000,
                        to_unit(float(value), row_unit, unit),
                    )
                )
        return out
    own_unit = attrs.get("unit_of_measurement") or unit
    with contextlib.suppress(Exception):
        from homeassistant.components.recorder.statistics import (  # noqa: PLC0415
            statistics_during_period,
        )

        stats = await instance.async_add_executor_job(
            statistics_during_period,
            hass,
            start,
            end,
            {entity_id},
            "hour",
            None,
            {"mean"},
        )
        rows = (stats or {}).get(entity_id) or []
        if rows:
            out = []
            for row in rows:
                begin = row.get("start")
                at = (
                    begin.timestamp() * 1000
                    if isinstance(begin, datetime)
                    else float(begin) * 1000
                )
                if row.get("mean") is not None:
                    out.append((at, to_unit(float(row["mean"]), own_unit, unit)))
            # Statistics end at the last full hour: states after that.
            last = out[-1][0] + HOUR_MS if out else start_ms
            if last < end_ms:
                out += [
                    p
                    for p in await _async_state_points(
                        hass, entity_id, last, end_ms, own_unit, unit
                    )
                    if p[0] >= last
                ]
            if out:
                return out
    return await _async_state_points(hass, entity_id, start_ms, end_ms, own_unit, unit)


async def _async_state_points(hass, entity_id, start_ms, end_ms, own_unit, unit):
    from .manager import _async_points, _dt  # noqa: PLC0415

    points = await _async_points(hass, entity_id, _dt(start_ms), _dt(end_ms))
    return [(t, None if v is None else to_unit(v, own_unit, unit)) for t, v in points]


async def async_degree_days(
    hass, entity_id: str, start_ms: float, end_ms: float, base: float, unit: str
) -> dict[str, Any]:
    points = await async_temperatures(hass, entity_id, start_ms - HOLD_MS, end_ms, unit)
    return degree_days(hourly_means(points, start_ms, end_ms), base, start_ms, end_ms)


async def async_weather(
    hass,
    window: tuple[float, float],
    before: tuple[float, float],
    meters: list[dict[str, Any]],
    names: dict[str, str] | None = None,
) -> dict[str, Any] | None:
    """Degree-days now and then, and use per degree-day for `meters`
    ({entity_id, kind, unit, now, then}). None for spans too short to
    mean anything; `missing` says why there is none."""
    # A period in progress: up to now (not its end, which has no weather).
    now_ms = datetime.now(UTC).timestamp() * 1000
    window = (window[0], min(window[1], now_ms))
    before = (before[0], min(before[1], now_ms))
    if window[1] - window[0] < MIN_SPAN_MS:
        return None
    settings = await async_settings(hass)
    entity_id = settings["entity_id"]
    if not entity_id:
        return no_weather("no_source")
    unit, base = settings["unit"], settings["base"]
    now = then = None
    try:
        now = await async_degree_days(hass, entity_id, *window, base, unit)
        then = await async_degree_days(hass, entity_id, *before, base, unit)
    except Exception as err:  # noqa: BLE001
        _LOGGER.debug("No outdoor temperature from %s: %s", entity_id, err)
        out = no_weather("no_data")
        out.update(entity_id=entity_id, unit=unit, base=base)
        return out
    return compare_weather(meters, now, then, names or {}, entity_id, unit, base)
