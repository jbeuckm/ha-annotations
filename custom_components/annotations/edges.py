"""Stacked appliances on a power sensor: find each appliance's own on and off.

When something switches on, the reading steps up by a set amount and stays
there; when it switches off, it steps down by about the same amount, even if
other things came on and went off in between. So: find the step edges (up or
down moves that hold, ignoring noise and brief spikes), then pair each down
edge with the earlier unmatched up edge of the closest size. Each pair is one
appliance's run: when it went on, when it went off, and how much it drew.

Pure, no Home Assistant imports.
"""

from __future__ import annotations

from statistics import median
from typing import Any

POWER_UNITS = {"w", "kw", "a"}
HOLD_MS = 60_000  # A new level must hold this long to count as a step.
MERGE_MS = 150_000  # Same-direction steps this close are one (a slow ramp,
# or a step read half-way through at one reading a minute).
TOLERANCE = 0.2  # An off must be within 20% of its on.
SAME_SIZE = 0.1  # Ups this much further off than the best fit still count.
# A rise is paired with a fall at most this much later. Longer "runs" are a
# load that changed while something else came and went, not one appliance.
MAX_RUN_MS = 3 * 3_600_000
# A block is checked reading by reading (held high from rise to fall), so it
# may be longer: a space heater left on all afternoon.
BLOCK_MAX_MS = 12 * 3_600_000
# Runs of about the same draw this close together are one appliance cycling
# on its thermostat (an oven or dryer element): one block, not many kettles.
CYCLE_GAP_MS = 5 * 60_000
CYCLE_TOLERANCE = 0.25


def applies(attributes: dict[str, Any]) -> bool:
    """Edge pairing is for power-like level sensors."""
    unit = str(attributes.get("unit_of_measurement") or "").strip().lower()
    device_class = str(attributes.get("device_class") or "").lower()
    return unit in POWER_UNITS or device_class in ("power", "current")


def noise_floor(values: list[float]) -> float:
    """Typical reading-to-reading jitter, leaving out the real steps (a
    sensor that reports only on change has no jitter at all)."""
    if len(values) < 2:
        return 0.0
    spread = max(values) - min(values)
    diffs = [abs(b - a) for a, b in zip(values, values[1:], strict=False)]
    small = [d for d in diffs if d < 0.1 * spread]
    return median(small) if small else 0.0


def find_edges(
    points: list[tuple[float, float | None]],
    min_step: float | None = None,
    hold_ms: float = HOLD_MS,
    merge_ms: float = MERGE_MS,
) -> list[dict[str, Any]]:
    """Steps that hold: [{t, before, after, delta}], oldest first. A move
    shorter than `hold_ms` (a spike, a glitch) is not a step."""
    pts = [(t, v) for t, v in points if v is not None]
    if len(pts) < 2:
        return []
    values = [v for _, v in pts]
    spread = max(values) - min(values)
    threshold = min_step or max(5 * noise_floor(values), 0.01 * spread, 1e-9)
    edges: list[dict[str, Any]] = []
    level = pts[0][1]
    since = 0  # first reading of the current level
    i = 1
    while i < len(pts):
        t, v = pts[i]
        # On top of a noisy appliance (a dryer's motor) a small step must
        # also clear that appliance's own jitter.
        limit = threshold if min_step else max(threshold, 5 * _jitter(pts, since, i))
        if abs(v - level) < limit:
            # Track slow drift within the level.
            level = level + 0.2 * (v - level)
            i += 1
            continue
        # Does the new level hold? Look at readings within hold_ms after t;
        # with none (sensors that report only on change) it held until the
        # next reading.
        window = [w for tt, w in pts[i:] if tt <= t + hold_ms]
        next_t = pts[i + 1][0] if i + 1 < len(pts) else None
        held_alone = len(window) == 1 and (next_t is None or next_t - t >= hold_ms)
        new_level = median(window)
        if not held_alone and (len(window) < 2 or abs(new_level - level) < limit):
            i += 1
            continue
        delta = new_level - level
        if (
            edges
            and t - edges[-1]["t"] <= merge_ms
            and (edges[-1]["delta"] > 0) == (delta > 0)
        ):
            edges[-1]["after"] = new_level
            edges[-1]["delta"] = new_level - edges[-1]["before"]
        else:
            edges.append(
                {
                    "t": t,
                    "before": level,
                    "after": new_level,
                    "delta": delta,
                    "limit": limit,
                }
            )
        level = new_level
        # Skip the readings that formed the new level.
        i += max(1, len(window))
        since = i
    return [e for e in edges if abs(e["delta"]) >= max(threshold, e.pop("limit"))]


