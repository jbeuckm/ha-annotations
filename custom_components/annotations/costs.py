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
from .known import no_reading
from .model import label_key
from .pricing import (
    amount_unit,
    biggest_jump,
    convert,
    cost_of_increments,
    currency_of,
    display_unit,
    energy_sources,
    grid_fallback,
    held,
    increments,
    is_cost_meter,
    match_source,
    part_cost,
    price_unit,
    production_meters,
    ratio_price,
    source_meters,
    use_weighted_price,
)
from .specific import (
    device_kind,
    energy_tree,
    specificity,
)
from .specific import pick as pick_meter
from .together import for_entity
from .totals import UNLABELED_KEY, group, period_bounds, usage_items
from .totals import compare as compare_rows
from .usage import (
    EDGE_MS,
    counter_usage,
    covers,
    hour_aligned,
    is_power,
    power_energy,
)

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
# One increase this big a share of a meter's unlabeled use is pointed out.
JUMP_SHARE = 0.3
HOUR_MS = 3_600_000
# Why a meter has no cost, as `reason`.
UNMATCHED = "unmatched"  # not matched to an Energy source
NO_PRICE = "no_price"  # its source has no price configured
NO_PRICE_BEFORE = "no_price_before"  # before the price's history (`since`)
NO_PRICE_THEN = "no_price_then"  # nothing recorded to price it by then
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


async def _async_stat_sums(
    hass: HomeAssistant, stat_ids: list[str], start_ms: float, end_ms: float
) -> dict[str, list[tuple[float, float | None]]]:
    """Hourly long-term statistics' running sums over [start, end], as
    points at the end of each hour: a meter's or a cost's total then."""
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415
    from homeassistant.components.recorder.statistics import (  # noqa: PLC0415
        statistics_during_period,
    )

    rows = await get_instance(hass).async_add_executor_job(
        statistics_during_period,
        hass,
        _manager._dt(start_ms),  # noqa: SLF001
        _manager._dt(end_ms),  # noqa: SLF001
        set(stat_ids),
        "hour",
        None,
        {"sum"},
    )
    out: dict[str, list[tuple[float, float | None]]] = {}
    for stat_id, items in (rows or {}).items():
        points = []
        for row in items:
            begin = row.get("start")
            begin_ms = (
                begin.timestamp() * 1000
                if isinstance(begin, datetime)
                else float(begin) * 1000
            )
            points.append((begin_ms + HOUR_MS, row.get("sum")))
        out[stat_id] = points
    return out


def hour_use(
    points: list[tuple[float, float | None]], lo: float, hi: float
) -> tuple[float, float, float] | None:
    """A meter's use over [lo, hi) from hourly running sums (points at each
    hour's end): (amount, first hour's start, last hour's end), counting the
    hours whose middle is inside; None when it has none there."""
    used = 0.0
    first = last = None
    prev: float | None = None
    for end, total in sorted(points):
        if not isinstance(total, (int, float)):
            continue
        begin = end - HOUR_MS
        if prev is not None and lo <= begin + HOUR_MS / 2 < hi:
            used += max(0.0, total - prev)
            first = begin if first is None else first
            last = end
        prev = total
    return None if first is None else (used, first, last)


def history_sources(pricer: Pricer, key: str) -> list[dict[str, Any]]:
    """Other Energy sources of a meter's kind kept only as statistics (an
    import from a utility, "xcel:gas"): the same meter's history from
    before it was an entity. The Energy dashboard adds them up over time;
    so does Totals, where the entity has no readings."""
    source = next((s for s in pricer.sources if s["key"] == key), None)
    if source is None:
        return []
    return [
        s
        for s in pricer.sources
        if s["kind"] == source["kind"]
        and s["key"] != key
        and ":" in s["meter"]
        and "." not in s["meter"].split(":", 1)[0]
    ]


async def _async_history_use(
    hass: HomeAssistant,
    pricer: Pricer,
    key: str,
    unit: str,
    lo: float,
    hi: float,
) -> dict[str, Any] | None:
    """A meter's use over [lo, hi) from its history sources (see
    `history_sources`), and its cost from their cost statistics:
    {amount, cost, first, last}; None when they have nothing there."""
    found: dict[str, Any] | None = None
    for hist in history_sources(pricer, key):
        ids = [hist["meter"]] + ([hist["cost_entity"]] if hist["cost_entity"] else [])
        sums = await _async_stat_sums(hass, ids, lo - HOUR_MS, hi + HOUR_MS)
        use = hour_use(sums.get(hist["meter"], []), lo, hi)
        if use is None:
            continue
        amount = use[0]
        hist_unit = await _async_stat_unit(hass, hist["meter"])
        if hist_unit and unit and hist_unit != unit:
            amount = convert(amount, hist_unit, unit)
            if amount is None:
                continue
        money = None
        if hist["cost_entity"]:
            paid = hour_use(sums.get(hist["cost_entity"], []), lo, hi)
            money = paid[0] if paid else None
        if found is None:
            found = {"amount": 0.0, "cost": 0.0, "first": use[1], "last": use[2]}
        found["amount"] += amount
        found["cost"] = (
            None if money is None or found["cost"] is None else found["cost"] + money
        )
        found["first"] = min(found["first"], use[1])
        found["last"] = max(found["last"], use[2])
    return found


