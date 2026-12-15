"""Changes together: several meters changing at once, like a shower using
water and gas, or a dishwasher filling with water and heating on power.

Changes on different entities belong together when they start within a few
minutes of each other. Each group keeps one part per entity; later changes
on the same entity inside the group's span (a dishwasher's further fills)
are added to that part. A shower during a dishwasher run stays separate,
because its water and gas start together and not with the dishwasher.

The library learns each label that was annotated on several entities as one
known change across them, and suggests labels for a group from it, from the
single-entity known changes of each part, and from starter combinations.
Pure, no Home Assistant imports.
"""

from __future__ import annotations

import math
from collections import defaultdict
from statistics import median
from typing import Any

from .model import first_spelling, label_key, learnable
from .priors import PRIOR_CAP, _away, describe_starter, family, part_value, rank

LAG_MS = 4 * 60_000  # Starts this close belong together.

# label → {family: (low, high, min minutes, max minutes)}; ranges as in
# priors.STARTERS (gas ft³, water gal, electricity average kW above base).
STARTER_GROUPS: dict[str, dict[str, tuple[float, float, float, float]]] = {
    "shower": {"water": (10, 30, 5, 20), "gas": (4, 25, 5, 40)},
    "bath": {"water": (25, 55, 6, 25), "gas": (12, 45, 10, 60)},
    "dishwasher": {"water": (2, 8, 1, 150), "electricity": (0.8, 2.0, 15, 160)},
    "washing machine": {"water": (10, 40, 2, 70), "electricity": (0.2, 1.0, 20, 80)},
}
_NAMES = {"gas": "gas", "water": "water", "electricity": "power"}


# ── grouping ──────────────────────────────────────────────────────────────


def _amount(change: dict[str, Any]) -> float | None:
    value = change.get("amount", change.get("change"))
    return None if value is None else float(value)


def group_changes(
    by_entity: dict[str, list[dict[str, Any]]], lag_ms: float = LAG_MS
) -> tuple[list[dict[str, Any]], list[tuple[str, dict[str, Any]]]]:
    """Group changes ({start_ms, end_ms, amount|change, kind}) from several
    entities. Returns (groups, singles): each group is {start_ms, end_ms,
    kind: "together", amount, parts: [{entity_id, start_ms, end_ms, amount,
    kind, pieces, lag_ms}]} with parts in start order; singles are the
    (entity_id, change) pairs that changed alone.

    A change with `runs` (pauses inside it) is split into its runs when a
    later run starts together with a change on another entity: a shower
    taken during a dishwasher's fills is one water change on the meter, but
    its own run starts with the gas."""
    items, origin = _split(by_entity, lag_ms)
    # Pairs on different entities that start together, closest first.
    links = sorted(
        (abs(a[1]["start_ms"] - b[1]["start_ms"]), i, j)
        for i, a in enumerate(items)
        for j, b in enumerate(items)
        if i < j
        and a[0] != b[0]
        and abs(a[1]["start_ms"] - b[1]["start_ms"]) <= lag_ms
        # Only usage (meters, appliances on a power sensor) goes together: a
        # room warming up as the dryer starts is not part of the dryer.
        and "amount" in a[1]
        and "amount" in b[1]
    )
    owner = list(range(len(items)))

    def root(i: int) -> int:
        while owner[i] != i:
            owner[i] = owner[owner[i]]
            i = owner[i]
        return i

    members: dict[int, set[int]] = {i: {i} for i in range(len(items))}
    for _, i, j in links:
        ri, rj = root(i), root(j)
        if ri == rj:
            continue
        entities_i = {items[k][0] for k in members[ri]}
        entities_j = {items[k][0] for k in members[rj]}
        if entities_i & entities_j:
            continue  # one change per entity starts a group
        owner[rj] = ri
        members[ri] |= members.pop(rj)

    groups = [m for m in members.values() if len(m) > 1]
    grouped = set().union(*groups) if groups else set()
    built = []
    for m in groups:
        parts = {}
        for k in m:
            entity_id, change = items[k]
            parts[entity_id] = {
                "entity_id": entity_id,
                "start_ms": change["start_ms"],
                "end_ms": change["end_ms"],
                "amount": _amount(change),
                "kind": change.get("kind"),
                "pieces": 1,
            }
        built.append(parts)

    # Further changes on a group's entity inside its span join that part.
    singles: list[tuple[str, dict[str, Any]]] = []
    left: list[int] = []
    for k, (entity_id, change) in enumerate(items):
        if k in grouped:
            continue
        home = None
        for parts in built:
            if entity_id not in parts:
                continue
            start = min(p["start_ms"] for p in parts.values())
            end = max(p["end_ms"] for p in parts.values())
            if start <= change["start_ms"] and change["end_ms"] <= end:
                home = parts
                break
        if home is None:
            singles.append((entity_id, change))
            left.append(k)
            continue
        part = home[entity_id]
        part["start_ms"] = min(part["start_ms"], change["start_ms"])
        part["end_ms"] = max(part["end_ms"], change["end_ms"])
        if part["amount"] is not None and _amount(change) is not None:
            part["amount"] += _amount(change)
        part["pieces"] += 1

    out = []
    for parts in built:
        ordered = sorted(parts.values(), key=lambda p: (p["start_ms"], p["entity_id"]))
        start = ordered[0]["start_ms"]
        for part in ordered:
            part["lag_ms"] = part["start_ms"] - start
        out.append(
            {
                "start_ms": start,
                "end_ms": max(p["end_ms"] for p in ordered),
                "kind": "together",
                "amount": ordered[0]["amount"],
                "parts": ordered,
            }
        )
    out.sort(key=lambda g: g["start_ms"])
    return out, _rejoin(items, origin, left)


