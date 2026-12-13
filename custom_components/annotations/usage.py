"""Read-only help for annotating an apparent change: find the burst of usage
or the change an entity had near a time, to propose a span.

Cumulative meters (gas, water, energy totals) use the bump finder: runs of
increases. Other sensors (power, temperature, humidity) use both level spikes
and sustained rises or drops. Nothing here saves anything.
"""

from __future__ import annotations

from typing import Any

from .bumps import counter_bumps, detect_mode, find_bumps
from .edges import near_runs, on_off_runs

_UNUSABLE = {"unknown", "unavailable", "none", ""}
# Within a rise or drop, a reversal smaller than this fraction of the move
# so far is noise, not the end of the move.
_REVERSAL = 0.2
# Windows shorter than this rank candidates by closeness, longer ones by size.
NEAREST_WINDOW_MS = 90 * 60_000


def states_to_points(states: list[Any]) -> list[tuple[float, float | None]]:
    """Recorder states (``.state``, ``.last_changed``) as ``(ms, value)``.
    Unusable states become ``None``, a gap for the bump finder."""
    points: list[tuple[float, float | None]] = []
    for item in states:
        when = getattr(item, "last_changed", None)
        if when is None:
            continue
        ms = when.timestamp() * 1000
        raw = getattr(item, "state", None)
        if raw is None or str(raw).strip().lower() in _UNUSABLE:
            points.append((ms, None))
            continue
        try:
            points.append((ms, float(raw)))
        except (TypeError, ValueError):
            points.append((ms, None))
    points.sort(key=lambda point: point[0])
    return points


def change_runs(points: list[tuple[float, float | None]]) -> list[dict[str, Any]]:
    """Sustained rises and drops: runs of movement in one direction, allowing
    small reversals. Each is {start, end, change, kind}."""
    pts = [(t, v) for t, v in points if v is not None]
    runs: list[dict[str, Any]] = []
    i = 0
    while i < len(pts) - 1:
        j = i + 1
        while j < len(pts) and pts[j][1] == pts[i][1]:
            j += 1
        if j >= len(pts):
            break
        # The move starts at the last reading before the value changed.
        start_t, start_v = pts[j - 1]
        direction = 1 if pts[j][1] > start_v else -1
        best = j
        k = j + 1
        while k < len(pts):
            moved = (pts[best][1] - start_v) * direction
            back = (pts[best][1] - pts[k][1]) * direction
            if (pts[k][1] - pts[best][1]) * direction > 0:
                best = k
            elif back > _REVERSAL * moved:
                break
            k += 1
        change = pts[best][1] - start_v
        runs.append(
            {
                "start": start_t,
                "end": pts[best][0],
                "change": change,
                "kind": "rise" if change > 0 else "drop",
            }
        )
        i = best
    return runs


def _rank(
    candidates: list[dict[str, Any]], window: tuple[float, float], around: float
) -> list[dict[str, Any]]:
    start, end = window

    def overlaps(c: dict) -> bool:
        return c["start_ms"] <= end and c["end_ms"] >= start

    def distance(c: dict) -> float:
        if c["start_ms"] <= around <= c["end_ms"]:
            # Inside: the one that started nearest the time wins, so "the
            # kettle at 3:20" beats the dryer that has run since 3.
            return abs(c["start_ms"] - around) / 10
        return min(abs(c["start_ms"] - around), abs(c["end_ms"] - around))

    def size(c: dict) -> float:
        return abs(c.get("amount") or c.get("change") or 0)

    def contained(c: dict) -> bool:
        return start <= c["start_ms"] and c["end_ms"] <= end

    def iou(c: dict) -> float:
        """How well a change covers the selection: overlap over union."""
        inter = min(c["end_ms"], end) - max(c["start_ms"], start)
        union = max(c["end_ms"], end) - min(c["start_ms"], start)
        return max(0.0, inter) / union if union > 0 else 0.0

    for c in candidates:
        length = end - start
        inter = min(c["end_ms"], end) - max(c["start_ms"], start)
        # The share of the selection the change covers, for "keep the
        # selection" when no single change covers much of it.
        c["cover"] = round(max(0.0, inter) / length, 3) if length > 0 else 0.0
        c["inside"] = contained(c)
    if end - start <= NEAREST_WINDOW_MS:
        key = lambda c: (not overlaps(c), distance(c), -size(c))  # noqa: E731
    else:
        # Across a wide drag, the change that best covers the selection wins:
        # a 4.5 h heater, not an 8 min furnace blip inside it.
        key = lambda c: (not overlaps(c), -round(iou(c), 2), -size(c), distance(c))  # noqa: E731
    return sorted(candidates, key=key)


