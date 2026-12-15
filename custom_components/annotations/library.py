"""The library of known changes: what each label looks like on each entity,
learned from your annotations, and suggestions for what a new change was.

A known change is a label on an entity with its examples summarised: how
many, the typical amount and length, and the usual time of day. Suggestions
combine your own examples (nearest neighbours) with the starter library for
common meters. Labels you tell it to forget are never suggested. Pure.
"""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from statistics import median
from typing import Any

from .guesses import reason as guess_reason
from .model import first_spelling, label_key, learnable
from .priors import confident_own, family, rank, starter_guesses, starters_for
from .suggest import rank_labels
from .together import for_entity, known_groups, no_change, starter_groups_for

_PARTS = (
    (0, 5, "nights"),
    (5, 12, "mornings"),
    (12, 17, "afternoons"),
    (17, 22, "evenings"),
    (22, 24, "nights"),
)


def forget_key(entity_id: str, label: str) -> str:
    return f"{entity_id}|{label_key(label)}"


def _quartiles(values: list[float]) -> dict[str, float] | None:
    if not values:
        return None
    values = sorted(values)

    def at(fraction: float) -> float:
        index = fraction * (len(values) - 1)
        lo = int(index)
        hi = min(lo + 1, len(values) - 1)
        return values[lo] + (values[hi] - values[lo]) * (index - lo)

    return {
        "low": round(at(0.25), 3),
        "median": round(median(values), 3),
        "high": round(at(0.75), 3),
    }


def _when(starts: list[float], zone) -> str:
    """Usual part of day: the parts holding at least 30% of the examples."""
    counts: dict[str, int] = defaultdict(int)
    for ms in starts:
        hour = datetime.fromtimestamp(ms / 1000, zone).hour
        for lo, hi, name in _PARTS:
            if lo <= hour < hi:
                counts[name] += 1
    if not starts:
        return ""
    usual = [
        name
        for name in ("mornings", "afternoons", "evenings", "nights")
        if counts[name] >= 0.3 * len(starts)
    ]
    if not usual or len(usual) >= 3:
        return "any time"
    return " and ".join(usual)


def _power_unit(attributes: dict[str, Any]) -> str:
    unit = str(attributes.get("unit_of_measurement") or "")
    return unit if unit.lower() in ("w", "kw") else ""


def _energy_range(stats: dict[str, float] | None, power_unit: str) -> str:
    """A power sensor's amounts (W·h or kW·h) as energy in kWh."""
    if not stats:
        return ""
    factor = 1 / 1000 if power_unit.lower() == "w" else 1.0
    lo, hi = stats["low"] * factor, stats["high"] * factor
    fmt = lambda v: f"{v:.1f}" if abs(v) >= 1 else f"{v:.2f}"  # noqa: E731
    return f"{fmt(lo) if fmt(lo) == fmt(hi) else f'{fmt(lo)}–{fmt(hi)}'} kWh"


def _unit(attributes: dict[str, Any]) -> str:
    """Display unit for amounts: on a power sensor they are energy (W → Wh)."""
    unit = str(attributes.get("unit_of_measurement") or "")
    return unit + "h" if unit.lower() in ("w", "kw") else unit


def _range(stats: dict[str, float] | None, unit: str) -> str:
    if not stats:
        return ""
    lo, hi = stats["low"], stats["high"]
    fmt = lambda v: f"{round(v):,}" if abs(v) >= 10 else f"{v:.2g}"  # noqa: E731
    text = fmt(lo) if fmt(lo) == fmt(hi) else f"{fmt(lo)}–{fmt(hi)}"
    return f"{text} {unit}".strip()


def _length_range(stats: dict[str, float] | None) -> str:
    """A length in minutes as "14 min", "16 h" or "3 days": in the unit its
    longer end reads in."""
    if not stats:
        return ""
    high = stats["high"]
    if high < 60:
        return _range(stats, "min")
    if high < 24 * 60:
        return _range({k: v / 60 for k, v in stats.items()}, "h")
    days = {k: v / (24 * 60) for k, v in stats.items()}
    text = _range(days, "")
    return f"{text} {'day' if text == '1' else 'days'}"