async def _async_stat_unit(hass: HomeAssistant, stat_id: str) -> str | None:
    """A statistic's unit, from the recorder's metadata."""
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415
    from homeassistant.components.recorder.statistics import (  # noqa: PLC0415
        get_metadata,
    )

    with contextlib.suppress(*_ERRORS, ImportError, RuntimeError, TypeError):
        meta = await get_instance(hass).async_add_executor_job(
            lambda: get_metadata(hass, statistic_ids={stat_id})
        )
        unit = (
            (meta or {})
            .get(stat_id, (None, {}))[1]
            .get("statistics_unit_of_measurement")
        )
        return unit if isinstance(unit, str) else None
    return None


async def _async_last_attributes(hass: HomeAssistant, entity_id: str) -> dict[str, Any]:
    """An entity's attributes as last known (`known.async_last_known`):
    its last recorded state's, else its statistics' metadata, else the
    entity registry. {} when nothing is known of it."""
    from .known import async_last_known  # noqa: PLC0415

    found = await async_last_known(hass, entity_id)
    return dict(found["attributes"]) if found else {}


def _energy_cost_sensor(hass: HomeAssistant, meter: str) -> str | None:
    """The cost sensor the Energy integration keeps for a meter priced by a
    price entity or a fixed price (its long-term statistics are the cost)."""
    data = (getattr(hass, "data", None) or {}).get("energy")
    found = (
        (data.get("cost_sensors") or {}).get(meter) if isinstance(data, dict) else None
    )
    return found if isinstance(found, str) else None


