"""Read-only help for annotating an apparent change: find the burst of usage
or the change an entity had near a time, to propose a span.

Cumulative meters (gas, water, energy totals) use the bump finder: runs of
increases. Other sensors (power, temperature, humidity) use both level spikes
and sustained rises or drops. Nothing here saves anything.
"""

from __future__ import annotations

from typing import Any

from .bumps import counter_bumps, detect_mode, find_bumps
from .edges import match_span, near_runs, on_off_runs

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

    if end - start <= NEAREST_WINDOW_MS:
        key = lambda c: (not overlaps(c), distance(c), -size(c))  # noqa: E731
    else:
        # Across a wide drag, what you dragged over beats something that
        # only reaches into it from outside.
        key = lambda c: (not overlaps(c), not contained(c), -size(c), distance(c))  # noqa: E731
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
    return _rank(candidates, window, around_ms)[:limit]


_POWER_UNITS = {"w", "kw"}

# Readings carry sub-second times, but a span saved from Snap, the calendar
# or Data Points is often cut to whole seconds. A reading this close to an
# edge belongs inside the span, so the first and last increases of a burst
# are counted however its times were rounded.
EDGE_MS = 1500


def counter_usage(
    points: list[tuple[float, float]], start_ms: float, end_ms: float
) -> float | None:
    """What a cumulative meter used over [start, end]: from the reading
    before the span to the last reading at its end, counted the way Snap
    counts a burst (increases only; a reset or glitch is not usage). So a
    span Snap found measures the same here, and a 2 ft³-step meter that
    reports every few minutes gives the whole burst."""
    before = [(t, v) for t, v in points if t < start_ms - EDGE_MS]
    inside = [(t, v) for t, v in points if start_ms - EDGE_MS <= t <= end_ms + EDGE_MS]
    if not inside:
        return 0.0 if before else None
    series = before[-1:] + inside
    bumps = counter_bumps(series, gap_minutes=float("inf"))
    return round(sum(b["amount"] for b in bumps), 3)


def measure(
    points: list[tuple[float, float | None]],
    attributes: dict[str, Any],
    start_ms: float,
    end_ms: float | None,
) -> float | None:
    """The size of a change over [start, end], in the sensor's terms: the
    amount used on a cumulative meter, the energy above baseline (value·hours)
    on a power sensor, or how much the value moved on anything else. None for
    a moment or when there is no history."""
    if end_ms is None or end_ms <= start_ms:
        return None
    pts = [(t, v) for t, v in points if v is not None]
    if not pts:
        return None

    def value_at(ms: float) -> float | None:
        found = None
        for t, v in pts:
            if t > ms:
                break
            found = v
        return found

    if detect_mode(attributes) == "counter":
        return counter_usage(pts, start_ms, end_ms)
    before = value_at(start_ms)
    after = value_at(end_ms)
    if before is None:
        inside = [v for t, v in pts if start_ms <= t <= end_ms]
        if not inside:
            return None
        before = inside[0]
    if after is None:
        return None
    unit = str(attributes.get("unit_of_measurement") or "").strip().lower()
    if unit in _POWER_UNITS:
        # Drawn around one appliance's on and off: its own energy, not
        # whatever else was running on top.
        run = match_span(on_off_runs(points, attributes), start_ms, end_ms)
        if run is not None:
            return run["amount"]
        area = 0.0
        times = [start_ms] + [t for t, _ in pts if start_ms < t < end_ms] + [end_ms]
        for t0, t1 in zip(times, times[1:], strict=False):
            v = value_at(t0)
            if v is not None and v > before:
                area += (v - before) * (t1 - t0) / 3_600_000
        return round(area, 3)
    return round(after - before, 3)
