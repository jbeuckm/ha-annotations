"""Cost per annotation and totals per label, computed when read from the
Energy dashboard's prices. Nothing here is stored with an annotation, and
the Energy preferences are only read, never written."""

from __future__ import annotations

import contextlib
import json
import logging
import time as _time
from datetime import datetime
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from . import manager as _manager
from .bumps import detect_mode
from .const import DOMAIN
from .model import label_key
from .pricing import (
    amount_unit,
    convert,
    cost_of_increments,
    currency_of,
    display_unit,
    energy_sources,
    held,
    is_cost_meter,
    match_source,
    part_cost,
    price_unit,
    ratio_price,
)
from .together import for_entity
from .totals import UNLABELED_KEY, compare, group, period_bounds, usage_items
from .usage import counter_usage, is_power

_LOGGER = logging.getLogger(__name__)

KEY_PREFS = "energy_prefs"
KEY_COSTS = "cost_cache"
PREFS_SECONDS = 60
MAX_CACHE = 5000
# The price from a cost meter is its rise over the meter's across at least
# this long around the annotation (a meter that ticks every few minutes).
RATIO_MS = 60 * 60_000
# Unlabeled use is measured from a meter's history for periods up to this.
UNLABELED_MAX_MS = 93 * 86_400_000
_ERRORS = (HomeAssistantError, LookupError, ValueError, TypeError, AttributeError)


async def async_energy_prefs(hass: HomeAssistant) -> dict[str, Any] | None:
    """The Energy dashboard's preferences, as `energy/get_prefs` gives
    them, read from its manager (never written); None without Energy."""
    data = hass.data.setdefault(DOMAIN, {})
    cached = data.get(KEY_PREFS)
    if cached and _time.monotonic() - cached[0] < PREFS_SECONDS:
        return cached[1]
    prefs = None
    try:
        from homeassistant.components.energy.data import (  # noqa: PLC0415
            async_get_manager,
        )

        manager = await async_get_manager(hass)
        prefs = manager.data
    except (ImportError, *_ERRORS) as err:
        _LOGGER.debug("No Energy preferences: %s", err)
    data[KEY_PREFS] = (_time.monotonic(), prefs)
    return prefs


async def _async_points(hass, entity_id: str, start_ms: float, end_ms: float):
    return await _manager._async_points(  # noqa: SLF001
        hass,
        entity_id,
        _manager._dt(start_ms),
        _manager._dt(end_ms),  # noqa: SLF001
    )


def _device_lookup(hass: HomeAssistant):
    try:
        from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

        registry = er.async_get(hass)
    except _ERRORS:
        return lambda _e: None

    def device(entity_id: str) -> str | None:
        with contextlib.suppress(*_ERRORS):
            entry = registry.async_get(entity_id)
            found = getattr(entry, "device_id", None) if entry else None
            return found if isinstance(found, str) else None
        return None

    return device