class Pricer:
    """Prices for one read: the Energy sources, and the history of the
    price and cost entities they use, fetched once per window."""

    def __init__(self, hass: HomeAssistant, prefs: dict[str, Any] | None) -> None:
        self.hass = hass
        self.sources = energy_sources(prefs)
        self.meters = source_meters(prefs)
        self.tree = energy_tree(prefs)
        self.production = production_meters(prefs)
        self.signature = json.dumps(
            [self.sources, sorted(self.tree["house"]), self.tree["devices"]],
            sort_keys=True,
            default=str,
        )
        config = getattr(hass, "config", None)
        currency = getattr(config, "currency", None)
        self.currency = currency if isinstance(currency, str) else "USD"
        self._device = _device_lookup(hass)
        self._series: dict[str, list[tuple[float, float, list]]] = {}
        self._matched: dict[str, dict[str, Any] | None] = {}
        self._first: dict[str, tuple[float, float] | None] = {}
        self._recalled: dict[str, dict[str, Any]] = {}
        self._specific: dict[str, dict[str, Any]] = {}

    def specific(self, entity_id: str) -> dict[str, Any]:
        """How specific a meter is (see `specific.specificity`)."""
        if entity_id not in self._specific:
            self._specific[entity_id] = specificity(
                entity_id,
                self.tree,
                self.attributes,
                self._device,
                cost_meter=is_cost_meter(self.attributes(entity_id)),
            )
        return self._specific[entity_id]

    def attributes(self, entity_id: str) -> dict[str, Any]:
        """An entity's attributes now, else as last recorded (see
        `recall`): a meter whose integration hasn't loaded yet after a
        restart still counts."""
        state = self.hass.states.get(entity_id)
        if not no_reading(state):
            return dict(state.attributes)
        live = dict(state.attributes) if state is not None else {}
        return {**live, **(self._recalled.get(entity_id) or {})}

    async def recall(self, entity_ids) -> None:
        """For entities with no state now (an integration still starting,
        or one that dropped out): their attributes as last recorded, else
        from their statistics' metadata, so their use isn't taken for none.
        Once per entity."""
        missing = {
            e
            for e in entity_ids
            if isinstance(e, str)
            and "." in e
            and e not in self._recalled
            and no_reading(self.hass.states.get(e))
        }
        for entity_id in sorted(missing):
            found: dict[str, Any] = {}
            with contextlib.suppress(*_ERRORS, ImportError, RuntimeError, TypeError):
                found = await _async_last_attributes(self.hass, entity_id)
            self._recalled[entity_id] = found

    def source_for(self, entity_id: str) -> dict[str, Any] | None:
        """The Energy source an entity's use is priced from; a power or
        energy sensor matched to none is priced at the grid's price."""
        if entity_id not in self._matched:
            found = match_source(entity_id, self.sources, self.attributes, self._device)
            if found is None:
                found = self._device_source(entity_id)
            if found is None:
                found = grid_fallback(
                    entity_id, self.sources, self.attributes(entity_id), self.meters
                )
            self._matched[entity_id] = found
        return self._matched[entity_id]

    def _device_source(self, entity_id: str) -> dict[str, Any] | None:
        """An Energy gas or water device's meter: priced at that source's
        price, where the units convert."""
        kind = device_kind(entity_id, self.tree, self.attributes, self._device)
        if kind is None:
            return None
        unit = amount_unit(self.attributes(entity_id))
        for source in self.sources:
            meter_unit = amount_unit(self.attributes(source["meter"]))
            if source["kind"] == kind and convert(1.0, unit, meter_unit) is not None:
                return {**source, "device_price": True}
        return None

    async def first_price(
        self, entity_id: str, after_ms: float
    ) -> tuple[float, float] | None:
        """(time, value) of a price entity's earliest recorded price, for a
        time before its history begins. None if it has none."""
        if entity_id not in self._first:
            now = _time.time() * 1000
            points = await self.series(entity_id, after_ms, max(now, after_ms + 1))
            self._first[entity_id] = next(
                ((t, v) for t, v in points if v is not None and t >= after_ms), None
            )
        return self._first[entity_id]

    async def stat_price(
        self, source: dict[str, Any], start_ms: float, end_ms: float | None
    ) -> dict[str, Any] | None:
        """The price over a span from the Energy cost statistics paired with
        the source (its stat_cost, or the cost sensor Energy keeps for it):
        their rise over the meter's statistics' rise, by the hour around
        the span. None without them or when the meter didn't move."""
        cost_id = source.get("cost_entity") or _energy_cost_sensor(
            self.hass, source["meter"]
        )
        if not cost_id:
            return None
        end = end_ms if end_ms and end_ms > start_ms else start_ms
        lo = start_ms // HOUR_MS * HOUR_MS
        hi = -(-end // HOUR_MS) * HOUR_MS
        if hi - lo < HOUR_MS:
            hi = lo + HOUR_MS
        try:
            sums = await _async_stat_sums(
                self.hass, [cost_id, source["meter"]], lo - HOUR_MS, hi + HOUR_MS
            )
        except (ImportError, *_ERRORS):
            return None
        value = ratio_price(
            sums.get(source["meter"]) or [], sums.get(cost_id) or [], lo, hi
        )
        if value is None:
            return None
        unit = str(self.attributes(cost_id).get("unit_of_measurement") or "")
        return {
            "price": value,
            "per": amount_unit(self.attributes(source["meter"])),
            "currency": unit if len(unit) == 3 else self.currency,
            "via": "cost_statistics",
            "entity_id": cost_id,
        }

    def is_usage(self, entity_id: str) -> bool:
        """A meter or power sensor, whose amount is something used (not a
        temperature that moved): one that could have a cost."""
        attrs = self.attributes(entity_id)
        return is_power(attrs) or detect_mode(attrs) == "counter"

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
            if per is None:
                return None
            found = {
                "price": value,
                "per": per,
                "currency": currency_of(attrs, self.currency),
                "via": "entity",
                "entity_id": entity_id,
            }
            if value is not None:
                return found
            # Before the price entity's history: the cost statistics then,
            # else its earliest price, marked as such.
            stat = await self.stat_price(source, start_ms, end_ms)
            if stat is not None:
                return stat
            first = await self.first_price(entity_id, start_ms)
            if first is None:
                return None
            return {**found, "price": first[1], "approx": "earliest", "since": first[0]}
        if source.get("cost_entity"):
            end = end_ms if end_ms and end_ms > start_ms else start_ms
            pad = max(0.0, (RATIO_MS - (end - start_ms)) / 2)
            lo, hi = start_ms - pad, end + pad
            cost = await self.series(source["cost_entity"], lo, hi)
            meter = await self.series(source["meter"], lo, hi)
            value = ratio_price(meter, cost, lo, hi)
            if value is None:
                return await self.stat_price(source, start_ms, end_ms)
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

    async def over_span(
        self,
        found: dict[str, Any],
        entity_id: str,
        attrs: dict[str, Any],
        start_ms: float,
        end_ms: float | None,
    ) -> dict[str, Any]:
        """A price entity's price over a span it changed during (time of
        use): each reading interval of the entity's use at the price in
        force then, as one price per unit. `found` (the price at the start)
        when it didn't change, or the entity's use can't be read."""
        if not end_ms or end_ms <= start_ms:
            return found
        prices = await self.series(
            found["entity_id"], start_ms - EDGE_MS, end_ms + EDGE_MS
        )
        if not any(start_ms < t < end_ms for t, _v in prices):
            return found
        points, _hourly = await _manager.async_span_points(
            self.hass, entity_id, attrs, start_ms, end_ms, self.series
        )
        clean = [(t, v) for t, v in points if v is not None]
        uses: list[tuple[float, float]] = []
        if detect_mode(attrs) == "counter":
            uses = increments(clean, start_ms, end_ms)
        elif is_power(attrs):
            # The energy between each change of price, priced at its start.
            cuts = sorted(
                {start_ms, end_ms} | {t for t, _v in prices if start_ms < t < end_ms}
            )
            for lo, hi in zip(cuts, cuts[1:], strict=False):
                energy = power_energy(points, lo, hi)
                if energy is not None:
                    uses.append((lo, energy["energy"]))
        value = use_weighted_price(prices, uses)
        return found if value is None else {**found, "price": value}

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
                "specific": self.specific(entity_id),
            }
        source = self.source_for(entity_id)
        if source is None:
            return None
        found = await self.price(source, start_ms, end_ms)
        if found is None:
            return None
        if found.get("via") == "entity" and not found.get("approx"):
            # History that can't be read leaves the price at the start.
            with contextlib.suppress(*_ERRORS, RuntimeError):
                found = await self.over_span(found, entity_id, attrs, start_ms, end_ms)
        cost = part_cost(amount, amount_unit(attrs), found["price"], found["per"])
        if cost is None:
            return None
        out = {
            "cost": round(cost, 4),
            "currency": found["currency"],
            "source": source["key"],
            "kind": source["kind"],
            "via": found["via"],
            "price": found["price"],
            "per": found["per"],
            "specific": self.specific(entity_id),
        }
        if entity_id == source["meter"]:
            out["source_meter"] = True
        if source.get("grid_price"):
            out["grid_price"] = True
        if found.get("approx"):
            out["approx"] = found["approx"]
            out["since"] = found["since"]
        return out

    async def reason(self, entity_id: str, start_ms: float) -> dict[str, Any]:
        """Why an amount has no cost: {reason: unmatched | no_price |
        no_price_before, since}."""
        source = self.source_for(entity_id)
        if source is None:
            return {"reason": UNMATCHED}
        if source.get("price") is None and source.get("price_entity"):
            first = await self.first_price(source["price_entity"], start_ms)
            if first is not None and first[0] > start_ms:
                return {"reason": NO_PRICE_BEFORE, "since": first[0]}
        if not (
            source.get("price") is not None
            or source.get("price_entity")
            or source.get("cost_entity")
        ):
            return {"reason": NO_PRICE}
        return {"reason": NO_PRICE_THEN}