def _split(
    by_entity: dict[str, list[dict[str, Any]]], lag_ms: float
) -> tuple[list[tuple[str, dict[str, Any]]], list[tuple[int, int] | None]]:
    """Items to group, and for each the (change, run index) it was split
    from, or None when it is a whole change."""
    starts = [
        (entity_id, run["start_ms"])
        for entity_id, changes in by_entity.items()
        for change in changes
        for run in [change, *change.get("runs", [])]
    ]
    items: list[tuple[str, dict[str, Any]]] = []
    origin: list[tuple[int, int] | None] = []
    n = 0
    for entity_id, changes in by_entity.items():
        for change in changes:
            n += 1
            runs = change.get("runs") or []
            split = any(
                other != entity_id and abs(run["start_ms"] - t) <= lag_ms
                for run in runs[1:]
                for other, t in starts
            )
            if not split:
                items.append((entity_id, change))
                origin.append(None)
                continue
            for r, run in enumerate(runs):
                items.append((entity_id, {**run, "kind": change.get("kind")}))
                origin.append((n, r))
    return items, origin


def _rejoin(
    items: list[tuple[str, dict[str, Any]]],
    origin: list[tuple[int, int] | None],
    left: list[int],
) -> list[tuple[str, dict[str, Any]]]:
    """Singles, with the left-over runs of a split change that follow each
    other joined back into one change."""
    out: list[tuple[str, dict[str, Any]]] = []
    previous: tuple[int, int] | None = None
    for k in left:
        entity_id, change = items[k]
        here = origin[k]
        if here is None:
            out.append((entity_id, change))
            previous = None
            continue
        if previous is not None and previous == (here[0], here[1] - 1):
            merged = out[-1][1]
            merged["end_ms"] = change["end_ms"]
            merged["amount"] = round(merged["amount"] + change["amount"], 3)
        else:
            out.append((entity_id, dict(change)))
        previous = here
    return out