def propose_spans(
    points: list[tuple[float, float | None]],
    attributes: dict[str, Any],
    window: tuple[float, float],
    around_ms: float,
    gap_minutes: float = 10,
    limit: int = 3,
) -> list[dict[str, Any]]:
    """Candidate spans for an apparent change, best first."""
    mode = detect_mode(attributes)
    runs = on_off_runs(points, attributes) if mode != "counter" else []
    candidates: list[dict[str, Any]] = [dict(run) for run in runs]
    for bump in find_bumps(
        [list(point) for point in points], mode=mode, gap_minutes=gap_minutes
    ):
        if runs and near_runs(bump["start"], bump["end"], runs):
            continue
        candidate = {
            "start_ms": int(bump["start"]),
            "end_ms": int(bump["end"]),
            "kind": "usage" if mode == "counter" else "spike",
            "amount": round(float(bump["amount"]), 3),
        }
        if "peak" in bump:
            candidate["peak"] = bump["peak"]
        candidates.append(candidate)
    if mode != "counter":
        values = [v for _t, v in points if v is not None]
        spread = (max(values) - min(values)) if values else 0
        for run in change_runs(points):
            if runs and near_runs(run["start"], run["end"], runs):
                continue
            # Ignore wiggles: a move must be a tenth of the window's range.
            if spread and abs(run["change"]) >= 0.1 * spread:
                candidates.append(
                    {
                        "start_ms": int(run["start"]),
                        "end_ms": int(run["end"]),
                        "kind": run["kind"],
                        "change": round(run["change"], 3),
                    }
                )
    ranked = _rank(candidates, window, around_ms)
    out = ranked[:limit]
    inside = [c for c in ranked if c.get("inside")]
    if inside:
        # Offered as "Snap to the biggest change inside" when the selection
        # is longer than any one change.
        biggest = max(
            inside, key=lambda c: abs(c.get("amount") or c.get("change") or 0)
        )
        biggest["biggest_inside"] = True
        if biggest not in out:
            out.append(biggest)
    return out


_POWER_UNITS = {"w", "kw", "mw"}
_VOLUME_CLASSES = {"gas", "water", "volume"}
_VOLUME_UNITS = {"ft³", "ft3", "m³", "m3", "l", "gal", "ccf", "mcf", "cf"}
# Between readings further apart than this, a power sensor is taken to have
# held its value (it reports on change), not to have ramped.
HOLD_MS = 5 * 60_000

# The boundary rule every measurement uses (the editor, List, Totals and
# Compare): a span [start, end] takes in readings up to EDGE_MS either side
# of its edges. Readings carry sub-second times, but a span saved from Snap,
# the calendar or Data Points is often cut to whole seconds: a gas reading
# 0.2 s after an end saved as 11:12:00 is the last step of that burst, and
# counts, however its times were rounded.
EDGE_MS = 1500
# The history read to measure a span: from an hour before it (the reading
# in force at its start) to a minute after it (so the readings EDGE_MS past
# its end are there to count). Every measurement fetches this window.
LEAD_MS = 3_600_000
TAIL_MS = 60_000


def history_window(start_ms: float, end_ms: float) -> tuple[float, float]:
    """The history to fetch to measure [start, end]."""
    return start_ms - LEAD_MS, end_ms + TAIL_MS


def in_span(t: float, start_ms: float, end_ms: float) -> bool:
    """Whether a reading at `t` counts in the span [start, end]."""
    return start_ms - EDGE_MS <= t <= end_ms + EDGE_MS