def _parts(annotation: dict[str, Any]) -> list[tuple[str, float, float, float]]:
    """(entity id, amount, start, end) of each meter of a span that used
    something: its amount (stored or estimated) over the annotation's span."""
    if annotation.get("end") is None:
        return []
    out = []
    for entity_id in annotation.get("entity_ids") or []:
        amount = for_entity(annotation, entity_id).get("amount")
        if amount is None or amount <= 0:
            continue
        out.append((entity_id, amount, annotation["start"], annotation["end"]))
    return out


def _carrier(item: dict[str, Any]) -> str:
    """What a cost is the cost of: electricity, gas or water, else its
    source."""
    return item.get("kind") or item["source"]


def total_cost(
    costs: dict[str, dict[str, Any]], chosen: str | None = None
) -> dict[str, Any] | None:
    """An annotation's total over its meters, each energy carrier counted
    once, from the meter that prices it (`specific.rank`): the label's
    chosen meter, else the most specific (the EV charger, not grid import
    beside it), so an annotation on a device and on the whole house isn't
    counted twice. An unpaired cost meter beside a single metered carrier
    is that carrier's. {total, currency, priced_by: [entity ids]}; None
    across currencies."""
    by_carrier: dict[str, list[dict[str, Any]]] = {}
    others = {_carrier(i) for i in costs.values() if i["via"] != "cost_meter"}
    for entity_id, item in costs.items():
        carrier = _carrier(item)
        if item["source"].startswith("cost:") and len(others) == 1:
            # A cost meter not paired in the Energy dashboard, beside one
            # metered carrier: it is that carrier's cost, not a second one.
            carrier = next(iter(others))
        by_carrier.setdefault(carrier, []).append({**item, "entity_id": entity_id})
    picked = [pick_meter(items, chosen) for items in by_carrier.values()]
    currencies = {i["currency"] for i in picked}
    if len(currencies) != 1:
        return None
    return {
        "total": round(sum(i["cost"] for i in picked), 4),
        "currency": currencies.pop(),
        "priced_by": [i["entity_id"] for i in picked],
    }


async def async_costs(
    hass: HomeAssistant,
    annotation: dict[str, Any],
    pricer: Pricer,
) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """Each meter's cost on an annotation, and why there is none for those
    without: ({entity_id: cost}, {entity_id: reason}). Cached by its id,
    last change, amount and the Energy sources."""
    cache: dict[tuple, Any] = hass.data.setdefault(DOMAIN, {}).setdefault(KEY_COSTS, {})
    out, missing = {}, {}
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
            found: tuple[str, Any] = ("none", None)
            with contextlib.suppress(*_ERRORS):
                cost = await pricer.part(entity_id, amount, start, end)
                if cost is not None:
                    found = ("cost", cost)
                elif pricer.is_usage(entity_id):
                    found = ("reason", await pricer.reason(entity_id, start))
            cache[key] = found
        kind, value = cache[key]
        if kind == "cost":
            out[entity_id] = value
        elif kind == "reason":
            missing[entity_id] = value
    return out, missing


async def async_price_meters(hass: HomeAssistant) -> dict[str, str]:
    """Each label's chosen meter ("priced from", set in the Library), by
    label key; a label not in it is automatic. {} without a store."""
    try:
        store = _manager.get_store(hass)
    except (*_ERRORS, KeyError):
        return {}
    with contextlib.suppress(*_ERRORS, RuntimeError):
        return await hass.async_add_executor_job(store.price_meters)
    return {}


async def async_with_costs(
    hass: HomeAssistant,
    annotations: list[dict[str, Any]],
    pricer: Pricer | None = None,
) -> list[dict[str, Any]]:
    """Annotations with `costs` ({entity_id: {cost, currency, …}}), `cost`
    ({total, currency}) where a price applies, and `cost_missing`
    ({entity_id: {reason, since}}) for meters that used something with no
    price. Not stored."""
    if not any(_parts(a) for a in annotations):
        return annotations
    if pricer is None:
        pricer = Pricer(hass, await async_energy_prefs(hass))
    await pricer.recall({e for a in annotations for e, *_ in _parts(a)})
    if not pricer.sources and not any(
        is_cost_meter(pricer.attributes(e)) for a in annotations for e, *_ in _parts(a)
    ):
        return annotations
    spans = [a for a in annotations if _parts(a)]
    if len(spans) > 3:
        await pricer.preload(
            min(a["start"] for a in spans), max(a["end"] for a in spans)
        )
    chosen = await async_price_meters(hass)
    out = []
    for annotation in annotations:
        costs, missing = await async_costs(hass, annotation, pricer)
        extra: dict[str, Any] = {}
        if costs:
            total = total_cost(costs, chosen.get(label_key(annotation["label"])))
            counted = set(total["priced_by"]) if total else set(costs)
            extra["costs"] = {
                e: {**c, "counted": e in counted} for e, c in costs.items()
            }
            if total is not None:
                extra["cost"] = total
        if missing:
            extra["cost_missing"] = missing
        out.append({**annotation, **extra} if extra else annotation)
    return out