def own_parts(
    found: dict[str, list[dict[str, Any]]],
    start_ms: float,
    end_ms: float,
    anchor: dict[str, Any] | None = None,
    lag_ms: float = LAG_MS,
) -> dict[str, dict[str, Any] | None]:
    """Each entity's own change near a span, as a change together is put
    together: {entity_id: {start_ms, end_ms, amount, kind, lag_ms}}, or None
    for an entity that didn't change. `found` holds each entity's usage
    changes ({start_ms, end_ms, amount}), its order the annotation's.

    The change the span is about anchors it: `anchor` if given (a part
    already measured), else the first entity's change that overlaps the span
    most. Every entity's part is its change near the span (within `lag_ms`)
    that starts closest to the anchor, with its later changes inside the
    whole group's span added, like a dishwasher's further fills."""

    def near(change: dict[str, Any], slack: float) -> bool:
        return (
            change["start_ms"] <= end_ms + slack
            and change["end_ms"] >= start_ms - slack
        )

    def overlap(change: dict[str, Any]) -> float:
        return min(change["end_ms"], end_ms) - max(change["start_ms"], start_ms)

    usage = {
        e: [c for c in changes if c.get("amount") is not None]
        for e, changes in found.items()
    }
    if anchor is None:
        for changes in usage.values():
            inside = [c for c in changes if near(c, 0)]
            if inside:
                anchor = max(inside, key=lambda c: (overlap(c), abs(_amount(c) or 0)))
                break
    picked: dict[str, dict[str, Any] | None] = {}
    for entity_id, changes in usage.items():
        close = [c for c in changes if near(c, lag_ms)]
        if not close:
            picked[entity_id] = None
            continue
        if anchor is not None:
            best = min(
                close,
                key=lambda c: (abs(c["start_ms"] - anchor["start_ms"]), -overlap(c)),
            )
        else:
            best = max(close, key=lambda c: (overlap(c), abs(_amount(c) or 0)))
        picked[entity_id] = {
            "start_ms": best["start_ms"],
            "end_ms": best["end_ms"],
            "amount": _amount(best),
            "kind": best.get("kind"),
        }
    spans = [p for p in picked.values() if p is not None]
    if not spans:
        return picked
    first = min(p["start_ms"] for p in spans)
    last = max(p["end_ms"] for p in spans)
    for entity_id, part in picked.items():
        if part is None:
            continue
        for change in usage[entity_id]:
            inside = first <= change["start_ms"] and change["end_ms"] <= last
            if inside and change["start_ms"] > part["end_ms"]:
                part["end_ms"] = change["end_ms"]
                if part["amount"] is not None and _amount(change) is not None:
                    part["amount"] += _amount(change)
    origin = anchor["start_ms"] if anchor is not None else first
    for part in spans:
        part["lag_ms"] = part["start_ms"] - origin
    return picked


# ── the library ───────────────────────────────────────────────────────────


