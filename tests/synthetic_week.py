"""A synthetic week of a gas meter and household power, shaped like the real
house in docs/analysis/real-usage-shapes.md (no real data):

- Gas: a 2 ft³ meter read in a fixed 12.5 min cycle of six packets. The
  furnace fires for 2–11 min at 50–85 ft³/h with 8–13 min pauses through
  the evening and night (about 65 bursts a day), and stops around midday.
  Three showers and six long isolated burns come in the quiet middays.
- Power, one reading a minute: a 620 W floor with noise, a 300 W cycler
  (7 min every 25), a 130 W fridge, an oven element cycling at 2.8 kW in
  hour-long blocks, kettles, a lunch on the hob, the sauna once, and two
  long loads (evening lights and TV, overnight heat tape).
"""

from __future__ import annotations

import random

M = 60_000
H = 60 * M
DAY = 24 * H
T0 = 1_765_152_000_000  # Mon 8 Dec 2025, 00:00 UTC
WEEK = 7 * DAY

GAS = {
    "unit_of_measurement": "ft³",
    "device_class": "gas",
    "state_class": "total_increasing",
}
POWER = {
    "unit_of_measurement": "W",
    "device_class": "power",
    "state_class": "measurement",
}
PACKET_GAPS_S = [90, 75, 150, 105, 75, 255]


def gas_burns(seed: int = 7) -> tuple[list[tuple[int, int, float]], list[int]]:
    """([(start_ms, end_ms, ft³ per hour)], start of each shower or long
    isolated burn)."""
    rnd = random.Random(seed)
    burns: list[tuple[int, int, float]] = []
    t = T0
    while t < T0 + WEEK:
        hour = (t - T0) % DAY / H
        if 10 <= hour < 15:
            # Sun on the house: no heating at midday.
            t = t - (t - T0) % DAY + 15 * H
            continue
        length = min(11, max(2, rnd.lognormvariate(1.4, 0.35))) * M
        rate = rnd.uniform(50, 85)
        burns.append((int(t), int(t + length), rate))
        t += length + rnd.uniform(8, 13) * M
    isolated = []
    for day in range(7):
        noon = T0 + day * DAY
        if day in (0, 3, 6):  # a shower: 18 ft³ in 12.5 min
            start = noon + 11 * H
            burns.append((start, int(start + 12.5 * M), 18 / 12.5 * 60))
            isolated.append(start)
        # A long burn after a quiet spell: 14–24 ft³ in 15–18 min.
        start = noon + 13 * H + rnd.randrange(0, 60) * M
        length = rnd.uniform(15, 18) * M
        if day < 6:
            burns.append((start, int(start + length), rnd.uniform(14, 24) / length * H))
            isolated.append(start)
    return sorted(burns), sorted(isolated)


def gas_points(seed: int = 7) -> list[tuple[float, float]]:
    """Readings as Home Assistant records them: only when the meter has
    counted another 2 ft³, at a packet."""
    burns, _ = gas_burns(seed)
    reading = 872_600.0
    used = 0.0
    points = [(float(T0 - 6 * H), reading)]
    t = T0
    k = 0
    i = 0
    last = T0
    while t < T0 + WEEK:
        # Gas burned since the last packet.
        while i < len(burns) and burns[i][1] <= last:
            i += 1
        for start, end, rate in burns[i : i + 3]:
            overlap = min(end, t) - max(start, last)
            if overlap > 0:
                used += rate * overlap / H
        steps = int(used // 2)
        if steps:
            reading += 2 * steps
            used -= 2 * steps
            points.append((float(t), reading))
        last = t
        t += PACKET_GAPS_S[k % 6] * 1000
        k += 1
    return points


def power_points(seed: int = 11) -> list[tuple[float, float]]:
    rnd = random.Random(seed)
    points = []
    for m in range(-6 * 60, 7 * 24 * 60):
        t = T0 + m * M
        minute = m % (24 * 60)
        day = m // (24 * 60)
        w = 620 + rnd.gauss(0, 12)
        if m % 25 < 7:  # the 300 W cycler
            w += 300
        if (m + 11) % 40 < 15:  # the fridge
            w += 130
        if 17 * 60 <= minute < 23 * 60 + 30:  # evening lights and TV
            w += 500
        if minute >= 22 * 60 or minute < 6 * 60:  # heat tape overnight
            w += 800
        # The oven element cycling on its thermostat, an hour at 18:00.
        oven = day in (0, 1, 3, 4, 6) and 18 * 60 <= minute < 19 * 60
        if oven and (minute - 18 * 60) % 4 < 2:
            w += 2800
        if minute in (7 * 60 + 30, 7 * 60 + 31, 15 * 60, 15 * 60 + 1):
            w += 1800  # kettle
        if day in (1, 2, 5) and 12 * 60 + 30 <= minute < 12 * 60 + 55:
            w += 3000  # lunch on the hob
        if day == 3 and 20 * 60 <= minute < 20 * 60 + 45:
            w += 6500  # sauna
        points.append((float(t), round(w, 1)))
    return points


WATER = {
    "unit_of_measurement": "gal",
    "device_class": "water",
    "state_class": "total_increasing",
}


def water_points(seed: int = 3) -> list[tuple[float, float]]:
    """A water meter read once a minute while it runs: 20 gal with each of
    the gas showers (day 0, 3 and 6 at 11:00, 12.5 min), a dishwasher's two
    fills in the evening, and taps and toilets through the day."""
    rnd = random.Random(seed)
    reading = 41_200.0
    points = [(float(T0 - 6 * H), reading)]
    for day in range(7):
        base = T0 + day * DAY
        events = []
        if day in (0, 3, 6):
            events.append((base + 11 * H, 12.5, 20))
        events.append((base + 19 * H + 30 * M, 3, 2))
        events.append((base + 20 * H + 10 * M, 3, 2))
        for hour in (7, 8, 12, 17, 18, 21):
            minute = rnd.randrange(0, 50)
            events.append((base + hour * H + minute * M, 1, rnd.choice([1, 1.6, 2])))
        for start, minutes, gallons in sorted(events):
            steps = max(1, int(minutes))
            for k in range(steps):
                reading += gallons / steps
                points.append((float(start + (k + 1) * M), round(reading, 1)))
    return points