async def async_price_items(
    hass: HomeAssistant, items: list[dict[str, Any]], label: str | None = None
) -> dict[str, Any]:
    """The cost of amounts not saved yet (the editor's parts, a tile's last
    change): each {entity_id, amount, start_ms, end_ms} → a cost or None,
    in `costs`, and in `reasons` why there is none. `total` is what they
    cost together, by the same rule as a saved annotation (`total_cost`,
    with the label's chosen meter), and each cost says if it `counted`."""
    pricer = Pricer(hass, await async_energy_prefs(hass))
    costs: list[dict[str, Any] | None] = []
    reasons: list[dict[str, Any] | None] = []
    for item in items:
        found = reason = None
        with contextlib.suppress(*_ERRORS):
            found = await pricer.part(
                item["entity_id"],
                item.get("amount"),
                item["start_ms"],
                item.get("end_ms"),
            )
            if (
                found is None
                and (item.get("amount") or 0) > 0
                and pricer.is_usage(item["entity_id"])
            ):
                reason = await pricer.reason(item["entity_id"], item["start_ms"])
        costs.append(found)
        reasons.append(reason)
    by_entity = {
        item["entity_id"]: cost
        for item, cost in zip(items, costs, strict=True)
        if cost is not None
    }
    total = None
    if by_entity:
        chosen = (
            (await async_price_meters(hass)).get(label_key(label)) if label else None
        )
        total = total_cost(by_entity, chosen)
        counted = set(total["priced_by"]) if total else set(by_entity)
        costs = [
            None if cost is None else {**cost, "counted": item["entity_id"] in counted}
            for item, cost in zip(items, costs, strict=True)
        ]
    return {"costs": costs, "reasons": reasons, "total": total}


async def async_price_changes(
    hass: HomeAssistant, changes: list[dict[str, Any]]
) -> dict[str, Any] | None:
    """What some detected changes (a "What was that?" group) cost together,
    each priced as an annotation on its meters would be: {total, currency,
    priced} (how many had a price), or None when none had one."""
    pricer = Pricer(hass, await async_energy_prefs(hass))
    if not pricer.sources:
        return None
    total, currency, priced = 0.0, None, 0
    for change in changes:
        parts = change.get("parts") or [
            {
                "entity_id": change["entity_id"],
                "amount": change.get("amount"),
                "start_ms": change["start"],
                "end_ms": change["end"],
            }
        ]
        found: dict[str, dict[str, Any]] = {}
        for part in parts:
            with contextlib.suppress(*_ERRORS):
                cost = await pricer.part(
                    part["entity_id"],
                    abs(part.get("amount") or 0.0),
                    part.get("start_ms", change["start"]),
                    part.get("end_ms", change["end"]),
                )
                if cost is not None:
                    found[part["entity_id"]] = cost
        one = total_cost(found) if found else None
        if one is None or currency not in (None, one["currency"]):
            continue
        currency = one["currency"]
        total += one["total"]
        priced += 1
    if not priced:
        return None
    return {"total": round(total, 4), "currency": currency, "priced": priced}


async def async_typical_cost(
    hass: HomeAssistant, entity_id: str, amount: float, pricer: Pricer
) -> dict[str, Any] | None:
    """What a typical amount costs at today's price, for the Library."""
    now = _time.time() * 1000
    with contextlib.suppress(*_ERRORS):
        return await pricer.part(entity_id, amount, now - 60_000, now)
    return None


# ── totals ────────────────────────────────────────────────────────────────


