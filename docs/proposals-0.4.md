# Proposals for 0.4

Features the 0.3.2 persona testers asked for that are bigger than a fix.
Items 1 and 2 are built in 0.4.0 (see the README); the rest are not. Each has a short rationale and a sketch of how it
could work with what Annotations already has.

## 1. kWh and cost per annotation, from Home Assistant Energy prices

**Why.** Testers wanted to know what the sauna cost, not only that it used
10 kWh. 0.3.2 measures power annotations as energy and reads a cost meter
over the span, but only when the user ticks a cost sensor.

**Sketch.**

- Read the Energy dashboard's preferences (`energy/get_prefs`): each grid
  source's `entity_energy_price` or `number_energy_price`, or its cost
  sensor.
- For an annotation on a power or energy entity, price its energy over its
  span: with a price entity, integrate price × energy reading by reading
  (prices change by hour on time-of-use tariffs); with a fixed price,
  multiply.
- Store nothing new: show "10.2 kWh · ≈ $1.84" in the editor, List and
  readout, computed on request like today's `≈` estimates.
- Gas: the same with the gas source's price (per ft³ or m³).
- Limits: solar self-consumption is free but the grid meter can't tell;
  say "at grid price".

## 2. Totals per label and period

**Why.** "How much did showers cost this month?" The Library knows each
label's typical size, not its total.

**Sketch.**

- A **Totals** view in the Library: pick a period (this month, last 30 d,
  a custom range); each known label on each entity lists its count, total
  amount and total energy or cost (from proposal 1), and its share of the
  meter's use in that period.
- Server side: one websocket command `annotations/totals` that groups
  stored parts (and `≈` estimates where none are stored) by
  `label_key` and entity over the period. One-offs are included in totals
  (they happened) but marked.
- Export as CSV.

## 3. Before/after comparison around a marker

**Why.** "Furnace filter changed" and "new shower head" are moments whose
point is the difference they made.

**Sketch.**

- On a moment, **Compare before / after**: the same length of time on both
  sides (default 7 days each, adjustable), on each meter the annotation
  has (or the meters on screen for a general one).
- Show per-day averages side by side, with the change in % and a small
  paired chart (before in grey, after in colour, aligned by time of day).
- Normalise heating by degree-days when an outdoor temperature sensor is
  configured (the analysis showed gas tracks outdoor temperature and sun
  closely), and say so; otherwise warn that weather differs.
- Saved nowhere; the comparison is recomputed when opened.

## 4. Night or base-load view

**Why.** The house's always-on load (550–690 W at night here) is larger
than most appliances and invisible in a day chart.

**Sketch.**

- A **Base load** strip per power sensor: for each night (midnight–5 am by
  default) its 2nd percentile and median, as a 30- or 90-day trend.
- Mark annotations that coincide with a step in the base load ("new
  freezer", "dehumidifier on"), and offer "What changed?" when the night
  floor moves by more than 10% for three nights running.
- For meters: night use per night (the gas pilot, a dripping tap on the
  water meter).

## 5. Where usage went: share per label against unlabelled

**Why.** Testers wanted a ranking: "the sauna is 18% of my electricity,
unlabelled is 61%".

**Sketch.**

- For a meter and a period: total use; the sum of each label's
  annotations' amounts (by stored parts, so a shower's gas and water each
  count on their own meter); "unlabelled" is the rest.
- A horizontal bar per label, sorted by share, with counts; the
  unlabelled bar opens the timeline with **Show unlabeled changes** on,
  biggest first, to label more.
- Power: energy over each annotation's span includes the base load, so
  subtract the night floor (proposal 4) before sharing, and say so.

## 6. Voice phrases that work with Home Assistant's built-in agent

**Why.** Today voice needs an LLM conversation agent with the Annotations
tools. Most installs use Home Assistant's own intent agent (Assist without
an LLM).

**Sketch.**

- Ship custom sentences (`custom_sentences/en/annotations.yaml` through an
  `intent_script`-style registration in the integration) with intents:
  - `AnnotationsMarkNow`: "mark that", "note that {label}" → a general
    moment now, like the Mark now button;
  - `AnnotationsLabelLast`: "that was the {label} [on the {meter}]" →
    `annotations.annotate_change` with `when: just now`;
  - `AnnotationsNote`: "note {label} {when}" with a wildcard label and a
    `when` list ("this morning", "yesterday afternoon", "an hour ago"),
    parsed by `when.py` as the quick note does.
- Meters as a `{meter}` list built from entities that have annotations,
  with their names and aliases.
- Responses read back what was saved ("Noted: shower, 18 cubic feet, at
  7:22"); a failed match says what it heard.

## 7. Sharing or exporting one annotation with its chart

**Why.** "Send the plumber what the water meter did." 0.3.2 adds a link to
an annotation, but it only opens in this Home Assistant.

**Sketch.**

- **Share** in the editor: renders the annotation's charts (each entity's
  history over the span with a margin, the band, its label and amounts)
  to an SVG, then a PNG in the browser (the chart is already SVG), and
  offers it through the Web Share API, with a download fallback.
- **Export** as a small self-contained HTML or JSON: the annotation, its
  parts and the history points of its span, so it can be attached to an
  email or issue without Home Assistant access.
- Nothing leaves Home Assistant unless the user shares the file; no
  public URL is created.
