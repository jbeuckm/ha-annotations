# What real household usage looks like

An analysis of one household's real meter data, to check what shapes of
usage actually occur and how the integration's change detection and
starter guesses handle them. All times are local clock times. The solar
gateway's entities are written as `sensor.<gateway>_…`.

## The data

| Source                                                                                                                    | Span                                                               | Cadence                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `sensor.gas_meter_reading` (cumulative ft³, rtlamr radio) and `sensor.gas_meter_last_seen`                                | 3.0 days                                                           | one packet every 75–255 s                                                                                   |
| `sensor.grid_power`, `grid_import_power`, `grid_export_power`                                                             | 3.0 days                                                           | about 1 a minute                                                                                            |
| Solar gateway: `current_power_consumption`, `total_consumption_ct_power`, `current_power_production`                      | 10.5 days, with two gaps of 3–6 h                                  | about 1 a minute (62 s)                                                                                     |
| `purpleair_temperature` (outdoor), `front_porch_temperature_1/2`, `downstairs_thermostat_temperature`, living-room sensor | 10.5 days                                                          | minutes                                                                                                     |
| The utility's gas statistics (`xcel:gas`)                                                                                 | 4 years, to early November                                         | hourly in form, but each day's total is spread evenly over its hours: only good as daily and monthly totals |
| Annotations store                                                                                                         | 2 real annotations: "Sauna" on household power and "Shower" on gas |                                                                                                             |

The gas meter and grid sensors have only 3 days of history, so the 7-day
counts below are measured over 3 days and scaled up.

## Gas

### Reporting interval and resolution

- **Resolution: 2 ft³.** Every change between readings is 2, 4 or 6 ft³.
- **Packets come in a fixed 12.5-minute cycle of six:** 90, 75, 150, 105,
  75 and 255 s apart (median 105 s, longest regular gap 4.25 min). The
  reading only changes in Home Assistant when the meter has counted another
  2 ft³, and then within a second of a packet.
- So a burst's **start is only known to within one packet gap (1.25–4.25
  min)**: the gas burned somewhere between the packet before the first
  increase and that increase. The integration only sees the reading's
  changes, not the packets, so it cannot know this. Some of its changes
  come out 0–2 min long when the real burn took 3–5 min.
- At 2 ft³ a step, the meter can't show a rate below about 10 ft³/h within
  one 12.5-minute cycle.

### Heating cycles

Bursts were found by splitting the packet stream wherever more than 4.5 min
passed without an increase. That is just over the longest packet gap, so a
pause of one packet does not split a burst.

|                                                         | Median   | Middle half | 90th percentile |
| ------------------------------------------------------- | -------- | ----------- | --------------- |
| Size                                                    | 4 ft³    | 4–7.5 ft³   | 10 ft³          |
| Duration (packet before the burst to its last increase) | 4.2 min  | 3–5.8 min   | 11 min          |
| Burn rate                                               | 64 ft³/h | 48–80 ft³/h | 87 ft³/h        |
| Off time before the next burst                          | 9.5 min  | 8–12.5 min  | 19.5 min        |
| Start-to-start spacing at night                         | 13 min   | 12.5–17 min |                 |

- 202 bursts in 3 days. 65% are under 6 ft³; together they are 39% of the gas.
- The burner fires at about 60–80 ft³/h (about 60–80 kBTU/h). It runs for
  a few minutes, 3–5 times an hour, all night and every evening.
- **Outdoor temperature:** without sun, use falls about 0.7 ft³/h for each
  °F warmer (24–45 °F seen; noisy, since there are only 71 hours). On a
  sunny day, gas stops entirely from late morning to mid-afternoon (2.4 h
  and 3.4 h on the two sunny days) even at 33–45 °F: solar gain does more
  than air temperature. On the overcast last day it kept cycling through
  midday. Hourly use and burst counts (0–5 an hour) are in
  `furnace-vs-temperature.png`.
- `front_porch_temperature_1/2` read 50–68 °F while the air was 25–45 °F,
  and follow the sun. They are not outdoor air temperature. Use
  `purpleair_temperature`.
- The indoor thermostat sensor held 63–65 °F all day, with no visible night
  setback.

### The shower (verified)