def _usage(
    pricer: Pricer, annotation: dict[str, Any], chosen: dict[str, str] | None = None
) -> dict[str, list]:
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
            _carrier(cost)
            if cost and not cost["source"].startswith("cost:")
            else source["kind"]
            if source
            else cost["source"]
            if cost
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
                "source_meter": bool(source and source["meter"] == entity_id),
                "grid_price": bool(source and source.get("grid_price")),
                "specific": pricer.specific(entity_id),
            }
        )
    others = {p["key"] for p in parts if not p["cost_meter"]}
    if len(others) == 1:
        # An unpaired cost meter beside one metered carrier is its cost.
        for part in parts:
            if part["key"].startswith("cost:"):
                part["key"] = next(iter(others))
    return usage_items(parts, (chosen or {}).get(label_key(annotation["label"])))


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
    minus what its annotations used, all of them, one-offs included (per
    carrier: the source meter's amount, else a power sensor's). Only
    cumulative meters, whose use over a period is two readings apart.

    Priced where it can be: use before a price's history is left out of
    the cost, which is then a lower bound (`partial_since`). A single
    increase that is a large share of a meter's unlabeled use is listed in
    `jumps` ({entity_id, at, amount, unit}), to look at on the timeline."""
    if end_ms - start_ms > UNLABELED_MAX_MS:
        return None
    labeled: dict[str, float] = {}
    labeled_cost: dict[str, list[tuple[float, float]]] = {}
    by_kind = {s["kind"]: s["key"] for s in reversed(pricer.sources)}
    meters: dict[str, str] = {s["key"]: s["meter"] for s in pricer.sources}
    chosen = await async_price_meters(hass)
    for annotation in annotations:
        for item in _usage(pricer, annotation, chosen)["carriers"]:
            key = by_kind.get(item["key"], item["key"])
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
                labeled_cost.setdefault(key, []).append(
                    (annotation["start"], item["cost"])
                )
    row: dict[str, Any] = {
        "key": UNLABELED_KEY,
        "label": "Unlabeled",
        "unlabeled": True,
        "count": 0,
        "one_offs": 0,
        "amounts": {},
        "units": {},
        "cost": None,
        "currency": None,
        "unpriced": 0,
        "why": None,
        "partial_since": None,
        "jumps": [],
        "entity_ids": [],
        "hourly": False,
        # Each meter's whole use and cost over the period, labeled or not:
        # the Totals headline. Taken out of the row by `async_totals`.
        "meters": {},
    }
    await pricer.recall(meters.values())
    for key, meter in meters.items():
        attrs = pricer.attributes(meter)
        if not attrs or detect_mode(attrs) != "counter" or is_cost_meter(attrs):
            continue
        try:
            await _async_unlabeled_meter(
                hass,
                pricer,
                row,
                key,
                meter,
                attrs,
                labeled,
                labeled_cost,
                start_ms,
                end_ms,
            )
        except (*_ERRORS, ImportError, RuntimeError) as err:
            # One meter that can't be read doesn't hide the others.
            _LOGGER.debug("Unlabeled use of %s not measured: %s", meter, err)
    return row if row["entity_ids"] else None


async def _async_unlabeled_meter(
    hass: HomeAssistant,
    pricer: Pricer,
    row: dict[str, Any],
    key: str,
    meter: str,
    attrs: dict[str, Any],
    labeled: dict[str, float],
    labeled_cost: dict[str, list[tuple[float, float]]],
    start_ms: int,
    end_ms: int,
) -> None:
    """One meter's part of the Unlabeled row (see `_async_unlabeled`)."""
    # The shared measure's history, or hourly statistics before it
    # (from their first hour, if they begin inside the period).
    points, stats = await _manager.async_span_points(
        hass, meter, attrs, start_ms, end_ms, pricer.series, partial=True
    )
    clean = [(t, v) for t, v in points if v is not None]
    used = counter_usage(clean, start_ms, end_ms) if clean else None
    since = (
        None
        if used is None or covers(clean, start_ms)
        else min(t for t, _v in clean if t >= start_ms - EDGE_MS)
    )
    unit = amount_unit(attrs)
    # Before the entity's readings: its history kept as statistics by
    # another Energy source of its kind (a utility's import).
    history = None
    if used is None or since is not None:
        cut = end_ms if used is None else since
        with contextlib.suppress(*_ERRORS, ImportError, RuntimeError):
            history = await _async_history_use(hass, pricer, key, unit, start_ms, cut)
    if used is None and history is None:
        return
    gap = None
    if history is not None:
        cut = end_ms if used is None else since
        # Hours neither has: a lower bound, said as such.
        if cut - history["last"] > HOUR_MS:
            gap = [int(history["last"]), int(cut)]
        since = history["first"] if history["first"] - start_ms >= HOUR_MS else None
        stats = True
    live = used or 0.0
    used = live + (history["amount"] if history else 0.0)
    if stats and (since is not None or not hour_aligned(start_ms, end_ms)):
        row["hourly"] = True
    rest = max(0.0, used - labeled.get(key, 0.0))
    shown = display_unit(unit)
    value = convert(rest, unit, shown) if shown != unit else rest
    if value is None:
        return
    row["amounts"][meter] = value
    row["units"][meter] = shown
    row["entity_ids"].append(meter)
    whole = convert(used, unit, shown) if shown != unit else used
    source = next((s for s in pricer.sources if s["key"] == key), None)
    entry: dict[str, Any] = {
        "kind": meter_kind(source, attrs),
        "amount": whole,
        "unit": shown,
        "cost": None,
        "currency": None,
        "partial_since": None,
        # From hourly statistics: "≈ hourly".
        "hourly": bool(stats),
        # Readings begin inside the period: measured from then.
        "from_ms": None if since is None else int(since),
        # Hours with no readings at all, inside the period: [from, to].
        "gap": gap,
    }
    row["meters"][meter] = entry
    if since is not None or gap is not None:
        # A lower bound: not compared with the other period.
        row["short"] = True
    # An hour's statistics are no single jump.
    jump = None if stats or not clean else biggest_jump(clean, start_ms, end_ms)
    if jump is not None and rest > 0 and jump[1] > JUMP_SHARE * rest:
        size = convert(jump[1], unit, shown) if shown != unit else jump[1]
        row["jumps"].append(
            {"entity_id": meter, "at": int(jump[0]), "amount": size, "unit": shown}
        )
    lo = start_ms
    if history is not None:
        # The live meter's part is from its first reading on.
        lo = int(min(t for t, _v in clean)) if clean else end_ms
    cost = (
        await _async_meter_cost(pricer, source, clean, lo, end_ms)
        if clean and lo < end_ms
        else None
    )
    approx = None
    if (cost is None or cost[2] is not None) and live > 0:
        # Use before the price's history (all of it, or up to when the
        # price begins): priced as Compare prices it, from the Energy cost
        # statistics, else the earliest known price (marked ≈).
        upto = end_ms if cost is None else min(end_ms, int(cost[2]))
        head = counter_usage(clean, lo, upto) if upto > lo else 0.0
        with contextlib.suppress(*_ERRORS):
            found = await pricer.part(meter, head, lo, upto) if head else None
            if found is not None and (cost is None or found["currency"] == cost[1]):
                cost = (
                    found["cost"] + (cost[0] if cost else 0.0),
                    found["currency"],
                    None,
                )
                approx = found.get("approx")
    if history is not None:
        # The history's own cost statistics; without them its use is
        # priced as any use before a price's history (≈ earliest).
        paid = history["cost"]
        if paid is None and history["amount"] > 0:
            with contextlib.suppress(*_ERRORS):
                found = await pricer.part(
                    meter, history["amount"], start_ms, history["last"]
                )
                if found is not None:
                    paid = found["cost"]
                    approx = approx or found.get("approx")
        if paid is None and history["amount"] > 0:
            cost = (
                None
                if live <= 0
                else (
                    (cost or (0.0, pricer.currency, None))[0],
                    (cost or (0.0, pricer.currency, None))[1],
                    history["last"],
                )
            )
        elif paid is not None:
            base = cost or (0.0, pricer.currency, None)
            cost = (base[0] + paid, base[1], base[2])
    if cost is None:
        if rest > 0:
            row["unpriced"] += 1
            if row["why"] is None:
                row["why"] = (
                    await pricer.reason(meter, start_ms)
                    if source
                    else {"reason": UNMATCHED}
                )
        return
    money, currency, unpriced_before = cost
    entry.update(cost=money, currency=currency, partial_since=unpriced_before)
    if approx:
        entry["approx"] = approx
        row["approx"] = approx
    if unpriced_before is not None:
        row["partial_since"] = max(row["partial_since"] or 0, unpriced_before)
    # Only what the labels cost where the meter was priced too.
    spent = sum(
        c
        for t, c in labeled_cost.get(key, [])
        if unpriced_before is None or t >= unpriced_before
    )
    if row["currency"] in (None, currency):
        row["currency"] = currency
        row["cost"] = (row["cost"] or 0.0) + max(0.0, money - spent)