def is_power(attributes: dict[str, Any]) -> bool:
    """A power sensor (W, kW): its amount is energy, W·h."""
    unit = str(attributes.get("unit_of_measurement") or "").strip().lower()
    return attributes.get("device_class") == "power" or unit in _POWER_UNITS


def is_span_meter(attributes: dict[str, Any]) -> bool:
    """A cumulative meter that runs all the time, such as energy (kWh, a
    lifetime total) or cost (a monetary total): it is measured over the
    annotation's span, never over a change of its own, which on a meter
    that always ticks up is just whatever burst the finder cut out."""
    if detect_mode(attributes) != "counter":
        return False
    unit = str(attributes.get("unit_of_measurement") or "").strip().lower()
    return (
        attributes.get("device_class") not in _VOLUME_CLASSES
        and unit not in _VOLUME_UNITS
    )


def counter_usage(
    points: list[tuple[float, float]], start_ms: float, end_ms: float
) -> float | None:
    """What a cumulative meter used over [start, end]: from the reading
    before the span to the last reading at its end, counted the way Snap
    counts a burst (increases only; a reset or glitch is not usage). So a
    span Snap found measures the same here, and a 2 ft³-step meter that
    reports every few minutes gives the whole burst."""
    before = [(t, v) for t, v in points if t < start_ms - EDGE_MS]
    inside = [(t, v) for t, v in points if in_span(t, start_ms, end_ms)]
    if not inside:
        return 0.0 if before else None
    series = before[-1:] + inside
    bumps = counter_bumps(series, gap_minutes=float("inf"))
    return round(sum(b["amount"] for b in bumps), 6)


def _held(pts: list[tuple[float, float]], ms: float) -> float | None:
    found = None
    for t, v in pts:
        if t > ms:
            break
        found = v
    return found


def power_energy(
    points: list[tuple[float, float | None]], start_ms: float, end_ms: float
) -> dict[str, float] | None:
    """Energy over [start, end] on a power sensor, by the trapezoid rule
    between readings (a value held across a gap of more than HOLD_MS, or
    across a gap in history), in the sensor's unit·h (W → Wh). With the
    average and peak power over the span: {energy, average, peak}."""
    if end_ms <= start_ms:
        return None
    pts = [(t, v) for t, v in points if v is not None]
    gaps = [t for t, v in points if v is None]
    first = _held(pts, start_ms)
    inside = [(t, v) for t, v in pts if start_ms < t <= end_ms]
    if first is None:
        if not inside:
            return None
        start_ms, first = inside[0]
        inside = inside[1:]
    series = [(start_ms, first), *inside]
    held_end = series[-1][0] < end_ms
    if held_end:
        series.append((end_ms, series[-1][1]))
    area = 0.0
    for i, ((t0, v0), (t1, v1)) in enumerate(zip(series, series[1:], strict=False)):
        dt = t1 - t0
        if dt <= 0:
            continue
        if any(t0 < g < t1 for g in gaps):
            continue  # unavailable: unknown, not zero
        if dt > HOLD_MS or (held_end and i == len(series) - 2):
            area += v0 * dt  # held until the next reading (or the end)
        else:
            area += (v0 + v1) / 2 * dt
    hours = (end_ms - start_ms) / 3_600_000
    energy = area / 3_600_000
    return {
        "energy": round(energy, 3),
        "average": round(energy / hours, 3) if hours > 0 else 0.0,
        "peak": round(max(v for _t, v in series), 3),
    }


