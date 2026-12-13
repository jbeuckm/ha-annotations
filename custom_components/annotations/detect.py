"""Detection for "what was that?" prompts. Pure, no Home Assistant imports.

A change is worth asking about when it has settled and is big enough: on a
cumulative meter, at least `min_steps` of the meter's smallest increment (a
gas meter counting in 2 ft³ needs 6 ft³ at the default 3); on other sensors,
a rise or drop of at least a quarter of the range seen in the scan window
(and at least `min_steps` of its resolution).
"""

from __future__ import annotations

from datetime import time
from typing import Any

from .bumps import counter_bumps, detect_mode, find_bumps
from .edges import applies, near_runs, on_off_runs, same_span
from .priors import family
from .usage import change_runs


def meter_step(points: list[tuple[float, float | None]]) -> float | None:
    """The meter's resolution: its smallest positive change between readings."""
    step: float | None = None
    previous: float | None = None
    for _t, value in points:
        if value is None:
            continue
        if previous is not None:
            diff = round(value - previous, 9)
            if diff > 0 and (step is None or diff < step):
                step = diff
        previous = value
    return step


# A pause this long inside a change on a cumulative meter separates its runs,
# so a shower that starts during a dishwasher's fills can be told apart.
RUN_GAP_MINUTES = 3


def _runs(short: list[dict], start: float, end: float) -> list[dict[str, Any]]:
    """The runs of increases (`short` bumps) inside a change."""
    runs = [
        {
            "start_ms": int(b["start"]),
            "end_ms": int(b["end"]),
            "amount": round(float(b["amount"]), 3),
        }
        for b in short
        if start <= b["start"] and b["end"] <= end
    ]
    if runs:
        runs[0]["start_ms"] = int(start)
    return runs


def detect_changes(
    points: list[tuple[float, float | None]],
    attributes: dict[str, Any],
    since_ms: float,
    now_ms: float,
    settle_ms: float,
    min_steps: float,
    gap_minutes: float,
    min_share: float,
    step: float | None = None,
    small: bool = False,
) -> list[dict[str, Any]]:
    """Settled changes that end after `since_ms`, as
    {start_ms, end_ms, kind, amount | change}. A change on a cumulative meter
    with pauses in it also has `runs`: [{start_ms, end_ms, amount}]."""
    mode = detect_mode(attributes)
    found: list[dict[str, Any]] = []
    if mode == "counter":
        step = step or meter_step(points)
        minimum = min_steps * step if step else 0
        short = counter_bumps([list(p) for p in points], RUN_GAP_MINUTES)
        bumps = sorted(
            find_bumps([list(p) for p in points], mode=mode, gap_minutes=gap_minutes),
            key=lambda b: b["start"],
        )
        first_t = next((t for t, v in points if v is not None), None)
        for i, bump in enumerate(bumps):
            if bump["amount"] + 1e-9 < minimum or bump["amount"] <= 0:
                continue
            # How long the meter stood still before it: a shower comes after
            # a quiet spell, a heating burst a few minutes after the last.
            before = bumps[i - 1]["end"] if i else first_t
            item = {
                "start_ms": int(bump["start"]),
                "end_ms": int(bump["end"]),
                "kind": "usage",
                "amount": round(float(bump["amount"]), 3),
            }
            if before is not None:
                item["quiet_before_ms"] = int(max(0, bump["start"] - before))
            runs = _runs(short, bump["start"], bump["end"])
            if len(runs) > 1:
                item["runs"] = runs
            found.append(item)
    else:
        values = [v for _t, v in points if v is not None]
        spread = (max(values) - min(values)) if values else 0
        if spread <= 0:
            return []
        step = step or meter_step(points) or 0
        floor = max(min_share * spread, min_steps * step)
        # Appliances switching on and off, even on top of each other.
        pairs = [
            r
            for r in on_off_runs(points, attributes)
            # With `small`, every appliance the edge finder can see, however
            # small next to the biggest (a fridge on a day with a dryer).
            if small or r["step"] + 1e-9 >= max(0.1 * spread, min_steps * step)
        ]
        found.extend(dict(r) for r in pairs)
        # On a power sensor appliances are its on/off runs; other rises and
        # drops there are glitches or something still running.
        for run in [] if applies(attributes) else change_runs(points):
            if pairs and near_runs(run["start"], run["end"], pairs):
                continue
            if abs(run["change"]) + 1e-9 >= floor:
                found.append(
                    {
                        "start_ms": int(run["start"]),
                        "end_ms": int(run["end"]),
                        "kind": run["kind"],
                        "change": round(run["change"], 3),
                    }
                )
    return sorted(
        (
            c
            for c in found
            if c["end_ms"] > since_ms and now_ms - c["end_ms"] >= settle_ms
        ),
        key=lambda c: c["start_ms"],
    )