async def _async_meter_cost(
    pricer: Pricer,
    source: dict[str, Any] | None,
    points: list,
    start_ms: int,
    end_ms: int,
) -> tuple[float, str, float | None] | None:
    """What a source's meter cost over a period: each increase at the price
    in force then (from its cost statistics before a price entity's history
    begins), or its cost meter's rise. With `since`, the time before which
    use had no price and is left out (the cost is at least this)."""
    if source is None:
        return None
    meter_unit = amount_unit(pricer.attributes(source["meter"]))
    if source.get("price") is None and source.get("cost_entity"):
        cost = await pricer.series(source["cost_entity"], start_ms, end_ms)
        before = held(cost, start_ms - EDGE_MS)
        after = held(cost, end_ms + EDGE_MS)
        if before is None or after is None:
            found = await pricer.stat_price(source, start_ms, end_ms)
            used = counter_usage(points, start_ms, end_ms)
            if found is None or used is None:
                return None
            factor = convert(1.0, meter_unit, found["per"]) or 1.0
            return used * factor * found["price"], found["currency"], None
        attrs = pricer.attributes(source["cost_entity"])
        unit = str(attrs.get("unit_of_measurement") or "")
        return after - before, unit if len(unit) == 3 else pricer.currency, None
    if source.get("price") is not None:
        first = await pricer.price(source, start_ms, None)
        if first is None:
            return None
        factor = convert(1.0, meter_unit, first["per"])
        if factor is None:
            return None
        found = cost_of_increments(
            points, lambda _t: first["price"] * factor, start_ms, end_ms
        )
        return None if found is None else (found["cost"], first["currency"], None)
    if not source.get("price_entity"):
        return None
    entity_id = source["price_entity"]
    prices = await pricer.series(entity_id, start_ms, end_ms)
    attrs = pricer.attributes(entity_id)
    per = price_unit(source, attrs, pricer.attributes(source["meter"]))
    factor = convert(1.0, meter_unit, per) if per else None
    if factor is None:
        return None
    covered = held(prices, start_ms) is not None
    first = next((t for t, v in prices if v is not None), None)
    if not covered and first is None:
        # Its history begins after the period, if at all.
        found = await pricer.first_price(entity_id, start_ms)
        if found is None:
            return None
        first = found[0]
    head = 0.0
    currency = currency_of(attrs, pricer.currency)
    if not covered and first is not None and first > start_ms:
        # Before the price's history: the cost statistics over that part.
        upto = min(first, end_ms)
        stat = await pricer.stat_price(source, start_ms, upto)
        used = counter_usage(points, start_ms, upto) if stat else None
        if stat is not None and used is not None:
            head = used * (convert(1.0, meter_unit, stat["per"]) or 1.0) * stat["price"]
            covered = True

    def rate(ms: float) -> float | None:
        value = held(prices, ms)
        if value is None and covered and first is not None and ms <= first:
            return 0.0  # priced by the statistics above
        return None if value is None else value * factor

    found = cost_of_increments(points, rate, start_ms, end_ms)
    if found is None:
        # Nothing priced: at least what the statistics gave, from nothing.
        return head, currency, None if covered else first
    since = first if found["unpriced"] > 0 else None
    return found["cost"] + head, currency, since


