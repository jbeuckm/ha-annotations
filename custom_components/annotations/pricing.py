"""What an annotation cost, from the prices in Home Assistant's Energy
dashboard. Pure: no Home Assistant imports, so it is tested on its own.

The Energy preferences (`energy/get_prefs`, read only) give each grid, gas
and water source a consumption meter and one of:

- a fixed price (`number_energy_price`), per kWh for electricity and per
  the meter's unit for gas and water;
- a price entity (`entity_energy_price`), a sensor whose state is the price
  per the unit after the "/" in its unit ("USD/kWh", "$/ft³"); its
  recorded history gives the price in force at a time, so seasonal or
  time-of-use prices are the ones that applied then;
- or a cost entity (`stat_cost`) that totals what the meter cost; the price
  at a time is its rise over the meter's rise around then.

An annotation's part is priced when its entity is a source's meter, shares a
device with it, or is the source of it (a Riemann sum or utility meter of a
power sensor) or it of the part's. Any other power or energy sensor that is
not itself an Energy source (a solar gateway's consumption) is priced at the
grid import price, and says so. A monetary total is its own cost.

Before a price entity's recorded history begins, the price is the Energy
cost statistics' rise over the meter's over the span; else the earliest
price recorded, marked as such. Where no price applies there is no figure,
with the reason: nothing is invented.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from .usage import EDGE_MS, in_span

# Units an amount can be in, as (dimension, factor to the base unit):
# energy in kWh, volume in ft³.
_UNITS: dict[str, tuple[str, float]] = {
    "wh": ("energy", 0.001),
    "kwh": ("energy", 1.0),
    "mwh": ("energy", 1000.0),
    "gj": ("energy", 277.7778),
    "mj": ("energy", 0.2777778),
    "ft³": ("volume", 1.0),
    "ft3": ("volume", 1.0),
    "cf": ("volume", 1.0),
    "ccf": ("volume", 100.0),
    "mcf": ("volume", 1000.0),
    "m³": ("volume", 35.3146667),
    "m3": ("volume", 35.3146667),
    "l": ("volume", 0.0353146667),
    "ml": ("volume", 0.0000353146667),
    "gal": ("volume", 0.133680556),
}
# The Energy dashboard's source types, as the kind of what they meter.
SOURCE_KINDS = {"grid": "electricity", "gas": "gas", "water": "water"}
_MONETARY = "monetary"


def _norm(unit: Any) -> str:
    return str(unit or "").strip().lower().replace(" ", "")


def convert(amount: float, from_unit: str, to_unit: str) -> float | None:
    """`amount` in `from_unit` as `to_unit` (kWh and Wh; ft³, m³, CCF; gal,
    L), or None when they don't measure the same thing."""
    a, b = _UNITS.get(_norm(from_unit)), _UNITS.get(_norm(to_unit))
    if _norm(from_unit) == _norm(to_unit) and from_unit:
        return amount
    if a is None or b is None or a[0] != b[0]:
        return None
    return amount * a[1] / b[1]


def amount_unit(attributes: dict[str, Any]) -> str:
    """The unit an entity's annotation amounts are in: a power sensor's are
    energy (W gives Wh, kW gives kWh), anything else its own unit."""
    unit = str(attributes.get("unit_of_measurement") or "").strip()
    if attributes.get("device_class") == "power" or _norm(unit) in ("w", "kw", "mw"):
        return {"w": "Wh", "kw": "kWh", "mw": "MWh"}.get(_norm(unit), "Wh")
    return unit


def display_unit(unit: str) -> str:
    """Totals add energy up in kWh; other units stay as they are."""
    found = _UNITS.get(_norm(unit))
    return "kWh" if found and found[0] == "energy" else unit


def is_cost_meter(attributes: dict[str, Any]) -> bool:
    """A running total of money (a grid-cost meter): its amount is a cost."""
    return attributes.get("device_class") == _MONETARY and attributes.get(
        "state_class"
    ) in ("total", "total_increasing")


def energy_sources(prefs: dict[str, Any] | None) -> list[dict[str, Any]]:
    """The priced consumption sources in the Energy preferences: each
    {key, kind, meter, price, price_entity, cost_entity}. Return to grid,
    solar and batteries are left out: what's used is priced at what it
    costs to buy."""
    out: list[dict[str, Any]] = []
    for source in (prefs or {}).get("energy_sources") or []:
        kind = SOURCE_KINDS.get(source.get("type"))
        if kind is None:
            continue
        flows = source.get("flow_from")
        flows = flows if isinstance(flows, list) else [source]
        for flow in flows:
            meter = flow.get("stat_energy_from")
            if not meter:
                continue
            out.append(
                {
                    "key": f"{kind}:{meter}",
                    "kind": kind,
                    "meter": meter,
                    "price": flow.get("number_energy_price"),
                    "price_entity": flow.get("entity_energy_price"),
                    "cost_entity": flow.get("stat_cost"),
                }
            )
    return out