def covered(
    item: dict[str, Any],
    spans: list[tuple[float, float | None]],
    found: list[dict[str, Any]],
) -> bool:
    """Whether an annotation (start, end or None) already covers a change.

    An annotation covers every change it overlaps, except where changes
    overlap each other (appliances on top of each other on a power sensor).
    Then it covers only the one it fits best, so labelling the dryer leaves
    the kettle boiled during it, and the fridge cycling under it, to label,
    and labelling the kettle leaves the dryer."""
    start, end = item["start_ms"], item["end_ms"]
    rivals = [
        (o["start_ms"], o["end_ms"])
        for o in found
        if (o["start_ms"], o["end_ms"]) != (start, end)
        and o["start_ms"] < end
        and o["end_ms"] > start
    ]
    for a_start, a_end in spans:
        a_end = a_start if a_end is None else a_end
        if a_start > end or a_end < start:
            continue
        fit = _fit(a_start, a_end, start, end)
        if not any(_fit(a_start, a_end, s, e) > fit for s, e in rivals):
            return True
    return False


def answers(part: dict[str, Any], start: float, end: float | None) -> bool:
    """Whether an annotation saved over [start, end] (end None for a moment)
    says what a prompted change was, so its prompt can close. An appliance's
    on/off needs about its own span (a dryer's annotation doesn't answer the
    kettle on top of it, nor the kettle's the dryer). Other changes need a
    span mostly the same, or one inside them (a rough drag, a moment tapped
    on it); a long annotation that merely contains them doesn't answer them
    (a dishwasher run doesn't answer the toilet flush during it)."""
    p_start, p_end = part["start_ms"], part["end_ms"]
    if part.get("kind") == "on_off":
        return end is not None and same_span(start, end, p_start, p_end)
    if end is None:
        return p_start <= start <= p_end
    if p_start <= start and end <= p_end:
        return True
    return _fit(start, end, p_start, p_end) >= 0.5


def _fit(a_start: float, a_end: float, b_start: float, b_end: float) -> float:
    """Overlap of two spans as a share of both together (0 for a moment)."""
    both = max(a_end, b_end) - min(a_start, b_start)
    overlap = min(a_end, b_end) - max(a_start, b_start)
    return max(0.0, overlap) / both if both > 0 else 0.0


def big_enough(
    changes: list[dict[str, Any]], attributes: dict[str, Any], min_watts: float
) -> list[dict[str, Any]]:
    """Drop appliance runs on a power sensor that drew less than `min_watts`
    (W; kW sensors are converted). Other changes pass."""
    if not min_watts or not applies(attributes):
        return changes
    unit = str(attributes.get("unit_of_measurement") or "").strip().lower()
    factor = 1000.0 if unit == "kw" else 1.0
    if unit not in ("w", "kw"):
        return changes  # a current sensor: no watts to compare
    return [
        c
        for c in changes
        if c.get("kind") != "on_off" or abs(c.get("step", 0)) * factor >= min_watts
    ]


# On the timeline, a gas burst gets its own mark only if it is this big (in
# ft³) and came after the gas had been still this long: a shower, not the
# furnace cycling. Appliance runs, only from the minimum power for this long.
NOTABLE_GAS_FT3 = 12
NOTABLE_QUIET_MS = 20 * 60_000
NOTABLE_RUN_MS = (2 * 60_000, 3 * 3_600_000)