The annotation "Shower" (17:21:09–17:33:39 on day 1, 18 ft³, on
`sensor.gas_meter_reading`) matches the meter exactly. The reading rose
872602 → 872620 ft³ in seven increases, at 17:21:09 and 17:33:39 and five
times in between. The packet before the first increase was at 17:16:54, so
the burn began between 17:17 and 17:21. That gives 18 ft³ in 12.5–17 min,
about 65–85 ft³/h. No gas burned for the next 53 min (see `gas-shapes.png`).
Household power was 200–450 W above its floor during the shower. That is one
example only, and it could be the unrelated ~300 W cycler described below.

### Water heating versus heating

- **The burn rate is no help.** The shower burned at the same 60–85 ft³/h
  as the heating bursts, so the water heater can't be told apart by rate.
  A tank heater's recovery would continue after the shower ends; this burn
  stopped when the shower did, which suggests a tankless or combi unit.
- **What differs is length and isolation.** The shower was one continuous
  burn of 18 ft³ over 12–17 min, with silence on both sides. Heating
  bursts are 2–10 ft³ over 2–11 min, with 8–13 min gaps between them. 17
  bursts were 12 ft³ or more; most are heating, as their 5–15 min gaps show.
  Four were isolated like the shower: 24 ft³ in 18 min after 57 min of no
  gas, 14 ft³ in 17 min after 107 min, 16 ft³ after 163 min, and 22 ft³
  after 52 min. Those may be hot water, or the first long heating call
  after a quiet spell. Gas alone can't settle which.
- The integration groups gas at a 10-minute gap (`GAP_MINUTES`). Heating
  pauses are shorter than that about half the time, so it **merges
  successive heating bursts into 25–71 min "changes" of 16–52 ft³**. Those
  look more like a shower than the shower itself does.

### Baseline (pilot)

The longest stretch without a single increase was 205 min, midday, on a
sunny day. The meter moved less than 2 ft³ in that time, so any steady
burner (a pilot, standby losses) uses **under 0.6 ft³/h**. The meter can't
see it, and the integration needn't model it. The utility's monthly totals
put summer use (no heating) at 40–45 ft³/day: water heating plus whatever
else burns steadily. Winter months are 450–700 ft³/day. These 3 days
averaged 376 ft³/day, at about 31 °F.

## Power

### Which sensor

- `sensor.grid_power` is exactly household consumption minus solar
  production (identical in every minute compared).
  `grid_import_power` and `grid_export_power` are its positive and negative
  halves.
- Solar peaks at 6–8 kW. On sunny days the house exports for most of the
  middle of the day (about two-thirds of the sunny minutes compared). Then **`grid_import_power` is 0
  and hides every appliance**. `grid_power` keeps the appliances' steps but
  adds the solar ramp, and 1-minute jumps of over 250 W when clouds pass.
- **Use the solar gateway's `current_power_consumption` (or
  `total_consumption_ct_power`, which is the same reading) for
  appliances.** It has 10 days of history where the grid sensors have 3,
  and the sun does not affect it.

### Baseline

- The night floor (2nd percentile, midnight–6 am) is 550–690 W. The night
  median is 800–1000 W. The always-on load is high, so a 100 W change is
  only a sixth of the floor.

### Cycling loads (fridge-like)

These are layered on top of the floor all day and night (`power-shapes.png`):

- **About 300 W, on for about 5–10 min, every 25 min or so.** The
  autocorrelation of night power peaks at a 25-minute lag. Pairs found:
  median step 310 W. Its period and size are too regular for people. It
  does not line up with the gas bursts (see below). It could be a freezer
  or another compressor; it is not identified.
- **About 100–150 W cycles**, 5–30 min long, 6–20 min apart: likely the
  fridge compressor. At one reading a minute, under the 300 W cycler and
  over a 600 W floor, their duty cycle can't be measured reliably.

### Big appliances

| Shape                                                              | Size                                 | Length                                     | Seen                  |
| ------------------------------------------------------------------ | ------------------------------------ | ------------------------------------------ | --------------------- |
| Sauna (annotated)                                                  | 6–7 kW flat block                    | 45 min, sometimes a 4 min pre-run          | 1 long run in 10 days |
| Heating element cycling on its thermostat (electric dryer or oven) | 2–3.5 kW, switching every 1–3 min    | 45–90 min blocks, sometimes three in a day | most days             |
| Cooking at dinner                                                  | 2.5–4.5 kW, short blocks and cycling | 20–45 min                                  | several evenings      |
| Short spikes (kettle, microwave, toaster)                          | 1–2.5 kW                             | 1–3 min                                    | daily                 |
| EV charging                                                        | none                                 |                                            |                       |
| Air conditioning                                                   | none (December)                      |                                            |                       |