def source_meters(prefs: dict[str, Any] | None) -> set[str]:
    """Every meter the Energy dashboard has as a source of any kind (grid
    import and export, solar, battery, gas, water)."""
    out: set[str] = set()
    for source in (prefs or {}).get("energy_sources") or []:
        flows = [source]
        for key in ("flow_from", "flow_to"):
            if isinstance(source.get(key), list):
                flows += source[key]
        for flow in flows:
            for key in ("stat_energy_from", "stat_energy_to"):
                if flow.get(key):
                    out.add(flow[key])
    return out


def production_meters(prefs: dict[str, Any] | None) -> set[str]:
    """Meters and power sensors that measure what's made or sent away, not
    used: solar and battery sources, and grid export. Never "use per
    degree-day"."""
    out: set[str] = set()
    for source in (prefs or {}).get("energy_sources") or []:
        kind = source.get("type")
        if kind in ("solar", "battery"):
            for key in ("stat_energy_from", "stat_energy_to", "stat_rate"):
                if source.get(key):
                    out.add(source[key])
        if kind == "grid":
            if source.get("stat_energy_to"):
                out.add(source["stat_energy_to"])
            for flow in source.get("flow_to") or []:
                if flow.get("stat_energy_to"):
                    out.add(flow["stat_energy_to"])
    return out


def is_electric(attributes: dict[str, Any]) -> bool:
    """A power sensor, or one whose amounts are energy (kWh, Wh)."""
    found = _UNITS.get(_norm(amount_unit(attributes)))
    return bool(found and found[0] == "energy")


def grid_fallback(
    entity_id: str,
    sources: list[dict[str, Any]],
    attributes: dict[str, Any],
    meters: set[str],
) -> dict[str, Any] | None:
    """For a power or energy sensor matched to no source and not itself an
    Energy source: the first grid import source, to price its kWh at the
    grid price (`grid_price`)."""
    if entity_id in meters or not is_electric(attributes):
        return None
    grid = next((s for s in sources if s["kind"] == "electricity"), None)
    return {**grid, "grid_price": True} if grid else None


def match_source(
    entity_id: str,
    sources: list[dict[str, Any]],
    attributes: Callable[[str], dict[str, Any]],
    device: Callable[[str], str | None],
) -> dict[str, Any] | None:
    """The Energy source an entity's usage is part of: the source whose
    meter it is; or whose meter is on the same device; or which it is the
    source of, or the source of it ("source" attribute, as a Riemann sum or
    a utility meter has). Only when the units can be converted."""
    unit = amount_unit(attributes(entity_id))

    def fits(source: dict[str, Any]) -> bool:
        meter_unit = amount_unit(attributes(source["meter"]))
        return convert(1.0, unit, meter_unit) is not None or (
            not meter_unit and bool(unit)
        )

    for source in sources:
        if source["meter"] == entity_id:
            return source
    own_device = device(entity_id)
    for source in sources:
        if own_device and device(source["meter"]) == own_device and fits(source):
            return source
    own_source = attributes(entity_id).get("source")
    for source in sources:
        if (
            own_source == source["meter"]
            or attributes(source["meter"]).get("source") == entity_id
        ) and fits(source):
            return source
    return None


def price_unit(
    source: dict[str, Any],
    price_attributes: dict[str, Any] | None,
    meter_attributes: dict[str, Any],
) -> str | None:
    """The unit a source's price is per: after the "/" of a price entity's
    unit; else kWh for electricity and the meter's unit for gas and water,
    as the Energy dashboard takes it. None for a unit it can't use."""
    if source.get("price") is None and price_attributes is not None:
        unit = str(price_attributes.get("unit_of_measurement") or "")
        if "/" in unit:
            per = unit.partition("/")[2].strip()
            return per if _norm(per) in _UNITS else None
    if source["kind"] == "electricity":
        return "kWh"
    return amount_unit(meter_attributes) or None


def currency_of(price_attributes: dict[str, Any] | None, default: str) -> str:
    """The currency a price entity states ("EUR/kWh"), else the home's."""
    unit = str((price_attributes or {}).get("unit_of_measurement") or "")
    code = unit.partition("/")[0].strip()
    return code if len(code) == 3 and code.isalpha() and code.isupper() else default


def held(points: list[tuple[float, float | None]], ms: float) -> float | None:
    """A series' value in force at `ms`: its last reading at or before it.
    None when there is none, or it was unavailable then."""
    found = None
    for t, v in points:
        if t > ms:
            break
        found = v
    return found


def ratio_price(
    meter: list[tuple[float, float | None]],
    cost: list[tuple[float, float | None]],
    start_ms: float,
    end_ms: float,
) -> float | None:
    """A cost total's rise over its meter's over [start, end]: the price per
    meter unit then. None if the meter didn't move."""
    m0, m1 = held(meter, start_ms), held(meter, end_ms)
    c0, c1 = held(cost, start_ms), held(cost, end_ms)
    if None in (m0, m1, c0, c1) or m1 - m0 <= 0 or c1 - c0 < 0:
        return None
    return (c1 - c0) / (m1 - m0)


def part_cost(
    amount: float | None, unit: str, price: float | None, per: str | None
) -> float | None:
    """`amount` (in `unit`) at `price` per `per`; None when either is
    missing or the units don't convert."""
    if amount is None or price is None or not per or amount < 0:
        return None
    converted = convert(amount, unit, per)
    if converted is None:
        return None
    return converted * price


