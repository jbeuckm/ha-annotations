"""A starter library: typical household changes, so Annotations can guess
what a change was before you have annotated any of your own.

Ranges are deliberately wide. Gas and water are compared on the amount used
and how long it took; electricity (power or energy sensors) on the average
draw above baseline and how long it lasted. Pure, no Home Assistant imports.
"""

from __future__ import annotations

import math
from typing import Any

# Unit → (family, factor to the family's canonical unit).
# Canonical: gas ft³, water gal, electricity Wh above baseline.
_UNITS: dict[str, tuple[str, float]] = {
    "ft³": ("volume", 1.0),
    "ft3": ("volume", 1.0),
    "ccf": ("volume", 100.0),
    "m³": ("volume_m3", 1.0),
    "m3": ("volume_m3", 1.0),
    "gal": ("water", 1.0),
    "l": ("water", 0.264172),
    "kwh": ("electricity", 1000.0),
    "wh": ("electricity", 1.0),
    # Level power sensors: the bump finder's amount is value·hours.
    "w": ("electricity", 1.0),
    "kw": ("electricity", 1000.0),
}
_FT3_PER_M3 = 35.3147
_GAL_PER_FT3 = 7.48052
_GAL_PER_M3 = 264.172

# (label, low, high, min minutes, max minutes). For electricity low/high are
# the average draw in kW above baseline; for gas ft³; for water gallons.
STARTERS: dict[str, list[tuple[str, float, float, float, float]]] = {
    "gas": [
        # Measured on a real furnace: bursts of 2–10 ft³ over 2–12 min, a
        # few minutes apart; a shower is one longer burn after a quiet spell.
        ("furnace cycle", 2, 10, 2, 12),
        ("shower (water heater)", 12, 30, 8, 25),
        ("gas dryer", 5, 15, 30, 75),
        ("cooking", 1, 4, 10, 60),
    ],
    "water": [
        ("toilet flush", 0.8, 2.5, 0.5, 4),
        ("shower", 10, 30, 5, 20),
        ("bath", 25, 55, 8, 25),
        ("washing machine", 12, 40, 30, 70),
        ("dishwasher", 3, 7, 60, 160),
        ("irrigation", 40, 600, 15, 120),
    ],
    "electricity": [
        ("fridge cycle", 0.05, 0.25, 8, 60),
        ("kettle", 1.2, 3.0, 1, 6),
        ("microwave", 0.8, 1.6, 0.5, 12),
        ("oven", 1.5, 4.0, 20, 120),
        ("electric dryer", 3.5, 6.0, 35, 80),
        ("air conditioner", 1.5, 5.0, 8, 45),
        ("EV charging", 3.0, 11.5, 45, 600),
    ],
}

PRIOR_CAP = 0.6  # Starter guesses never outrank a confident guess of your own.
_MIN_SCORE = 0.15
# Hot water comes after the gas has been still this long; a burst a few
# minutes after the last one is the furnace cycling.
QUIET_BEFORE_SHOWER_MS = 20 * 60_000
_NEEDS_QUIET = {"shower (water heater)"}


# Your own known change ranks above a starter guess unless the starter fits
# clearly better: by more than this much confidence.
OWN_MARGIN = 0.25
# ...but only once it is really learned: from at least this many of your
# annotations, and matching with at least this confidence. Before that it
# competes on its confidence alone (one "Sauna" is not every 300 W step).
OWN_MIN_EXAMPLES = 3
OWN_MIN_CONFIDENCE = 0.6


def confident_own(s: dict[str, Any]) -> bool:
    """One of your own labels, learned well enough to lead the guesses."""
    return (
        s.get("source") == "yours"
        and s.get("count", len(s.get("examples") or [])) >= OWN_MIN_EXAMPLES
        and s["confidence"] >= OWN_MIN_CONFIDENCE
    )