At one reading a minute, the element cycling shows up as alternating high
and low readings. The integration's edge pairing turns each cycle into its
own 1–4 min "appliance" of 1.5–3.5 kW: 72 in 7 days, every one guessed
"kettle". A dryer and an oven look the same here; only time of day and
how long the blocks are separate them.

## Gas and power together

There is no electrical signature of the gas burner at this resolution.

- Averaged over all 202 gas bursts, household power around a burst's start
  moves by under 100 W, within the noise.
- A ≥ 250 W power step comes within ±5 min of a gas burst's start 43% of
  the time. A random moment gets 44%. Steps of 600 W and more are no better
  than chance either.

So the heating appliance draws under about 100 W (an ECM blower, or a boiler
with a small pump). The 300 W cycler is not the furnace. Grouping gas
changes with power changes on this house would only find coincidences.

## The integration's own detection on this data

Run like the timeline's `annotations/changes` call: `detect_changes` with
`settle_ms=0`, `GAP_MINUTES` 10, `LEVEL_MIN_SHARE` 0.25, `small=True`, the
default `min_steps` 3; annotated changes removed with `covered`; guesses
from `suggest` with the real annotation store. The code is the committed
`HEAD`, run with Home Assistant stubbed as in `tests/conftest.py`.

| 7-day chart                             | Changes found          | Unlabelled | With a starter guess                                                                         | Shown (largest 20)                            |
| --------------------------------------- | ---------------------- | ---------- | -------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Gas (3 days of data)                    | 57 (≈ 130 per 7 days)  | 56         | 49: furnace cycle 37, shower (water heater) 12                                               | 20, of which 15 are first-guessed as a shower |
| Household power, solar gateway (7 days) | 902                    | 896        | 749: fridge cycle 445, microwave 151, kettle 106, oven 35, EV charging 10, air conditioner 2 | 20, every one a 7–24 h on/off pairing         |
| `grid_power` (3 days)                   | 377 (≈ 880 per 7 days) | 377        | 312                                                                                          | 20                                            |

For gas, `min_steps` sets the count: 161 unlabelled in 3 days at 1, 128 at
2, 56 at 3, 31 at 5 and 24 at 6.

What goes wrong:

1. **Gas: merged heating bursts look like showers.** In the 20 the chart
   shows, the first guess is a shower 15 times: 10 times the starter
   "shower (water heater)", and 5 times the owner's one "Shower" (at 0.4–0.5
   confidence). There was one real shower in the 3 days.
2. **Gas: the starter ranges don't fit.** "furnace cycle" expects
   3–15 ft³ over 5–25 min. Real cycles are 2–10 ft³ over 2–11 min. "shower
   (water heater)" expects 15–60 min. The real shower took 12–17 min, and
   the guess fits the merged 25–70 min heating runs better.
3. **Power: the biggest changes are bogus.** The chart keeps the 20 largest
   by energy. Edge pairing matches a rise with a fall up to a day later, so
   98 runs last over 6 hours. With a step of 0.5–2.6 kW over 7–24 h they have
   the most energy, and they fill all 20 slots. 10 are guessed "EV
   charging"; there is no EV. Every real appliance (the sauna aside, which
   is annotated) is crowded out.
4. **Power: element cycling becomes dozens of kettles** (see above).
5. **Power: one annotation gets copied everywhere.** The only power label,
   "Sauna" (a 6 kW block), is the first guess on 284 runs with a median
   step of 294 W, at a median of 0.19 confidence, and it ranks first anyway
   thanks to the own-label margin.
6. **Power: too many to label.** 128 unlabelled changes a day; 526 of the
   896 are at least the 300 W prompt minimum. Most are the 300 W cycler and
   the fridge.

## What can be told apart