class Pricer:
    """Prices for one read: the Energy sources, and the history of the
    price and cost entities they use, fetched once per window."""

    def __init__(self, hass: HomeAssistant, prefs: dict[str, Any] | None) -> None:
        self.hass = hass
        self.sources = energy_sources(prefs)
        self.signature = json.dumps(self.sources, sort_keys=True, default=str)
        config = getattr(hass, "config", None)
        currency = getattr(config, "currency", None)
        self.currency = currency if isinstance(currency, str) else "USD"
        self._device = _device_lookup(hass)
        self._series: dict[str, list[tuple[float, float, list]]] = {}
        self._matched: dict[str, dict[str, Any] | None] = {}

    def attributes(self, entity_id: str) -> dict[str, Any]:
        state = self.hass.states.get(entity_id)
        return dict(state.attributes) if state is not None else {}

    def source_for(self, entity_id: str) -> dict[str, Any] | None:
        if entity_id not in self._matched:
            self._matched[entity_id] = match_source(
                entity_id, self.sources, self.attributes, self._device
            )
        return self._matched[entity_id]

    def cost_source(self, entity_id: str) -> dict[str, Any] | None:
        """The source a cost meter totals the cost of, if any."""
        for source in self.sources:
            if source.get("cost_entity") == entity_id:
                return source
        return None

    async def series(self, entity_id: str, start_ms: float, end_ms: float) -> list:
        """An entity's history covering [start, end], from what was fetched
        already when it covers it."""
        for lo, hi, points in self._series.get(entity_id, []):
            if lo <= start_ms and end_ms <= hi:
                return points
        points = await _async_points(self.hass, entity_id, start_ms, end_ms)
        self._series.setdefault(entity_id, []).append((start_ms, end_ms, points))
        return points

    async def preload(self, start_ms: float, end_ms: float) -> None:
        """Fetch each price entity's (or cost and meter's) history over a
        window once, for pricing many annotations in it."""
        for source in self.sources:
            with contextlib.suppress(*_ERRORS):
                if source.get("price") is None and source.get("price_entity"):
                    await self.series(source["price_entity"], start_ms, end_ms)
                elif source.get("price") is None and source.get("cost_entity"):
                    for entity_id in (source["cost_entity"], source["meter"]):
                        await self.series(
                            entity_id, start_ms - RATIO_MS, end_ms + RATIO_MS
                        )

    async def price(
        self, source: dict[str, Any], start_ms: float, end_ms: float | None
    ) -> dict[str, Any] | None:
        """{price, per, currency, via} in force for a source at a time:
        fixed, the price entity's recorded state then, or a cost meter's
        rise over its meter's around then. None when none applies."""
        meter_attrs = self.attributes(source["meter"])
        if source.get("price") is not None:
            per = price_unit(source, None, meter_attrs)
            with contextlib.suppress(TypeError, ValueError):
                return {
                    "price": float(source["price"]),
                    "per": per,
                    "currency": self.currency,
                    "via": "fixed",
                }
            return None
        if source.get("price_entity"):
            entity_id = source["price_entity"]
            attrs = self.attributes(entity_id)
            points = await self.series(entity_id, start_ms - 1, start_ms)
            value = held(points, start_ms)
            per = price_unit(source, attrs, meter_attrs)
            if value is None or per is None:
                return None
            return {
                "price": value,
                "per": per,
                "currency": currency_of(attrs, self.currency),
                "via": "entity",
                "entity_id": entity_id,
            }
        if source.get("cost_entity"):
            end = end_ms if end_ms and end_ms > start_ms else start_ms
            pad = max(0.0, (RATIO_MS - (end - start_ms)) / 2)
            lo, hi = start_ms - pad, end + pad
            cost = await self.series(source["cost_entity"], lo, hi)
            meter = await self.series(source["meter"], lo, hi)
            value = ratio_price(meter, cost, lo, hi)
            if value is None:
                return None
            cost_attrs = self.attributes(source["cost_entity"])
            unit = str(cost_attrs.get("unit_of_measurement") or "")
            return {
                "price": value,
                "per": amount_unit(meter_attrs),
                "currency": unit if len(unit) == 3 else self.currency,
                "via": "cost_entity",
                "entity_id": source["cost_entity"],
            }
        return None

    async def part(
        self,
        entity_id: str,
        amount: float | None,
        start_ms: float,
        end_ms: float | None,
    ) -> dict[str, Any] | None:
        """What one entity's amount over a span cost: {cost, currency,
        source, kind, via, price, per}; None when no price applies."""
        if amount is None or amount <= 0:
            return None
        attrs = self.attributes(entity_id)
        if is_cost_meter(attrs):
            # A grid-cost meter: what it rose by is the cost.
            source = self.cost_source(entity_id)
            unit = str(attrs.get("unit_of_measurement") or "")
            return {
                "cost": round(amount, 4),
                "currency": unit if len(unit) == 3 else self.currency,
                "source": source["key"] if source else f"cost:{entity_id}",
                "kind": source["kind"] if source else None,
                "via": "cost_meter",
            }
        source = self.source_for(entity_id)
        if source is None:
            return None
        found = await self.price(source, start_ms, end_ms)
        if found is None:
            return None
        cost = part_cost(amount, amount_unit(attrs), found["price"], found["per"])
        if cost is None:
            return None
        return {
            "cost": round(cost, 4),
            "currency": found["currency"],
            "source": source["key"],
            "kind": source["kind"],
            "via": found["via"],
            "price": found["price"],
            "per": found["per"],
        }


def _parts(annotation: dict[str, Any]) -> list[tuple[str, float, float, float]]:
    """(entity id, amount, start, end) of each meter of a span that used
    something: its own amount (stored or estimated) over its own span."""
    if annotation.get("end") is None:
        return []
    out = []
    for entity_id in annotation.get("entity_ids") or []:
        seen = for_entity(annotation, entity_id)
        amount = seen.get("amount")
        if amount is None or amount <= 0:
            continue
        out.append((entity_id, amount, seen["start"], seen["end"]))
    return out