def measure_span(
    points: list[tuple[float, float | None]],
    attributes: dict[str, Any],
    start_ms: float,
    end_ms: float | None,
) -> dict[str, Any] | None:
    """The one way a span is measured, by the editor, the List, Totals and
    Compare alike, from points read over `history_window` (or hourly
    statistics made into points). {amount}: on a cumulative meter what it
    used (increases only; a `total` that may go down, its difference), on
    a power sensor the energy (value·hours, W gives Wh) with its `average`
    and `peak`, on anything else how much the value moved, with its time-
    weighted `mean`. None for a moment or when there is no history."""
    if end_ms is None or end_ms <= start_ms:
        return None
    pts = [(t, v) for t, v in points if v is not None]
    if not pts:
        return None

    if detect_mode(attributes) == "counter":
        if attributes.get("state_class") == "total" and is_span_meter(attributes):
            # A total that may go down (net energy, a cost with credits):
            # its difference over the span.
            before = _held(pts, start_ms - EDGE_MS)
            after = _held(pts, end_ms + EDGE_MS)
            if after is None:
                return None
            if before is None:
                before = next(v for t, v in pts if t >= start_ms - EDGE_MS)
            return {"amount": round(after - before, 6)}
        used = counter_usage(pts, start_ms, end_ms)
        return None if used is None else {"amount": used}
    if is_power(attributes):
        found = power_energy(points, start_ms, end_ms)
        return None if found is None else {"amount": found["energy"], **found}
    before = _held(pts, start_ms)
    after = _held(pts, end_ms)
    if before is None:
        inside = [v for t, v in pts if start_ms <= t <= end_ms]
        if not inside:
            return None
        before = inside[0]
    if after is None:
        return None
    return {
        "amount": round(after - before, 3),
        "mean": level_mean(points, start_ms, end_ms),
    }


def measure(
    points: list[tuple[float, float | None]],
    attributes: dict[str, Any],
    start_ms: float,
    end_ms: float | None,
) -> float | None:
    """A span's amount by `measure_span`: a meter's use, a power sensor's
    energy, or how much a level moved."""
    found = measure_span(points, attributes, start_ms, end_ms)
    return None if found is None else found["amount"]


def level_mean(
    points: list[tuple[float, float | None]], start_ms: float, end_ms: float
) -> float | None:
    """A level's (temperature, humidity) mean over [start, end], weighting
    each reading by how long it held; None without readings."""
    pts = [(t, v) for t, v in points if v is not None]
    if not pts:
        return None
    total = weight = 0.0
    value = None
    for t, v in pts:
        if t <= start_ms:
            value = v
    cursor = start_ms
    for t, v in pts:
        if t <= start_ms:
            continue
        if t >= end_ms:
            break
        if value is not None:
            total += value * (t - cursor)
            weight += t - cursor
        value, cursor = v, t
    if value is not None and end_ms > cursor:
        total += value * (end_ms - cursor)
        weight += end_ms - cursor
    return round(total / weight, 3) if weight else None


# ── hourly long-term statistics, where state history doesn't reach ────────

HOUR_MS = 3_600_000


def covers(points: list[tuple[float, float | None]], start_ms: float) -> bool:
    """Whether a series has a reading in force at `start` (one at or before
    it): state history the recorder has purged, or that only began later,
    doesn't, and measured from it a span would come up short or empty."""
    return any(t <= start_ms for t, _v in points)


def stat_points(
    rows: list[dict[str, Any]], attributes: dict[str, Any]
) -> list[tuple[float, float | None]]:
    """Hourly long-term statistics as points for `measure_span`: a meter's
    running `sum` (else its `state`) just inside the end of each hour, where
    the boundary rule puts the hour's use in that hour and no other; a power
    sensor's or a level's `mean` at the start of its hour, held through it.
    Rows are {start (ms), sum, state, mean}."""
    counter = detect_mode(attributes) == "counter"
    out: list[tuple[float, float | None]] = []
    for row in rows:
        begin = row.get("start")
        if not isinstance(begin, (int, float)):
            continue
        if counter:
            value = row.get("sum")
            if value is None:
                value = row.get("state")
            at = begin + HOUR_MS - 2 * EDGE_MS
        else:
            value = row.get("mean")
            at = begin
        if isinstance(value, (int, float)):
            out.append((float(at), float(value)))
    out.sort()
    if not counter and out:
        # Held to the end of the last hour, not beyond.
        out.append((out[-1][0] + HOUR_MS, None))
    return out


def hour_aligned(start_ms: float, end_ms: float) -> bool:
    """Whether hourly statistics measure [start, end] exactly."""
    return start_ms % HOUR_MS == 0 and end_ms % HOUR_MS == 0