def _draw_range(stats: dict[str, float] | None, unit: str) -> str:
    """Power draw, in kW once it reaches 1000 W."""
    if not stats:
        return ""
    if unit.lower() == "w" and stats["low"] >= 1000:
        stats = {k: v / 1000 for k, v in stats.items()}
        unit = "kW"
    lo, hi = stats["low"], stats["high"]
    fmt = lambda v: f"{round(v):,}" if abs(v) >= 100 else f"{v:.2g}"  # noqa: E731
    return f"{fmt(lo) if fmt(lo) == fmt(hi) else f'{fmt(lo)}–{fmt(hi)}'} {unit}"


def summarize(
    entries: list[dict[str, Any]], zone, unit: str = "", power_unit: str = ""
) -> dict[str, Any]:
    """Signature of one known change from its examples. On a power sensor
    (`power_unit` W or kW) it is described by its draw, not its energy."""
    amounts = [abs(e["amount"]) for e in entries if e.get("amount") is not None]
    minutes = [
        (e["end"] - e["start"]) / 60_000 for e in entries if e.get("end") is not None
    ]
    amount = _quartiles(amounts)
    length = _quartiles(minutes)
    draw = None
    if power_unit:
        draw = _quartiles(
            [
                abs(e["amount"]) / ((e["end"] - e["start"]) / 3_600_000)
                for e in entries
                if e.get("amount") is not None
                and e.get("end") is not None
                and e["end"] > e["start"]
            ]
        )
    when = _when([e["start"] for e in entries], zone)
    size = _draw_range(draw, power_unit) if draw else _range(amount, unit)
    if draw and amount:
        # A power sensor: how hard it draws, and the energy it used.
        size = f"{size} · {_energy_range(amount, power_unit)}"
    parts = [size, _length_range(length), when]
    return {
        "count": len(entries),
        "amount": amount,
        "draw": draw,
        "minutes": length,
        "when": when,
        "typical": ", ".join(p for p in parts if p),
        "last": max(e["start"] for e in entries),
        "examples": [e["id"] for e in sorted(entries, key=lambda e: -e["start"])[:10]],
    }


def build_library(
    annotations: list[dict[str, Any]],
    states: dict[str, dict[str, Any]],
    zone,
    forgotten: set[str],
    modes: dict[str, str] | None = None,
    min_power: dict[str, float] | None = None,
) -> dict[str, Any]:
    """Known changes, grouped by entity then label, most examples first;
    plus the starter library for the kinds of meter you have. Each known
    change says whether it prompts ("ask") or is only suggested
    ("suggest"); `min_power` is each power sensor's minimum in W."""
    groups: dict[tuple[str, str], list[dict]] = defaultdict(list)
    for annotation in learnable(annotations):
        for entity_id in annotation["entity_ids"]:
            if no_change(annotation, entity_id):
                continue  # ticked, but this meter didn't change
            key = (entity_id, label_key(annotation["label"]))
            groups[key].append(for_entity(annotation, entity_id))
    known = []
    for (entity_id, key), entries in groups.items():
        attrs = states.get(entity_id, {})
        item = {
            "entity_id": entity_id,
            # One known change whatever the case, shown as first written.
            "label": first_spelling(entries),
            "forgotten": forget_key(entity_id, key) in forgotten,
            **summarize(entries, zone, _unit(attrs), _power_unit(attrs)),
        }
        default = default_mode(item, attrs, (min_power or {}).get(entity_id))
        item["prompt_default"] = default
        item["prompt"] = (modes or {}).get(forget_key(entity_id, key), default)
        known.append(item)
    known.sort(key=lambda k: (k["entity_id"], -k["count"], label_key(k["label"])))
    families = {
        fam[0] for attrs in states.values() if (fam := family(attrs)) is not None
    }
    return {
        "known": known,
        "starters": starters_for(families),
        "together": known_groups(annotations, states, forgotten),
        "starters_together": starter_groups_for(families),
    }


def draw_watts(known: dict[str, Any], attributes: dict[str, Any]) -> float | None:
    """A known change's typical draw in W, on a power sensor."""
    unit = _power_unit(attributes)
    draw = known.get("draw")
    if not unit or not draw:
        return None
    return draw["median"] * (1000.0 if unit.lower() == "kw" else 1.0)