def total_cost(costs: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
    """An annotation's total over its meters: one cost per Energy source
    (a cost meter's when it has one, so the sauna's power, kWh meter and
    grid cost aren't counted three times; an unpaired cost meter beside a
    single metered source counts as its cost). None across currencies."""
    by_source: dict[str, dict[str, Any]] = {}
    others = {i["source"] for i in costs.values() if i["via"] != "cost_meter"}
    for item in costs.values():
        if item["source"].startswith("cost:") and len(others) == 1:
            # A cost meter not paired in the Energy dashboard, beside one
            # metered source: it is that source's cost, not a second one.
            item = {**item, "source": next(iter(others))}
        best = by_source.get(item["source"])
        rank = (item["via"] == "cost_meter", item["cost"])
        if best is None or rank > (best["via"] == "cost_meter", best["cost"]):
            by_source[item["source"]] = item
    currencies = {i["currency"] for i in by_source.values()}
    if len(currencies) != 1:
        return None
    return {
        "total": round(sum(i["cost"] for i in by_source.values()), 4),
        "currency": currencies.pop(),
    }


async def async_costs(
    hass: HomeAssistant,
    annotation: dict[str, Any],
    pricer: Pricer,
) -> dict[str, dict[str, Any]]:
    """Each meter's cost on an annotation, cached by its id, last change,
    amount and the Energy sources."""
    cache: dict[tuple, Any] = hass.data.setdefault(DOMAIN, {}).setdefault(KEY_COSTS, {})
    out = {}
    for entity_id, amount, start, end in _parts(annotation):
        key = (
            annotation["id"],
            annotation.get("updated"),
            entity_id,
            amount,
            pricer.signature,
        )
        if key not in cache:
            if len(cache) > MAX_CACHE:
                cache.clear()
            found = None
            with contextlib.suppress(*_ERRORS):
                found = await pricer.part(entity_id, amount, start, end)
            cache[key] = found
        if cache[key] is not None:
            out[entity_id] = cache[key]
    return out


async def async_with_costs(
    hass: HomeAssistant,
    annotations: list[dict[str, Any]],
    pricer: Pricer | None = None,
) -> list[dict[str, Any]]:
    """Annotations with `costs` ({entity_id: {cost, currency, …}}) and
    `cost` ({total, currency}) where a price applies. Not stored."""
    if not any(_parts(a) for a in annotations):
        return annotations
    if pricer is None:
        pricer = Pricer(hass, await async_energy_prefs(hass))
    if not pricer.sources and not any(
        is_cost_meter(pricer.attributes(e)) for a in annotations for e, *_ in _parts(a)
    ):
        return annotations
    spans = [a for a in annotations if _parts(a)]
    if len(spans) > 3:
        await pricer.preload(
            min(a["start"] for a in spans), max(a["end"] for a in spans)
        )
    out = []
    for annotation in annotations:
        costs = await async_costs(hass, annotation, pricer)
        if not costs:
            out.append(annotation)
            continue
        extra: dict[str, Any] = {"costs": costs}
        total = total_cost(costs)
        if total is not None:
            extra["cost"] = total
        out.append({**annotation, **extra})
    return out


async def async_price_items(
    hass: HomeAssistant, items: list[dict[str, Any]]
) -> list[dict[str, Any] | None]:
    """The cost of amounts not saved yet (the editor's parts, a tile's last
    change): each {entity_id, amount, start_ms, end_ms} → a cost or None."""
    pricer = Pricer(hass, await async_energy_prefs(hass))
    out: list[dict[str, Any] | None] = []
    for item in items:
        found = None
        with contextlib.suppress(*_ERRORS):
            found = await pricer.part(
                item["entity_id"],
                item.get("amount"),
                item["start_ms"],
                item.get("end_ms"),
            )
        out.append(found)
    return out


async def async_typical_cost(
    hass: HomeAssistant, entity_id: str, amount: float, pricer: Pricer
) -> dict[str, Any] | None:
    """What a typical amount costs at today's price, for the Library."""
    now = _time.time() * 1000
    with contextlib.suppress(*_ERRORS):
        return await pricer.part(entity_id, amount, now - 60_000, now)
    return None


# ── totals ────────────────────────────────────────────────────────────────


def _usage(pricer: Pricer, annotation: dict[str, Any]) -> list[dict[str, Any]]:
    costs = annotation.get("costs") or {}
    parts = []
    for entity_id, amount, _start, _end in _parts(annotation):
        attrs = pricer.attributes(entity_id)
        meter = is_cost_meter(attrs)
        if not (meter or is_power(attrs) or detect_mode(attrs) == "counter"):
            continue  # a temperature that moved is not use
        cost = costs.get(entity_id)
        source = pricer.source_for(entity_id)
        key = (
            cost["source"]
            if cost
            else source["key"]
            if source
            else f"entity:{entity_id}"
        )
        unit = amount_unit(attrs)
        shown = display_unit(unit)
        value = convert(amount, unit, shown) if shown != unit else amount
        parts.append(
            {
                "entity_id": entity_id,
                "key": key,
                "unit": "" if meter else shown,
                "amount": None if meter else value,
                "cost": cost["cost"] if cost else None,
                "currency": cost["currency"] if cost else None,
                "cost_meter": meter,
            }
        )
    others = {p["key"] for p in parts if not p["cost_meter"]}
    if len(others) == 1:
        # An unpaired cost meter beside one metered source is its cost.
        for part in parts:
            if part["key"].startswith("cost:"):
                part["key"] = next(iter(others))
    return usage_items(parts)


async def _async_period(
    hass: HomeAssistant,
    pricer: Pricer,
    start_ms: int,
    end_ms: int,
    label: str | None,
) -> list[dict[str, Any]]:
    store = _manager.get_store(hass)
    found = await hass.async_add_executor_job(
        lambda: store.list(start_ms=start_ms, end_ms=end_ms, label=label, limit=5000)
    )
    found = [a for a in found if start_ms <= a["start"] < end_ms]
    found = await _manager.async_with_estimates(hass, found, budget=400)
    return await async_with_costs(hass, found, pricer)


async def _async_unlabeled(
    hass: HomeAssistant,
    pricer: Pricer,
    annotations: list[dict[str, Any]],
    start_ms: int,
    end_ms: int,
) -> dict[str, Any] | None:
    """The meters' use the labels don't account for: each Energy source's
    meter (and each other meter annotated in the period) over the period,
    minus what its annotations used, all of them, one-offs included. Only
    cumulative meters, whose use over a period is two readings apart."""
    if end_ms - start_ms > UNLABELED_MAX_MS:
        return None
    labeled: dict[str, float] = {}
    labeled_cost: dict[str, float] = {}
    meters: dict[str, str] = {s["key"]: s["meter"] for s in pricer.sources}
    for annotation in annotations:
        for item in _usage(pricer, annotation):
            key = item["key"]
            if key.startswith("entity:"):
                meters.setdefault(key, key.split(":", 1)[1])
            if key not in meters:
                continue
            meter_unit = amount_unit(pricer.attributes(meters[key]))
            if item["amount"] is not None:
                value = convert(item["amount"], item["unit"], meter_unit)
                if value is not None:
                    labeled[key] = labeled.get(key, 0.0) + value
            if item["cost"] is not None:
                labeled_cost[key] = labeled_cost.get(key, 0.0) + item["cost"]
    row: dict[str, Any] = {
        "key": UNLABELED_KEY,
        "label": "Unlabeled",
        "unlabeled": True,
        "count": 0,
        "one_offs": 0,
        "amounts": {},
        "cost": None,
        "currency": None,
        "unpriced": 0,
        "entity_ids": [],
    }
    for key, meter in meters.items():
        attrs = pricer.attributes(meter)
        if not attrs or detect_mode(attrs) != "counter" or is_cost_meter(attrs):
            continue
        try:
            points = await pricer.series(meter, start_ms, end_ms)
        except _ERRORS:
            continue
        clean = [(t, v) for t, v in points if v is not None]
        used = counter_usage(clean, start_ms, end_ms) if clean else None
        if used is None:
            continue
        rest = max(0.0, used - labeled.get(key, 0.0))
        unit = amount_unit(attrs)
        shown = display_unit(unit)
        value = convert(rest, unit, shown) if shown != unit else rest
        if value is None:
            continue
        row["amounts"][shown] = row["amounts"].get(shown, 0.0) + value
        row["entity_ids"].append(meter)
        source = next((s for s in pricer.sources if s["key"] == key), None)
        cost = await _async_meter_cost(pricer, source, clean, start_ms, end_ms)
        if cost is None:
            if rest > 0:
                row["unpriced"] += 1
            continue
        money, currency = cost
        if row["currency"] in (None, currency):
            row["currency"] = currency
            row["cost"] = (row["cost"] or 0.0) + max(
                0.0, money - labeled_cost.get(key, 0.0)
            )
    return row if row["entity_ids"] else None


async def _async_meter_cost(
    pricer: Pricer,
    source: dict[str, Any] | None,
    points: list,
    start_ms: int,
    end_ms: int,
) -> tuple[float, str] | None:
    """What a source's meter cost over a period: each increase at the price
    in force then, or its cost meter's rise."""
    if source is None:
        return None
    meter_unit = amount_unit(pricer.attributes(source["meter"]))
    if source.get("price") is None and source.get("cost_entity"):
        cost = await pricer.series(source["cost_entity"], start_ms, end_ms)
        before, after = held(cost, start_ms), held(cost, end_ms)
        if before is None or after is None:
            return None
        attrs = pricer.attributes(source["cost_entity"])
        unit = str(attrs.get("unit_of_measurement") or "")
        return after - before, unit if len(unit) == 3 else pricer.currency
    if source.get("price") is None and source.get("price_entity"):
        await pricer.series(source["price_entity"], start_ms, end_ms)
    first = await pricer.price(source, start_ms, None)
    if first is None:
        return None
    factor = convert(1.0, meter_unit, first["per"])
    if factor is None:
        return None
    prices = (
        await pricer.series(source["price_entity"], start_ms, end_ms)
        if first["via"] == "entity"
        else None
    )

    def rate(ms: float) -> float | None:
        value = held(prices, ms) if prices is not None else first["price"]
        return None if value is None else value * factor

    found = cost_of_increments(points, rate, start_ms, end_ms)
    return None if found is None else (found[1], first["currency"])


async def async_totals(
    hass: HomeAssistant,
    period: str = "week",
    anchor_ms: int | None = None,
    start_ms: int | None = None,
    end_ms: int | None = None,
    include_one_offs: bool = True,
    label: str | None = None,
    unlabeled: bool = True,
) -> dict[str, Any]:
    """Totals per label for a day, week, month or custom period, beside the
    period before: count, amounts per unit, cost, and the change."""
    zone = _manager.dt_util.get_default_time_zone()
    as_dt = lambda ms: datetime.fromtimestamp(ms / 1000, zone)  # noqa: E731
    anchor = as_dt(anchor_ms) if anchor_ms is not None else _manager.dt_util.now()
    start, end, prev_start, prev_end = period_bounds(
        period,
        anchor,
        as_dt(start_ms) if start_ms is not None else None,
        as_dt(end_ms) if end_ms is not None else None,
    )
    ms = lambda d: int(d.timestamp() * 1000)  # noqa: E731
    window = (ms(start), ms(end))
    before = (ms(prev_start), ms(prev_end))
    pricer = Pricer(hass, await async_energy_prefs(hass))
    await pricer.preload(before[0], window[1])
    now_found = await _async_period(hass, pricer, *window, label)
    prev_found = await _async_period(hass, pricer, *before, label)
    usage = lambda a: _usage(pricer, a)  # noqa: E731
    current = group(now_found, usage, include_one_offs)
    previous = group(prev_found, usage, include_one_offs)
    if unlabeled and not label:
        for rows, found, span in (
            (current, now_found, window),
            (previous, prev_found, before),
        ):
            row = None
            with contextlib.suppress(*_ERRORS):
                row = await _async_unlabeled(hass, pricer, found, *span)
            if row is not None:
                rows[UNLABELED_KEY] = row
    return {
        "period": period,
        "start": window[0],
        "end": window[1],
        "previous_start": before[0],
        "previous_end": before[1],
        "include_one_offs": include_one_offs,
        "label": label,
        "currency": pricer.currency,
        "priced": bool(pricer.sources),
        "rows": compare(current, previous),
    }


def find_label(rows: list[dict[str, Any]], label: str) -> dict[str, Any] | None:
    key = label_key(label)
    return next((r for r in rows if r["key"] == key), None)