def increments(
    meter: list[tuple[float, float | None]], start_ms: float, end_ms: float
) -> list[tuple[float, float]]:
    """A meter's increases over [start, end] as (time, size), with the
    boundary rule every measurement uses (usage.in_span), so its total is
    the span's amount. Decreases (a reset) are not use."""
    pts = [(t, v) for t, v in meter if v is not None]
    before = [p for p in pts if p[0] < start_ms - EDGE_MS][-1:]
    series = before + [p for p in pts if in_span(p[0], start_ms, end_ms)]
    return [
        (t1, v1 - v0)
        for (_t0, v0), (t1, v1) in zip(series, series[1:], strict=False)
        if v1 > v0
    ]


def cost_of_increments(
    meter: list[tuple[float, float | None]],
    price: Callable[[float], float | None],
    start_ms: float,
    end_ms: float,
) -> dict[str, float] | None:
    """A meter's use over [start, end] and what it cost, each increase priced
    at the price in force when it happened: {used, cost, unpriced} with the
    use no price applied to in `unpriced` (left out of the cost). None when
    nothing could be priced."""
    used = cost = unpriced = 0.0
    priced = False
    for t, size in increments(meter, start_ms, end_ms):
        used += size
        rate = price(t)
        if rate is None:
            unpriced += size
            continue
        priced = True
        cost += size * rate
    if not priced and unpriced:
        return None
    return {"used": used, "cost": cost, "unpriced": unpriced}


def use_weighted_price(
    prices: list[tuple[float, float | None]],
    uses: list[tuple[float, float]],
) -> float | None:
    """The price over a span where it changed during it: each use (time,
    size) at the price in force when it happened, as one price per unit.
    Use with no price then is left out; None when none was priced."""
    used = paid = 0.0
    for t, size in uses:
        rate = held(prices, t)
        if rate is None or size <= 0:
            continue
        used += size
        paid += size * rate
    return paid / used if used > 0 else None


def biggest_jump(
    meter: list[tuple[float, float | None]], start_ms: float, end_ms: float
) -> tuple[float, float] | None:
    """The largest single increase of a meter over [start, end], as (time,
    size): one reading 824 ft³ above the last is a jump, not a burn."""
    found = increments(meter, start_ms, end_ms)
    return max(found, key=lambda i: i[1]) if found else None


_SYMBOLS = {"USD": "$", "EUR": "€", "GBP": "£", "JPY": "¥", "CAD": "CA$", "AUD": "A$"}


def money(value: float, currency: str) -> str:
    """ "$0.21", "€1.84", or "0.21 SEK"."""
    symbol = _SYMBOLS.get(currency)
    text = f"{value:,.2f}"
    if symbol:
        return f"−{symbol}{text[1:]}" if value < 0 else f"{symbol}{text}"
    return f"{text} {currency}"


def amount_text(amount: float, unit: str) -> str:
    """ "18 ft³", or a power sensor's energy as "10.2 kWh"."""
    if _norm(unit) in ("w", "kw", "mw"):
        kwh = {"w": amount / 1000, "mw": amount * 1000}.get(_norm(unit), amount)
        digits = 0 if abs(kwh) >= 100 else 1 if abs(kwh) >= 10 else 2
        return f"{_grouped(round(kwh, digits))} kWh"
    return f"{_grouped(round(amount, 2))} {unit}".strip()


def _grouped(value: float) -> str:
    """ "3,288", "12.5": thousands grouped, no trailing zeros."""
    text = f"{value:,.2f}".rstrip("0").rstrip(".")
    return "0" if text in ("-0", "") else text


def usage_text(annotation: dict, names: dict[str, str], units: dict[str, str]) -> str:
    """ "Gas meter 18 ft³ · $0.21, Water meter 20 gal · $0.05 (total $0.26)":
    each meter's stored amount and, where priced, its cost. A meter that
    doesn't price it (grid import beside the EV charger) gives its amount
    only: one event, one price."""
    if annotation.get("end") is None:
        return ""
    costs = annotation.get("costs") or {}
    parts = annotation.get("parts") or {}
    items = []
    for index, entity_id in enumerate(annotation.get("entity_ids") or []):
        amount = (parts.get(entity_id) or {}).get("amount")
        if amount is None and index == 0:
            amount = annotation.get("amount")
        if amount is None or amount == 0:
            continue
        text = f"{names.get(entity_id, entity_id)} " + amount_text(
            amount, units.get(entity_id, "")
        )
        cost = costs.get(entity_id)
        if cost is not None and cost.get("counted") is not False:
            text += " · " + ("≈" if cost.get("approx") else "")
            text += money(cost["cost"], cost["currency"])
            if cost.get("grid_price"):
                text += " at grid price"
        items.append(text)
    total = annotation.get("cost")
    out = ", ".join(items)
    counted = [c for c in costs.values() if c.get("counted") is not False]
    if total is not None and len(counted) > 1:
        out += f" (total {money(total['total'], total['currency'])})"
    return out