def parts_of(annotation: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """Measured parts of an annotation: {entity_id: {amount, start, end}},
    falling back to the annotation's span."""
    out = {}
    estimated = annotation.get("estimated") or {}
    for entity_id, part in (annotation.get("parts") or {}).items():
        if part.get("amount") is None and estimated.get(entity_id) is not None:
            # Measured over the annotation's span when read; not stored.
            part = {"amount": estimated[entity_id], "start": None, "end": None}
        if part.get("amount") is None or no_change(annotation, entity_id):
            continue
        start = (
            part.get("start") if part.get("start") is not None else annotation["start"]
        )
        end = part.get("end") if part.get("end") is not None else annotation.get("end")
        out[entity_id] = {"amount": part["amount"], "start": start, "end": end}
    return out


def no_change(annotation: dict[str, Any], entity_id: str) -> bool:
    """Whether a meter ticked on an annotation across several entities did
    not move over it (stored as amount 0)."""
    part = (annotation.get("parts") or {}).get(entity_id)
    return (
        len(annotation.get("entity_ids") or []) > 1
        and part is not None
        and part.get("amount") == 0
    )


# A part saved with a span this close to the annotation's is over it.
SPAN_SLACK_MS = 1000


def over_span(annotation: dict[str, Any], part: dict[str, Any]) -> bool:
    """Whether a stored part was measured over the annotation's span. Parts
    saved before 0.4.1 could be over a meter's own change instead (grid
    import from 42 min before, gas cut short): their amount doesn't count."""
    start, end = part.get("start"), part.get("end")
    if start is not None and abs(start - annotation["start"]) > SPAN_SLACK_MS:
        return False
    return not (
        end is not None
        and annotation.get("end") is not None
        and abs(end - annotation["end"]) > SPAN_SLACK_MS
    )


def over_spans(annotation: dict[str, Any]) -> dict[str, Any]:
    """The annotation with each part over its span: a part measured over a
    span of its own loses its amount (measured again when read, "≈", and
    when saved) and its span. Not stored."""
    parts = annotation.get("parts") or {}
    stale = [
        e
        for e, p in parts.items()
        if p.get("amount") is not None and not over_span(annotation, p)
    ]
    if not stale:
        return annotation
    fixed = {
        e: {**p, "amount": None, "start": None, "end": None} if e in stale else p
        for e, p in parts.items()
    }
    out = {**annotation, "parts": fixed}
    if (annotation.get("entity_ids") or [None])[0] in stale:
        out["amount"] = None
    return out


def for_entity(annotation: dict[str, Any], entity_id: str) -> dict[str, Any]:
    """The annotation as seen on one of its entities: that entity's amount
    over the annotation's span, not the first entity's. A part measured over
    a span of its own (saved before 0.4.1) has no amount here."""
    part = (annotation.get("parts") or {}).get(entity_id)
    estimated = (annotation.get("estimated") or {}).get(entity_id)
    stale = part is not None and not over_span(annotation, part)
    if estimated is not None and (part is None or part.get("amount") is None or stale):
        # Measured from history for one saved without an amount; not stored.
        return {**annotation, "amount": estimated}
    if part is None:
        if annotation.get("entity_ids", [entity_id])[:1] == [entity_id]:
            return annotation
        return {**annotation, "amount": None}
    return {**annotation, "amount": None if stale else part.get("amount")}


def _minutes(start: float, end: float | None) -> float:
    return max(0.5, ((end if end is not None else start) - start) / 60_000)


def _fmt(value: float) -> str:
    value = abs(value)
    if value >= 10:
        return f"{value:.0f}"
    return f"{value:.1f}".rstrip("0").rstrip(".")


def _unit(attributes: dict[str, Any]) -> str:
    unit = str(attributes.get("unit_of_measurement") or "")
    return "Wh" if unit == "W" else ("kWh" if unit == "kW" else unit)


def _name(entity_id: str, attributes: dict[str, Any]) -> str:
    fam = family(attributes)
    if fam:
        return _NAMES[fam[0]]
    return str(attributes.get("friendly_name") or entity_id.split(".")[-1])


def _names(entity_ids: list[str], states: dict[str, dict[str, Any]]) -> dict[str, str]:
    """Each meter's name in a change together: its kind ("water", "gas",
    "power"), or its friendly name when another meter there is of the same
    kind, so two power meters read apart."""
    kinds = [(family(states.get(e, {})) or ())[:1] for e in entity_ids]
    out = {}
    for entity_id, kind in zip(entity_ids, kinds, strict=True):
        attrs = states.get(entity_id, {})
        if kind and kinds.count(kind) > 1:
            name = attrs.get("friendly_name") or entity_id.split(".")[-1]
            out[entity_id] = str(name).replace("_", " ")
        else:
            out[entity_id] = _name(entity_id, attrs)
    return out


def _is_power(attributes: dict[str, Any]) -> bool:
    fam = family(attributes)
    return bool(fam) and fam[0] == "electricity"


def describe_parts(
    parts: list[dict[str, Any]], states: dict[str, dict[str, Any]]
) -> str:
    """ "water 18 gal + gas 12 ft³"."""
    out = []
    names = _names([p["entity_id"] for p in parts], states)
    for part in parts:
        attrs = states.get(part["entity_id"], {})
        text = names[part["entity_id"]]
        if part.get("amount") is not None:
            if _is_power(attrs) and part.get("end_ms"):
                draw, _ = part_value(
                    part["amount"], part["start_ms"], part["end_ms"], attrs
                )
                text += f" {_fmt(draw)} kW"
            else:
                text += f" {_fmt(part['amount'])} {_unit(attrs)}".rstrip()
        out.append(text)
    return " + ".join(out)


def known_groups(
    annotations: list[dict[str, Any]],
    states: dict[str, dict[str, Any]],
    forgotten: set[str],
) -> list[dict[str, Any]]:
    """Labels annotated on several entities with at least two of them
    measured, as one known change across those entities (one-offs left
    out):
    {label, entity_ids, count, parts: [{entity_id, amount, minutes, lag}],
    typical, examples, forgotten}."""
    by_label: dict[tuple[str, frozenset], list[dict]] = defaultdict(list)
    for annotation in learnable(annotations):
        parts = parts_of(annotation)
        if len(parts) < 2:
            continue
        key = (label_key(annotation["label"]), frozenset(parts))
        by_label[key].append(annotation)
    out = []
    for key, entries in by_label.items():
        entity_ids = sorted(key[1])
        summary = []
        for entity_id in entity_ids:
            amounts, minutes, lags, draws = [], [], [], []
            for entry in entries:
                part = parts_of(entry)[entity_id]
                amounts.append(abs(part["amount"]))
                draws.append(
                    part_value(
                        part["amount"],
                        part["start"],
                        part["end"],
                        states.get(entity_id, {}),
                    )[0]
                )
                minutes.append(_minutes(part["start"], part["end"]))
                lags.append(
                    (part["start"] - min(p["start"] for p in parts_of(entry).values()))
                    / 60_000
                )
            summary.append(
                {
                    "entity_id": entity_id,
                    "amount": round(median(amounts), 3),
                    "low": round(min(amounts), 3),
                    "high": round(max(amounts), 3),
                    "minutes": round(median(minutes), 1),
                    "lag": round(median(lags), 1),
                    # Power is shown by its draw in kW, like the starters.
                    "draw": (round(min(draws), 3), round(max(draws), 3))
                    if _is_power(states.get(entity_id, {}))
                    else None,
                }
            )
        summary.sort(key=lambda p: (p["lag"], p["entity_id"]))
        typical = []
        names = _names(entity_ids, states)
        for p in summary:
            attrs = states.get(p["entity_id"], {})
            unit = _unit(attrs)
            low, high = _fmt(p["low"]), _fmt(p["high"])
            if p["draw"] is not None:
                low, high = (_fmt(v) for v in p["draw"])
                unit = "kW"
            size = low if low == high else f"{low}–{high}"
            text = f"{names[p['entity_id']]} {size} {unit}".rstrip()
            if p["lag"] >= 0.5:
                text += f" (from +{_fmt(p['lag'])} min)"
            typical.append(text)
        # One known change whatever the case, shown as first written.
        label = first_spelling(entries)
        out.append(
            {
                "label": label,
                "entity_ids": entity_ids,
                "count": len(entries),
                "parts": summary,
                "typical": " + ".join(typical),
                "last": max(e["start"] for e in entries),
                "examples": [
                    e["id"] for e in sorted(entries, key=lambda e: -e["start"])[:10]
                ],
                "forgotten": group_forget_key(entity_ids, label) in forgotten,
            }
        )
    out.sort(key=lambda g: (-g["count"], label_key(g["label"])))
    return out


def group_forget_key(entity_ids: list[str], label: str) -> str:
    return "+".join(sorted(entity_ids)) + "|" + label_key(label)


def _part_distance(value: float | None, minutes: float, amount: float, mins: float):
    da = 0.0
    if value is not None:
        da = 1.4 * abs(math.log1p(abs(value)) - math.log1p(abs(amount)))
    dm = 0.6 * abs(math.log1p(minutes) - math.log1p(mins))
    return math.hypot(da, dm)


def _score_known(group: dict[str, Any], known: dict[str, Any]) -> tuple[float, int]:
    """(confidence, extra parts) of a group against a known group change."""
    have = {p["entity_id"]: p for p in group["parts"]}
    distances = []
    for expected in known["parts"]:
        part = have.get(expected["entity_id"])
        if part is None:
            distances.append(2.0)  # an expected meter did not change
            continue
        distances.append(
            _part_distance(
                part.get("amount"),
                _minutes(part["start_ms"], part["end_ms"]),
                expected["amount"],
                expected["minutes"],
            )
        )
    extra = len(set(have) - set(known["entity_ids"]))
    mean = sum(d * d for d in distances) / len(distances)
    trust = min(1.0, 0.5 + known["count"] / 6)
    return math.exp(-mean / 2) * trust * (0.85**extra), extra


def _score_starter(
    group: dict[str, Any],
    combo: dict[str, tuple[float, float, float, float]],
    states: dict[str, dict[str, Any]],
) -> tuple[float, int]:
    by_family: dict[str, dict[str, Any]] = {}
    for part in group["parts"]:
        fam = family(states.get(part["entity_id"], {}))
        if fam and fam[0] not in by_family:
            by_family[fam[0]] = part
    if not set(combo) & set(by_family):
        return 0.0, 0
    distances = []
    for fam, (low, high, lo_m, hi_m) in combo.items():
        part = by_family.get(fam)
        if part is None or part.get("amount") is None:
            distances.append(2.0)
            continue
        value, minutes = part_value(
            part["amount"],
            part["start_ms"],
            part["end_ms"],
            states.get(part["entity_id"], {}),
        )
        distances.append(
            math.hypot(_away(value, low, high), _away(minutes, lo_m, hi_m))
        )
    extra = len(group["parts"]) - len(set(combo) & set(by_family))
    mean = sum(d * d for d in distances) / len(distances)
    return PRIOR_CAP * math.exp(-mean / 2) * (0.85**extra), extra


def suggest_group(
    group: dict[str, Any],
    annotations: list[dict[str, Any]],
    states: dict[str, dict[str, Any]],
    forgotten: set[str],
    single: dict[str, list[dict[str, Any]]] | None = None,
    limit: int = 3,
    starters: bool = True,
) -> list[dict[str, Any]]:
    """What a group of changes most looks like, best first:
    [{label, confidence, source, why, examples, entity_ids, extra}].

    `annotations` are past annotations on any of the group's entities;
    `single` holds each part's own suggestions ({entity_id: [...]}) so a
    label you have only annotated on one meter at a time still counts."""
    found: dict[str, dict[str, Any]] = {}

    def offer(item: dict[str, Any]) -> None:
        key = label_key(item["label"])
        current = found.get(key)
        rank = (item["source"] == "yours", item["confidence"])
        if current is None or rank > (
            current["source"] == "yours",
            current["confidence"],
        ):
            found[key] = item

    seen = describe_parts(group["parts"], states)
    for known in known_groups(annotations, states, forgotten):
        if known["forgotten"]:
            continue
        score, extra = _score_known(group, known)
        if score < 0.05:
            continue
        noun = (
            known["label"]
            if known["count"] == 1
            else f"{known['label']} ×{known['count']}"
        )
        offer(
            {
                "label": known["label"],
                "confidence": round(score, 2),
                "source": "yours",
                "why": f"{seen}, like your {noun} ({known['typical']})",
                "examples": known["examples"][:3],
                "count": known["count"],
                "entity_ids": known["entity_ids"],
                "extra": extra,
            }
        )

    # A label suggested for several parts on its own is a group guess too.
    if single:
        votes: dict[str, list[dict]] = defaultdict(list)
        for part in group["parts"]:
            for s in single.get(part["entity_id"], []):
                votes[label_key(s["label"])].append(
                    {**s, "entity_id": part["entity_id"]}
                )
        for items in votes.values():
            score = sum(s["confidence"] for s in items) / len(group["parts"])
            mine = any(s.get("source") == "yours" for s in items)
            if len(items) == 1 and not mine:
                continue  # a single typical guess is not about the group
            names = _names([p["entity_id"] for p in group["parts"]], states)
            where = " and ".join(names[s["entity_id"]] for s in items)
            offer(
                {
                    "label": items[0]["label"],
                    "confidence": round(score, 2),
                    "source": "yours" if mine else "typical",
                    "why": f"{seen}, looks like {items[0]['label']} on {where}",
                    "examples": [x for s in items for x in s.get("examples", [])][:3],
                    "count": max(s.get("count", 0) for s in items),
                    "entity_ids": [s["entity_id"] for s in items],
                    "extra": len(group["parts"]) - len(items),
                }
            )

    entity_ids = [p["entity_id"] for p in group["parts"]]
    for label, combo in STARTER_GROUPS.items() if starters else []:
        if group_forget_key(entity_ids, label) in forgotten:
            continue
        score, extra = _score_starter(group, combo, states)
        if score < 0.15:
            continue
        typical = " + ".join(
            f"{_NAMES[fam]} {describe_starter(fam, *ranges)}"
            for fam, ranges in combo.items()
        )
        offer(
            {
                "label": label,
                "confidence": round(score, 2),
                "source": "typical",
                "why": f"{seen}; a typical {label} is {typical}",
                "examples": [],
                "entity_ids": entity_ids,
                "extra": extra,
            }
        )

    return rank(list(found.values()))[:limit]


def partners(entity_id: str, annotations: list[dict[str, Any]]) -> set[str]:
    """Meters your labels on this one usually go with (known changes across
    several meters, seen at least twice)."""
    return {
        other
        for g in known_groups(annotations, {}, set())
        if entity_id in g["entity_ids"] and g["count"] >= 2
        for other in g["entity_ids"]
        if other != entity_id
    }


def discount_missing(
    suggestions: list[dict[str, Any]],
    entity_id: str,
    annotations: list[dict[str, Any]],
    states: dict[str, dict[str, Any]],
    changed: dict[str, float | None],
) -> list[dict[str, Any]]:
    """Make a label of yours less likely on one meter when you know it as a
    change across several meters and the others did not change this time:
    gas alone is not your shower if your showers always used water too.
    `changed` holds each partner meter's amount over the span (0 or None:
    no change)."""
    groups = [
        g
        for g in known_groups(annotations, states, set())
        if entity_id in g["entity_ids"] and g["count"] >= 2
    ]
    if not groups:
        return suggestions
    out = []
    for s in suggestions:
        missing = []
        for g in groups:
            if label_key(g["label"]) != label_key(s["label"]):
                continue
            names = _names([p["entity_id"] for p in g["parts"]], states)
            for part in g["parts"]:
                other = part["entity_id"]
                if other == entity_id or other not in changed:
                    continue
                amount = changed[other]
                if not amount or abs(amount) < 0.2 * part["low"]:
                    missing.append(names[other])
        if missing:
            s = {
                **s,
                "confidence": round(s["confidence"] * 0.3, 2),
                "missing": missing,
                "why": f"{s.get('why', '')}; but {' and '.join(missing)} didn't change".lstrip(
                    "; "
                ),
            }
        out.append(s)
    return rank(out)


def starter_groups_for(families: set[str]) -> list[dict[str, Any]]:
    return [
        {
            "label": label,
            "families": list(combo),
            "typical": " + ".join(
                f"{_NAMES[fam]} {describe_starter(fam, *r)}" for fam, r in combo.items()
            ),
        }
        for label, combo in STARTER_GROUPS.items()
        if set(combo) <= families
    ]