async def async_totals(
    hass: HomeAssistant,
    period: str = "week",
    anchor_ms: int | None = None,
    start_ms: int | None = None,
    end_ms: int | None = None,
    include_one_offs: bool = True,
    label: str | None = None,
    unlabeled: bool = True,
    compare: str = "previous",
    now_ms: int | None = None,
) -> dict[str, Any]:
    """Totals per label for a day, week, month or custom period, beside the
    period before: count, amounts per unit, cost, and the change.

    `compare` is "previous" (the whole period before) or "elapsed": for a
    period in progress, only as much of the period before as has passed of
    this one ("so far vs the same point last week"). A period that is over
    is compared whole either way."""
    if compare not in COMPARE:
        raise ValueError(f"Unknown comparison: {compare}")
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
    now = now_ms if now_ms is not None else ms(_manager.dt_util.now())
    so_far = compare == "elapsed" and window[0] < now < window[1]
    if so_far:
        # As far into the period before by the wall clock as this one has
        # got, not by elapsed hours: a month before holding a change of
        # clocks (a 25-hour day) still ends at the same time of day.
        wall = lambda d: d.astimezone(zone).replace(tzinfo=None)  # noqa: E731
        same = wall(prev_start) + (wall(as_dt(now)) - wall(start))
        before = (before[0], min(before[1], ms(same.replace(tzinfo=zone))))
    pricer = Pricer(hass, await async_energy_prefs(hass))
    await pricer.preload(before[0], window[1])
    now_found = await _async_period(hass, pricer, *window, label)
    prev_found = await _async_period(hass, pricer, *before, label)
    chosen = await async_price_meters(hass)
    usage = lambda a: _usage(pricer, a, chosen)  # noqa: E731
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
    meters = headline(
        (current.get(UNLABELED_KEY) or {}).pop("meters", None) or {},
        (previous.get(UNLABELED_KEY) or {}).pop("meters", None) or {},
    )
    weather = None
    if not label:
        weather = await _async_totals_weather(hass, pricer, meters, window, before)
    return {
        "period": period,
        "start": window[0],
        "end": window[1],
        "previous_start": before[0],
        "previous_end": before[1],
        "compare": compare,
        "so_far": so_far,
        "include_one_offs": include_one_offs,
        "label": label,
        "currency": pricer.currency,
        "units": _units(current, previous),
        "priced": bool(pricer.sources),
        "rows": compare_rows(current, previous),
        "meters": meters,
        "weather": weather,
    }


async def _async_totals_weather(
    hass: HomeAssistant,
    pricer: Pricer,
    meters: list[dict[str, Any]],
    window: tuple[int, int],
    before: tuple[int, int],
) -> dict[str, Any] | None:
    """Degree-days this period and the last, and each heating or cooling
    meter's whole use per degree-day (see `weather.async_weather`)."""
    from .weather import async_weather  # noqa: PLC0415

    found = [
        {
            "entity_id": m["entity_id"],
            "kind": m["kind"],
            "unit": m["unit"],
            "now": (m["now"] or {}).get("amount"),
            "then": (m["previous"] or {}).get("amount"),
        }
        for m in meters
        if m["entity_id"] not in pricer.production
    ]
    names = {
        m["entity_id"]: str(
            pricer.attributes(m["entity_id"]).get("friendly_name") or m["entity_id"]
        )
        for m in meters
    }
    try:
        return await async_weather(hass, window, before, found, names)
    except (*_ERRORS, ImportError, RuntimeError) as err:
        _LOGGER.debug("No weather for Totals: %s", err)
        return None


COMPARE = ("previous", "elapsed")

# Meter kinds by device class, where the Energy dashboard doesn't say.
_KIND_BY_CLASS = {"energy": "electricity", "gas": "gas", "water": "water"}


def meter_kind(source: dict[str, Any] | None, attributes: dict[str, Any]) -> str | None:
    """ "electricity", "gas" or "water": the Energy source's kind, else the
    meter's device class; None for anything else."""
    if source is not None and source.get("kind"):
        return source["kind"]
    return _KIND_BY_CLASS.get(str(attributes.get("device_class") or ""))


def headline(
    now: dict[str, dict[str, Any]], before: dict[str, dict[str, Any]]
) -> list[dict[str, Any]]:
    """Each meter's whole use and cost this period and the one before (to
    the same point when compared so far), labeled or not: the Totals
    headline, "This week so far $X vs last week, same time $Y". Meters
    of a kind in the order electricity, gas, water, then the rest."""
    order = {"electricity": 0, "gas": 1, "water": 2}
    out = []
    for meter in list(now) + [m for m in before if m not in now]:
        a, b = now.get(meter), before.get(meter)
        first = a or b or {}

        def figures(f: dict[str, Any] | None) -> dict[str, Any] | None:
            if f is None:
                return None
            return {
                "amount": round(f["amount"], 3),
                # Not to the cent: the headline adds the meters up, and a
                # sum of cent-rounded parts is off the rounded whole.
                "cost": None if f.get("cost") is None else round(f["cost"], 4),
                "currency": f.get("currency"),
                "partial_since": f.get("partial_since"),
                "hourly": bool(f.get("hourly")),
                "from_ms": f.get("from_ms"),
                "approx": f.get("approx"),
                "gap": f.get("gap"),
            }

        out.append(
            {
                "entity_id": meter,
                "kind": first.get("kind"),
                "unit": first.get("unit", ""),
                "now": figures(a),
                "previous": figures(b),
            }
        )
    out.sort(key=lambda m: (order.get(m["kind"] or "", 3), m["entity_id"]))
    return out


def _units(*groups: dict[str, dict[str, Any]]) -> dict[str, str]:
    """Each meter's unit in the rows: {entity_id: unit}."""
    out: dict[str, str] = {}
    for rows in groups:
        for row in rows.values():
            out.update(row.get("units") or {})
    return out


def find_label(rows: list[dict[str, Any]], label: str) -> dict[str, Any] | None:
    key = label_key(label)
    return next((r for r in rows if r["key"] == key), None)