| Shape                                         | Gas alone                                      | Power alone                                                                   | Both                                                                                             |
| --------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Heating burst vs no heating                   | Yes                                            | No: no electrical signature                                                   | Adds nothing                                                                                     |
| One heating burst vs the next                 | Yes, if bursts split at a 5 min gap (not 10)   | No                                                                            |                                                                                                  |
| Water heating (shower) vs a long heating call | Only by length and isolation, and not reliably | No                                                                            | No: neither shows on power. A water meter would settle it (a shower uses water, heating doesn't) |
| Pilot or standing load                        | No: under the meter's resolution               | No                                                                            |                                                                                                  |
| Sauna                                         |                                                | Yes: 6–7 kW flat block                                                        |                                                                                                  |
| Dryer vs oven                                 |                                                | No: both are 2–3.5 kW cycling elements; only time of day and pattern hint     |                                                                                                  |
| Element cycling vs kettle or microwave        |                                                | Yes, if cycles under 5 min apart with the same step are merged into one block |                                                                                                  |
| 300 W cycler vs fridge                        |                                                | Yes by size (300 W vs 100–150 W); neither is identified                       |                                                                                                  |
| EV, AC                                        |                                                | None present                                                                  |                                                                                                  |

## Recommendations

### Detection thresholds

- **Gas burst gap: 5 min**, not 10. That is longer than the longest packet
  gap (4.25 min) and shorter than most heating pauses (8–13 min). Where a
  `*_last_seen` or packet-time sensor exists, start a burst at the packet
  before its first increase.
- **Gas minimum: keep 3 steps (6 ft³) for prompts.** It drops 65% of
  heating bursts, which are not worth labelling one by one. For the chart,
  see below.
- **Power: pair a rise only with a fall within 3 h** (or reject any pair
  much longer than its step's typical appliances). That removes the 98
  runs of over 6 h, which now crowd out everything else.
- **Power: merge cycling.** Join on/off runs of about the same step that
  are under 5 min apart into one block, so a dryer or oven is one change,
  not 30 kettles.
- **Power minimum: 500 W for the chart and prompts on a whole-house
  sensor** with a floor this high. That keeps everything from kettles up
  and drops the fridge and the 300 W cycler, the bulk of the 896. Keep
  300 W for a plug or circuit sensor.
- **Prefer the household consumption sensor over `grid_power` or
  `grid_import_power`** when the house has solar. Say so in the entity
  picker or the docs.

### Starter library (gas)

- "furnace cycle": **2–10 ft³, 2–12 min** (was 3–15 ft³, 5–25 min).
- "shower (water heater)": **12–30 ft³, 8–25 min** (was 8–30 ft³,
  15–60 min). Only guess it for a burst with at least 20 min of no gas
  before it; otherwise offer "heating" first.
- Add a **"heating (several cycles)"** starter for merged runs of more than
  25 min that come in bursts, so they are not offered as showers.

### Guesses

- Don't let one own example outrank a starter on the own-label margin
  alone. Require at least 0.3 confidence (or 2 examples) before an own label
  is the first guess.
- Don't offer "EV charging" or "air conditioner" for runs that pass
  through the night with a step under 3 kW. Better still, once the pairing
  is capped at 3 h they never appear.

### What the default chart should show

- **Gas: the cumulative line, with heating collapsed.** In the heating
  season, shade stretches of regular bursts (bursts under 12 ft³ with gaps
  under 20 min) as one "heating" band with its total. Mark individually
  only bursts of 12 ft³ or more that come after at least 20 min of no gas.
  That would leave about 1–2 a day here, with the shower among them.
- **Power: the household consumption line, with the solar production line
  behind it when there is solar.** Mark individually only merged blocks of
  500 W or more lasting 2 min to 3 h. Rank them by step × duration _after_
  the 3 h cap, or by step. Leave the fridge-sized cycles unmarked, or
  reachable through a "show small changes" toggle (the `small` flag).
- **Starter guesses: show them only where one fits clearly** (confidence of
  at least 0.4 and ahead of the next by 0.1 or more). Gas bursts guessed
  "furnace cycle" and "shower (water heater)" both at 0.6 are a coin toss,
  and should show no guess.

## Plots

- `typical-day.png`: a whole day of gas rate, power, solar, grid and
  temperatures.
- `gas-shapes.png`: night heating, the shower, isolated long burns, and the
  sunny midday with no gas.
- `power-shapes.png`: night layers, the sauna, a cycling element, dinner
  cooking, and solar hiding a load on `grid_import_power`.
- `size-duration-histograms.png`: size, duration and off time of gas
  bursts; step size and duration of power on/off pairs; how long the
  integration's on/off runs last.
- `furnace-vs-temperature.png`: gas per hour and bursts per hour against
  outdoor temperature (sunny hours marked), and gas by hour of day.
- `detection-7-day-charts.png`: what the integration would mark on a
  7-day gas chart and a 7-day power chart.

## Limits

Gas and grid data cover only 3 days in one cold week, with 2 annotations.
Summer shapes (AC, no heating), a water meter, and the per-appliance identity
of the 300 W cycler are unknown. The power figures are at one reading a
minute, which smears anything shorter than about 2 min.