def background(
    change: dict[str, Any], attributes: dict[str, Any], min_watts: float
) -> bool:
    """Whether the timeline folds a change into a quiet summary band instead
    of marking it on its own: on gas, the furnace's frequent bursts; on a
    power sensor, appliances under `min_watts` (the fridge) or runs too short
    or long to be one appliance."""
    if change.get("kind") == "on_off":
        unit = str(attributes.get("unit_of_measurement") or "").strip().lower()
        watts = abs(change.get("step", 0)) * (1000.0 if unit == "kw" else 1.0)
        length = change["end_ms"] - change["start_ms"]
        shortest, longest = NOTABLE_RUN_MS
        small = unit in ("w", "kw") and watts < min_watts
        if change.get("block") and not small and length >= shortest:
            # A sustained block above the minimum (a heater on for hours) is
            # always marked on its own, however long.
            return False
        return small or not shortest <= length <= longest
    fam = family(attributes)
    if fam and fam[0] == "gas" and change.get("kind") == "usage":
        ft3 = abs(change.get("amount") or 0) * fam[1]
        quiet = change.get("quiet_before_ms")
        isolated = quiet is None or quiet >= NOTABLE_QUIET_MS
        return not (ft3 + 1e-9 >= NOTABLE_GAS_FT3 and isolated)
    return False


def in_quiet_hours(now: time, start: time, end: time) -> bool:
    """Whether `now` falls in [start, end), which may wrap past midnight."""
    if start == end:
        return False
    if start < end:
        return start <= now < end
    return now >= start or now < end


def encode_action(pending_id: str, kind: str, label: str | None = None) -> str:
    from .const import ACTION_PREFIX  # noqa: PLC0415

    parts = [ACTION_PREFIX, pending_id, kind]
    if label:
        parts.append(label)
    return "|".join(parts)


def parse_action(action: str) -> tuple[str, str, str | None] | None:
    """(pending_id, kind, label) for our notification actions, else None."""
    from .const import ACTION_PREFIX  # noqa: PLC0415

    parts = action.split("|", 3)
    if len(parts) < 3 or parts[0] != ACTION_PREFIX:
        return None
    if parts[2] not in ("label", "reply", "dismiss"):
        return None
    label = parts[3] if len(parts) > 3 else None
    if parts[2] == "label" and not label:
        return None
    return parts[1], parts[2], label


def _power(value: float, unit: str) -> str:
    if unit.lower() == "w" and abs(value) >= 1000:
        return f"{value / 1000:.1f} kW"
    return f"{value:.0f} {unit}".strip() if abs(value) >= 10 else f"{value:.1f} {unit}"


def clock_span(
    start_ms: float, end_ms: float | None, zone, hour12: bool = False
) -> str:
    """'10:06–10:18', or '7:56–8:05 PM' on a 12-hour clock."""
    from datetime import datetime  # noqa: PLC0415

    def at(ms: float) -> datetime:
        return datetime.fromtimestamp(ms / 1000, zone)

    def clock(ms: float, suffix: bool = True) -> str:
        if not hour12:
            return at(ms).strftime("%H:%M")
        when = at(ms)
        text = f"{when.hour % 12 or 12}:{when.minute:02d}"
        return f"{text} {when.strftime('%p')}" if suffix else text

    if end_ms is None or end_ms <= start_ms:
        return clock(start_ms)
    same_half = at(start_ms).strftime("%p") == at(end_ms).strftime("%p")
    return f"{clock(start_ms, not same_half)}–{clock(end_ms)}"


def describe(
    item: dict[str, Any],
    name: str,
    unit: str,
    zone,
    now_ms: float | None = None,
    hour12: bool = False,
    with_time: bool = True,
) -> str:
    """'12 ft³ on Gas meter, 10:06–10:18' for notifications and voice; just
    the first part without `with_time`."""
    amount = item.get("amount")
    unit_text = f" {unit}" if unit else ""
    if item["kind"] == "usage":
        what = f"{amount:g}{unit_text} on {name}"
    elif item["kind"] in ("rise", "drop"):
        verb = "rose" if item["kind"] == "rise" else "dropped"
        what = f"{name} {verb} {abs(amount or 0):g}{unit_text}"
    elif item["kind"] == "on_off":
        hours = max(1e-9, (item["end"] - item["start"]) / 3_600_000)
        draw = (amount or 0) / hours
        minutes = round(hours * 60)
        what = f"something drew {_power(draw, unit)} for {minutes} min on {name}"
    elif item["kind"] == "together":
        what = f"{name} changed together"
    else:
        what = f"a spike on {name}"
    # It starts a notification, a to-do item or a sentence read out.
    what = f"{what[:1].upper()}{what[1:]}"
    if not with_time:
        return what
    return f"{what}, {clock_span(item['start'], item['end'], zone, hour12)}"