def _jitter(pts: list[tuple[float, float]], since: int, i: int, n: int = 10) -> float:
    """Typical reading-to-reading jitter of the current level (readings
    `since`..`i`), from its last `n` readings."""
    before = [v for _t, v in pts[max(since, i - n) : i]]
    diffs = [abs(b - a) for a, b in zip(before, before[1:], strict=False)]
    return median(diffs) if diffs else 0.0


def pair_edges(
    edges: list[dict[str, Any]],
    tolerance: float = TOLERANCE,
    max_ms: float = MAX_RUN_MS,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """(runs, unpaired). Each run is {start_ms, end_ms, step, kind: "on_off"}:
    an up edge and the down edge that matches it, nested runs allowed."""
    open_ups: list[dict[str, Any]] = []
    runs: list[dict[str, Any]] = []
    unpaired: list[dict[str, Any]] = []
    for edge in edges:
        if edge["delta"] > 0:
            open_ups.append(edge)
            continue
        down = -edge["delta"]
        fits = [
            (abs(up["delta"] - down) / max(up["delta"], down), up)
            for up in open_ups
            if edge["t"] - up["t"] <= max_ms
        ]
        fits = [(err, up) for err, up in fits if err < tolerance]
        best = None
        if fits:
            closest = min(err for err, _up in fits)
            # The closest size wins, but among ups about as close the most
            # recent does: an older up of the same size is most likely one
            # whose off was missed (hidden under a noisy appliance), and
            # pairing with it would shift every later run of that appliance.
            best = next(up for err, up in reversed(fits) if err <= closest + SAME_SIZE)
        if best is None:
            unpaired.append(edge)
            continue
        open_ups.remove(best)
        step = (best["delta"] + down) / 2
        runs.append(
            {
                "start_ms": int(best["t"]),
                "end_ms": int(edge["t"]),
                "step": round(step, 3),
                "base": round(best["before"], 3),
                "kind": "on_off",
            }
        )
    unpaired.extend(open_ups)
    runs.sort(key=lambda r: r["start_ms"])
    unpaired.sort(key=lambda e: e["t"])
    return runs, unpaired


def on_off_runs(
    points: list[tuple[float, float | None]],
    attributes: dict[str, Any],
    min_step: float | None = None,
) -> list[dict[str, Any]]:
    """Each appliance's run on a power sensor, with `amount` as its own
    energy (step × hours, in value·hours like the bump finder)."""
    if not applies(attributes):
        return []
    pts = [(t, v) for t, v in points if v is not None]
    values = [v for _t, v in pts]
    big = BLOCK_SHARE * (max(values) - min(values)) if values else 0
    paired, unpaired = pair_edges(find_edges(points, min_step))
    runs, lone_ups = [], [e for e in unpaired if e["delta"] > 0]
    for run in paired:
        # Small loads stack and come and go under each other, so only a
        # high load is checked.
        if run["step"] >= big and _went_off(pts, run):
            # The reading fell back to where it was before the rise: that
            # load went off long before this fall. Not one appliance.
            lone_ups.append(
                {"t": run["start_ms"], "before": run["base"], "delta": run["step"]}
            )
            continue
        hours = (run["end_ms"] - run["start_ms"]) / 3_600_000
        run["amount"] = round(run["step"] * hours, 3)
        runs.append(run)
    # A rise with no matching fall (a sauna that drifts up while it heats,
    # a cooktop that drops one burner and then the rest) is still one change
    # from the rise until the reading falls back.
    for up in lone_ups:
        if up["delta"] < big:
            continue
        block = _block(pts, up)
        if block is not None and not any(
            same_span(block["start_ms"], block["end_ms"], r["start_ms"], r["end_ms"])
            for r in runs
        ):
            runs.append(block)
    return merge_cycling(runs)


# A run has ended once the reading falls below its base plus this share of
# its step.
FALL_SHARE = 0.35
# Only a rise this big a share of the readings' range starts a block: a high
# load, not one of the small ones that come and go underneath.
BLOCK_SHARE = 0.2
# A block drawing more than this many times its rise had something else
# come on top of it; its fall must be at least this share of the rise.
BLOCK_MAX_DRAW = 1.6
BLOCK_MIN_FALL = 0.5


def _went_off(pts: list[tuple[float, float]], run: dict[str, Any]) -> bool:
    """Whether the reading fell back near the run's base, and stayed there for
    two readings, somewhere between its rise and its fall."""
    line = run["base"] + FALL_SHARE * run["step"]
    below = 0
    for t, v in pts:
        if t <= run["start_ms"]:
            continue
        if t >= run["end_ms"]:
            break
        below = below + 1 if v < line else 0
        if below >= 2:
            return True
    return False


def _block(pts: list[tuple[float, float]], up: dict[str, Any]) -> dict[str, Any] | None:
    """The change that starts at a rise and lasts until the reading falls back
    near where it was before: {start_ms, end_ms, step, amount, base}, with
    `step` the average draw above that base. None while it is still on, or
    if it is shorter than a step must hold or longer than one appliance."""
    base, size, start = up["before"], up["delta"], up["t"]
    line = base + FALL_SHARE * size
    energy, end, last = 0.0, None, None
    inside = [(t, v) for t, v in pts if t >= start]
    for (t, v), (t_next, _v) in zip(inside, inside[1:], strict=False):
        if v < line:
            end = t
            break
        energy += (v - base) * (t_next - t) / 3_600_000
        last = v
    if end is None or last is None or not HOLD_MS <= end - start <= BLOCK_MAX_MS:
        return None
    fall = last - next(v for t, v in inside if t == end)
    hours = (end - start) / 3_600_000
    if energy / hours > BLOCK_MAX_DRAW * size or fall < BLOCK_MIN_FALL * size:
        return None
    return {
        "start_ms": int(start),
        "end_ms": int(end),
        "step": round(energy / hours, 3),
        "base": round(base, 3),
        "kind": "on_off",
        "amount": round(energy, 3),
        # Held high from rise to fall: not a thermostat's cycle to merge.
        "block": True,
    }


def merge_cycling(
    runs: list[dict[str, Any]],
    gap_ms: float = CYCLE_GAP_MS,
    tolerance: float = CYCLE_TOLERANCE,
) -> list[dict[str, Any]]:
    """Join runs of about the same step, each starting within `gap_ms` of
    the last one's end, into one block with their total energy and
    `cycles`. A kettle boiled during an oven's block (inside a run, not
    after it) stays its own run."""
    out: list[dict[str, Any]] = []
    for run in sorted(runs, key=lambda r: r["start_ms"]):
        block = next(
            (
                b
                for b in reversed(out)
                if not run.get("block")
                and not b.get("block")
                and 0 <= run["start_ms"] - b["end_ms"] <= gap_ms
                and abs(run["step"] - b["step"]) / max(run["step"], b["step"])
                <= tolerance
            ),
            None,
        )
        if block is None:
            out.append(dict(run))
            continue
        cycles = block.get("cycles", 1) + 1
        block["step"] = round((block["step"] * (cycles - 1) + run["step"]) / cycles, 3)
        block["end_ms"] = run["end_ms"]
        block["amount"] = round(block.get("amount", 0) + run.get("amount", 0), 3)
        block["cycles"] = cycles
    return out


def near_runs(start_ms: float, end_ms: float, runs: list[dict], slack_ms=120_000):
    """Whether a span starts or ends at one of the runs' edges: the same move
    an on/off pair already explains."""
    edges = [r["start_ms"] for r in runs] + [r["end_ms"] for r in runs]
    return any(
        abs(start_ms - e) <= slack_ms or abs(end_ms - e) <= slack_ms for e in edges
    )


def match_span(
    runs: list[dict], start_ms: float, end_ms: float
) -> dict[str, Any] | None:
    """The on/off run that a span was drawn around, if any."""
    slack = max(120_000, 0.1 * (end_ms - start_ms))
    best = None
    for run in runs:
        off = abs(run["start_ms"] - start_ms) + abs(run["end_ms"] - end_ms)
        if (
            abs(run["start_ms"] - start_ms) <= slack
            and abs(run["end_ms"] - end_ms) <= slack
            and (best is None or off < best[0])
        ):
            best = (off, run)
    return best[1] if best else None


def same_span(a_start: float, a_end: float, b_start: float, b_end: float) -> bool:
    """Two spans that start and end at about the same times."""
    slack = max(120_000, 0.1 * max(a_end - a_start, b_end - b_start))
    return abs(a_start - b_start) <= slack and abs(a_end - b_end) <= slack


def already_known(change: dict, known: list[tuple[float, float | None]]) -> bool:
    """Whether a change is covered by a known span (an annotation or an
    earlier prompt). An appliance's on/off counts only when its own span is
    known: a long dryer run doesn't hide the kettle that ran on top of it."""
    start, end = change["start_ms"], change["end_ms"]
    for k_start, k_end in known:
        k_end = k_start if k_end is None else k_end
        if k_start > end or k_end < start:
            continue
        if change.get("kind") != "on_off" or same_span(start, end, k_start, k_end):
            return True
    return False