def rank(suggestions: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Best first, on how well each matches. Your own well-learned labels
    win ties and near-ties (within OWN_MARGIN), but a poor match of your own
    does not hide a starter guess that fits well."""

    def score(s: dict[str, Any]) -> float:
        bonus = OWN_MARGIN if confident_own(s) else 0.0
        return s["confidence"] + bonus

    return sorted(suggestions, key=lambda s: (-score(s), s.get("source") != "yours"))


def family(attributes: dict[str, Any]) -> tuple[str, float] | None:
    """(family, factor to canonical) for a sensor, or None if no starter
    library applies. Volumes are gas unless the device class says water."""
    unit = str(attributes.get("unit_of_measurement") or "").strip().lower()
    device_class = str(attributes.get("device_class") or "").lower()
    found = _UNITS.get(unit)
    if found is None:
        return None
    name, factor = found
    if name == "volume_m3":
        if device_class == "water":
            return "water", _GAL_PER_M3
        return "gas", _FT3_PER_M3
    if name == "volume":
        if device_class == "water":
            return "water", _GAL_PER_FT3 * factor
        return "gas", factor
    if name == "water" and device_class == "gas":
        return None
    return name, factor


def _away(value: float, low: float, high: float) -> float:
    """How far outside [low, high], in doublings; 0 inside."""
    if value <= 0:
        return 3.0
    if value < low:
        return math.log2(low / value)
    if value > high:
        return math.log2(value / high)
    return 0.0


def _fmt(value: float) -> str:
    return f"{value:g}" if value >= 10 or value == int(value) else f"{value:.1f}"


def describe_starter(fam: str, low: float, high: float, lo_m: float, hi_m: float):
    unit = {"gas": "ft³", "water": "gal", "electricity": "kW"}[fam]
    return f"{_fmt(low)}–{_fmt(high)} {unit}, {_fmt(lo_m)}–{_fmt(hi_m)} min"


def part_value(
    amount: float, start_ms: float, end_ms: float | None, attributes: dict[str, Any]
) -> tuple[float, float]:
    """(value in the family's starter unit, minutes) for a change. Electricity
    is the average draw in kW over the span."""
    fam = family(attributes)
    factor = fam[1] if fam else 1.0
    end = end_ms if end_ms is not None else start_ms
    minutes = max(0.5, (end - start_ms) / 60_000)
    value = abs(float(amount)) * factor
    if fam and fam[0] == "electricity":
        value = value / 1000 / (minutes / 60)  # Wh over the span → kW
    return value, minutes


def starter_guesses(
    change: dict[str, Any], attributes: dict[str, Any]
) -> list[dict[str, Any]]:
    """Starter labels this change fits, best first, as
    {label, confidence, source: "typical", why}."""
    fam = family(attributes)
    amount = change.get("amount")
    if fam is None or amount is None:
        return []
    name = fam[0]
    value, minutes = part_value(amount, change["start"], change.get("end"), attributes)
    out = []
    quiet = change.get("quiet_before_ms")
    for label, low, high, lo_m, hi_m in STARTERS[name]:
        too_soon = quiet is not None and quiet < QUIET_BEFORE_SHOWER_MS
        if label in _NEEDS_QUIET and too_soon:
            continue
        # Size counts double: a 0.5 kW draw is no dryer, however long.
        d = math.hypot(2 * _away(value, low, high), _away(minutes, lo_m, hi_m))
        score = PRIOR_CAP * math.exp(-(d**2) / 2)
        if score >= _MIN_SCORE:
            out.append(
                {
                    "label": label,
                    "confidence": round(score, 2),
                    "source": "typical",
                    "why": "a typical "
                    + label
                    + " is "
                    + describe_starter(name, low, high, lo_m, hi_m),
                }
            )
    out.sort(key=lambda s: -s["confidence"])
    return out


def starters_for(families: set[str]) -> list[dict[str, Any]]:
    return [
        {
            "family": fam,
            "label": label,
            "typical": describe_starter(fam, low, high, lo_m, hi_m),
        }
        for fam in ("gas", "water", "electricity")
        if fam in families
        for label, low, high, lo_m, hi_m in STARTERS[fam]
    ]