def default_mode(
    known: dict[str, Any], attributes: dict[str, Any], min_watts: float | None
) -> str:
    """Appliances smaller than the sensor's minimum (a fridge) are only
    suggested by default: they come and go all day. Others prompt."""
    watts = draw_watts(known, attributes)
    if watts is not None and min_watts and watts < min_watts:
        return "suggest"
    return "ask"


# Your own known change is only suggested when it is at least this alike.
MIN_CONFIDENCE = 0.05


def suggest(
    change: dict[str, Any],
    entity_id: str,
    examples: list[dict[str, Any]],
    attributes: dict[str, Any],
    zone,
    forgotten: set[str],
    limit: int = 3,
    starters: bool = True,
) -> list[dict[str, Any]]:
    """What `change` ({start, end, amount}) most looks like on `entity_id`:
    [{label, confidence, source: "yours" | "typical", why, examples}].
    With `starters` off, only your own labels. A change of nothing (a flat
    span) looks like nothing: no guesses at all."""
    examples = learnable(examples)
    amount = change.get("amount")
    if amount is not None and abs(amount) < 1e-9:
        return []
    usable = [
        for_entity(e, entity_id)
        for e in examples
        if entity_id in e.get("entity_ids", [entity_id])
        and forget_key(entity_id, e["label"]) not in forgotten
        and not no_change(e, entity_id)
    ]
    unit = _unit(attributes)
    by_label: dict[str, list[dict]] = defaultdict(list)
    for e in usable:
        by_label[label_key(e["label"])].append(e)
    out: list[dict[str, Any]] = []
    power = bool(_power_unit(attributes))
    for item in rank_labels(
        _by_draw(change) if power else change,
        [_by_draw(e) for e in usable] if power else usable,
        zone,
        limit=limit,
    ):
        if item["confidence"] < MIN_CONFIDENCE:
            continue  # nothing like it; a starter guess says more
        entries = by_label[label_key(item["label"])]
        signature = summarize(entries, zone, unit, _power_unit(attributes))
        count = len(entries)
        noun = item["label"] if count == 1 else f"{item['label']} ×{count}"
        why = f"like your {noun}"
        if signature["typical"]:
            why += f" (usually {signature['typical']})"
        label = first_spelling(entries)
        out.append(
            {
                **item,
                "label": label,
                "source": "yours",
                "why": why,
                "reason": guess_reason(
                    label,
                    count,
                    _typical(signature, unit, attributes),
                    signature["when"],
                ),
                "count": count,
            }
        )
    have = {label_key(s["label"]) for s in out} | set(by_label)
    for guess in starter_guesses(change, attributes) if starters else []:
        if label_key(guess["label"]) in have:
            continue
        if forget_key(entity_id, guess["label"]) in forgotten:
            continue
        out.append({**guess, "examples": []})
    return rank(out)[:limit]


def _typical(signature: dict[str, Any], unit: str, attributes: dict[str, Any]) -> str:
    """A known change's typical size in one figure: "15 ft³", "5.5 kW"."""
    draw, amount = signature.get("draw"), signature.get("amount")
    if draw:
        median = draw["median"]
        return _draw_range({"low": median, "high": median}, _power_unit(attributes))
    if amount:
        median = amount["median"]
        return _range({"low": median, "high": median}, unit)
    return ""


def _by_draw(change: dict[str, Any]) -> dict[str, Any]:
    """On a power sensor, compare how hard something draws (W), not its
    energy: a long 0.5 kW run can hold as many Wh as a short 6 kW sauna."""
    amount, start, end = change.get("amount"), change["start"], change.get("end")
    if amount is None or end is None or end <= start:
        return {**change, "amount": None}
    return {**change, "amount": amount / ((end - start) / 3_600_000)}


def without_starters(
    suggestions: list[dict[str, Any]], starters: bool
) -> list[dict[str, Any]]:
    """The guesses to show anywhere (timeline, editor, "What was that?",
    notifications, voice): one of your own labels only once it is learned
    (at least 3 examples, matching with at least 0.6 confidence), and
    starter guesses only when they are turned on."""
    return [
        s
        for s in suggestions
        if (s.get("source") == "typical" and starters)
        or (s.get("source") == "yours" and confident_own(s))
    ]
