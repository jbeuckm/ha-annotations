# Annotations

A Home Assistant integration for noting what happened on your sensors: "that
gas use was a shower", "the dryer ran 2–3 pm", "the temperature dropped
because the window was open". Annotations cover a time span or a single
moment, carry a label, tags and a note, and are linked to one or more
entities, or to none: a **general annotation** such as "on holiday",
"guests staying" or "furnace filter changed" is about the household, not a
sensor.

Nothing is annotated automatically. You add the integration once, then
annotate entities when you want to. If you like, Annotations can also notice
changes on entities you have annotated before and ask "what was that?", but
it only saves what you answer.

## Where annotations appear

Annotations works in Home Assistant's own screens, and you can run it
without its sidebar panel.

| Home Assistant screen                                                 | View                                                                                       | Create / edit                                                                           |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| **Calendar** (`calendar.annotations`): Calendar panel, calendar cards | every annotation, at the time it happened                                                  | create, edit, delete                                                                    |
| **To-do** (`todo.what_was_that`): To-do panel, to-do cards            | open "What was that?" prompts with best guesses                                            | rename an item to what it was to save it; check it off to dismiss                       |
| **Activity** (logbook)                                                | an entry when an annotation is made, on its first entity (a general one has its own entry) | —                                                                                       |
| **History**, Logbook, automations (`event.annotation`)                | created / updated / deleted, with label, entities and times                                | trigger automations on them                                                             |
| **Assist** (voice or chat)                                            | "what did I annotate today?"                                                               | "the gas just now was my shower", "what was that?"                                      |
| **Notifications** (mobile app)                                        | "What was that?" with the best guess                                                       | quick-label buttons, or type an answer on iOS                                           |
| **Actions** for scripts, automations, dashboard buttons, NFC tags     | —                                                                                          | `annotations.add`, `annotate_change`, `create`, `update`, `delete`                      |
| **Dashboards**: tile cards, any card                                  | —                                                                                          | the **Annotate** tile feature and button card, a quick-note text, a **Mark now** button |
| **More-info dialogs** (optional, off by default)                      | —                                                                                          | an **Annotate** button in every entity's dialog                                         |

Calendar is the only one of these that shows annotations at the time they
happened. Logbook and History show them when they were made, because Home
Assistant doesn't allow writing into the past there.

Home Assistant leaves sensors with a unit out of their own more-info
logbook and out of Activity filtered by entity, so for a meter or a power
sensor the entry shows in the unfiltered Activity panel, and as
`event.annotation`.

`annotations.annotate_change` labels the nearest change on an entity. On a
dashboard, a tile or button card can call it, so one tap says "that was the
shower":

```yaml
type: button
name: That was the shower
icon: mdi:shower
tap_action:
  action: perform-action
  perform_action: annotations.annotate_change
  data:
    entity_id: sensor.gas_meter
    label: shower
    when: just now
```

If there's no change to label, it saves nothing and says so.

`annotations.add` notes that something happened: now, at a time you give,
or over a span. It's for automations, scripts and NFC tags, where there's
no change to point at:

```yaml
# A moment now, on no entity.
action: annotations.add
data:
  label: Guests arrived
---
# Twenty minutes ago, on the water meter.
action: annotations.add
data:
  label: Watered the garden
  entity_id: sensor.water_meter
  when: 20 minutes ago
---
# The last 15 minutes, measured on gas and water.
action: annotations.add
data:
  label: Bath
  entity_id: [sensor.gas_meter, sensor.water_meter]
  duration: "00:15:00"
  tags: [hot water]
```

It takes `label`, `entity_id` (optional), `start`, `end`, `when` ("20
minutes ago", "at 3", "this morning"), `duration` (a span ending at `end`,
or now, or starting at `start`), `note`, `tags` and `one_off` (don't learn
from it: no suggestions, no Library entry), and returns the annotation. A
span on a meter is measured, as in the panel.

For example, to note each finished task of the
[Home Maintenance](https://github.com/TJPoorman/home_maintenance)
integration (its task sensors' `last_performed` changes when a task is
marked done):

```yaml
triggers:
  - trigger: event
    event_type: state_changed
conditions:
  - condition: template
    value_template: >-
      {{ trigger.event.data.entity_id in integration_entities('home_maintenance')
         and trigger.event.data.old_state is not none
         and trigger.event.data.new_state is not none
         and trigger.event.data.old_state.attributes.last_performed
             != trigger.event.data.new_state.attributes.last_performed }}
actions:
  - action: annotations.add
    data:
      label: "{{ trigger.event.data.new_state.name }}"
      tags: [maintenance]
      one_off: true
```

### Annotating from anywhere in Home Assistant

- **Annotate tile feature.** In a tile card's editor, **Add feature** →
  **Annotate**. Its button opens a small dialog: what happened, and when
  (now, the entity's last change with its amount, "16 gal · 7:35–7:42
  PM", or a time range), a note and tags. Recent labels are one tap.
  **Open in Annotations** goes to the panel with the editor filled in.

  ```yaml
  type: tile
  entity: sensor.water_meter
  features:
    - type: custom:annotations-annotate-feature
      label: Garden hose # optional: filled in
  ```

- **Annotate button card**, for any dashboard, with or without an entity:

  ```yaml
  type: custom:annotations-annotate-card
  entity: sensor.living_room_temperature # optional
  name: Note the temperature
  ```

- **Quick note**: `text.annotations_quick_note`. Typing into it (an
  entities card, a phone widget, `text.set_value` in an automation) saves an
  annotation; the first line is the label and the rest the note. A time
  phrase at the start or end of the first line sets when ("plumber fixed
  the water heater yesterday 2-4pm", "this morning: filter changed", "at
  3pm", "20 minutes ago"), never in the future, and "on <entity>" at its
  end attaches that entity ("shower on gas"). Without them it is a general
  moment now. The field is cleared once saved.
- **Mark now**: `button.annotations_mark_now` saves a moment now on the
  entities chosen in the options (or a general one), labeled "Something
  happened" or your own label, to fill in later. Handy on a wall tablet.
- **Links.** `/annotations?entity=sensor.gas_meter&start=-1h&end=now&new=1`
  opens the panel focused on that entity, zoomed to the span, with the
  editor filled in. `start` and `end` take ISO times, epoch seconds or
  milliseconds, `now`, or `-30m`, `-2h`, `-1d`; `label` and `note` fill
  those in; without `new=1` it only shows the span. A span ending `now`
  opens on a period ending now. `/annotations?annotation=<id>` opens the
  panel on one annotation; **Link to this annotation** in the editor copies
  it. As a dashboard button:

  ```yaml
  type: button
  name: Annotate the last hour of gas
  icon: mdi:tag-plus
  tap_action:
    action: navigate
    navigation_path: /annotations?entity=sensor.gas_meter&start=-1h&end=now&new=1
  ```

- **More-info button** (optional, off by default). **Settings → Devices &
  services → Annotations → Configure → Annotate button in more-info
  dialogs** adds an **Annotate** button to the header of every entity's
  more-info dialog. Home Assistant has no supported way to add one, so it
  hooks into Home Assistant's own dialog and may stop working after a Home
  Assistant update (the button just disappears; nothing else breaks).
  Tested with 2026.12.

Home Assistant's Logbook and History have no extension point for adding
an entry or a button, so there's no "Annotate" there; the more-info
button covers the same entities.

### General annotations

A general annotation is on no entity: "on holiday" from Friday to Sunday,
"guests staying", "furnace filter changed" at a moment. Use them for what
explains a whole period of readings rather than one change.

- **Make one** in the panel's **General** lane at the top of the timeline
  (drag across it for a span, tap for a moment), with **+ Add annotation**
  (a moment now, to edit), in the Calendar panel (a new event with no
  `Entities:` line), by voice ("note that we were away from Friday to
  Sunday"), or with `annotations.create` and no `entity_id`.
- **See them** as faint full-height bands (spans) or thin dashed lines
  (moments) across every chart in the period, in the General lane and the
  all-annotations lane, in the **List** tab (as "General"; tick **General
  only** to see just those), in the Calendar and in the Logbook.
- **Edit:** in the editor, untick every entity to make an annotation
  general, or type an entity id into **+ entity** to attach one.
- They never train the library of known changes and never cause a "What
  was that?" prompt.

### The Annotations panel and card

These are the one part Home Assistant has no screen for: a timeline graph
with every annotation in the period drawn on the entities' history. Home
Assistant has no supported way to draw bands on its own History or Energy
charts, and Annotations doesn't patch them.

- **Annotations panel** (sidebar). It opens on a timeline graph of the last
  24 hours, with 6 h / 24 h / 7 d / 30 d periods, zoom and pan. Every
  period rolls: it ends now and moves with the clock ("Last 24 h · Fri 3:00
  PM – now") until you page back. Every
  annotation in the period is a band. Each entity that has annotations in
  view gets its own chart; **+ Add entity** plots another one, and ✕ hides
  one. A chart stays while you zoom, page or switch tabs, for the visit.
  On a first visit, with no chart yet, one click opens **★ Favourites**,
  **Energy meters** (the Energy dashboard's consumption meters: grid
  import, gas, water, devices; not export, return or solar production),
  **Entities with annotations** or a **Recent** entity, or **Choose
  entities…** opens the picker. The same buttons stay under the charts.
  - **Recent ▾** lists entities newest first: those you opened in this
    browser and those whose annotations changed lately.
  - **Favourites.** The ☆ beside a chart's name, a picker row, an entity
    in the editor or the Annotate dialog stars it (★). Favourites are kept
    in Home Assistant, the same for everyone; only an admin can change
    them. They come first wherever entities are chosen, then meters
    (energy, power, gas, water), then entities with annotations, then
    recent ones.
  - **Compare with…** (top right) sets the period beside the previous
    one of the same length, the same time last week, month or year, or a
    custom start. Each chart draws the past one as a faint dashed line
    and says the difference ("vs last week: +12 ft³ (+18%) · +$0.13"; ≈
    where the past side is priced at a price from another time). The
    editor has the same for an annotation's span.
  - **Drag across a chart** (mouse or touch) to annotate a span, or tap to
    annotate a moment. A drag may start on an existing band: it makes a
    new annotation over it. Tap a band without moving (anywhere in it,
    also on its line) to edit or delete it. A tip says this until you
    dismiss it; **How to annotate** brings it back.
  - **Undo.** Saving or deleting shows Home Assistant's toast with
    **Undo**: a new annotation is deleted again, an edited one goes back
    to how it was, a deleted one comes back (with a new id).
  - **‹ › − +** go back or forward half the period, or zoom; their
    tooltips say by how much ("Back 12 h").
  - **Axes.** Each chart has times along the bottom, sized to the period
    (every 1–3 hours over a day, dates over a week or a month), in Home
    Assistant's time zone and 12/24 h setting, with faint lines at
    midnight and a mark at "now". Values are on the left with the unit. A
    meter (gas, water, energy) is labeled with how much it has gone up
    since the period's start ("+20 ft³"), since its reading (12,431 ft³)
    changes only in its last digits; the row header gives the period's
    total and the current reading. A meter opens as **Bars**: its usage
    per hour (per day over 7 days or more), so a shower stands out on a
    week of furnace use. **Total** shows its running total as a line
    instead; the choice is remembered per chart in this browser, and
    **Bars | Total** in the toolbar sets every meter. Power and other
    sensors stay lines. Each meter is drawn in its Energy dashboard
    colour (electricity blue, gas red, water cyan, from Home Assistant's
    theme), lightened or darkened where a theme needs it to read.
  - **Dragging across bars** says the span's amount and its cost at
    today's price as you drag ("33 gal · ≈$0.33 · 9:29–10:03 AM"), and
    the span snaps to the meter's readings, not to the bars' edges.
  - **Readout.** Hover (desktop), press and hold (touch), or focus a chart
    and use the arrow keys to read the time and value anywhere; over a
    band or a change it also says what it is: "shower · 10:06–10:18 ·
    12 min · 12 ft³". Over more than a day, times carry their day ("Tue
    7:56–8:05 PM"). It stays inside the chart on a phone, and lifting
    your finger after press-and-hold opens nothing. Enter notes a moment
    there.
  - **Labels** sit above the plot, never on the line, with their amount
    ("shower · 12 ft³"). When crowded they shorten to one word, and then
    to a small marker; the readout gives the full text.
  - **Snap to change** narrows a rough selection to the change that best
    covers it, and leaves you typing in the label. A long selection that no
    single change covers (a whole afternoon) is kept, with **Snap to the
    biggest change inside** offered. The selection on the chart moves
    with it, and on several meters each ticked meter's chart highlights
    its own change.
  - The panel also has a **List** tab, searched as you type across labels,
    notes, tags and entity names and ids, with matches highlighted and a
    date range (each item with its date and each meter's amount, "Water
    meter 20 gal · Gas meter 18 ft³"; opening one jumps the timeline
    there), **Totals** (see below), the **Library**, **What was that?**
    (only while its prompts are on: tick them in **Settings**) and
    **Settings**. ← → move between the tabs.
  - **Power** annotations are energy: the sauna is "10.2 kWh", with "avg
    6.8 kW · peak 7 kW" in the readout and the editor. Energy and cost
    meters are measured over the annotation's span (or the power sensor's
    own run).
  - **One-off (don't learn from it)** in the editor (the plumber's
    visit): saved and shown, but kept out of the Library and its guesses.
  - To use only Home Assistant's own screens, turn off **Show Annotations
    in the sidebar** in the options.
- **Zoom.** Ctrl/⌘ + scroll (or a trackpad pinch) zooms around the
  pointer; on a phone, pinch with two fingers. **−** and **+** zoom around
  the middle, and **Reset zoom** goes back to the period. **Zoom to
  selection** in the editor, or **Zoom to this** in a held readout,
  zooms to a band or change with room either side. Pan by dragging the
  time axis, with ‹ ›, Shift + scroll, or two fingers on a phone;
  Shift + drag on the time axis zooms to that span. Keys on a focused
  chart: + − zoom, [ ] pan, Z zooms to the readout. Zoomed in far
  enough, each reading is a dot, and the value axis fits what's in view.
  The period is kept in the address (`#from=…&to=…`), so Back and Forward
  step through where you've been.
- **Focus** on a row shows that entity alone, about 60% of the screen
  tall, with the General lane above and the other charts as thin strips
  of their changes below; **‹ All charts** goes back. **Full screen**
  fills the screen (Escape leaves).
- **Taller charts.** Each row's height menu (the ↕ icon) has Small,
  Medium, Large and Extra large, or drag the
  bar under a chart (or focus it and use ↑ ↓). The height is remembered
  per entity in this browser, and taller charts get more value labels.
- **Adding entities.** **+ Add entity** opens a picker: search name,
  entity id, area and device; filter by area, type (only the kinds you
  have), device and label; tick several, or **Add all temperature in
  Basement**. Presets add your favourites, the usage meters, everything
  with annotations, the Energy dashboard's sensors (read from its
  settings, never changed) or the watched entities. The list is grouped:
  Favourites, Meters (energy, power, gas, water), With annotations,
  Recent, then the rest. **Home Assistant labels** work for grouping your
  own sets: give entities a label in Home Assistant (Settings → Labels)
  and the picker lists each label with **open all**, beside the Label
  filter. Annotations reads labels and never changes them. Unavailable
  entities and those that
  can't be charted are hidden (**Show unavailable** shows the former).
  Keyboard: type to search, ↑ ↓ to move, Space to tick, Enter to add.
  Tapping an entity in an annotation (List, editor, readout) adds its
  chart.
- **Views.** **View → Save these charts as a view…** names the current
  set of charts; pick it again from the menu. The last view is
  remembered. Views are kept in Home Assistant, so they follow you to
  other browsers (an admin saves them; others keep theirs in the
  browser). Views saved in a browser by an earlier version are added
  once, the first time the panel opens there.
- **Handles.** A new selection, a snapped span or an annotation open in
  the editor has a handle on each edge. Drag one to move that edge; it
  snaps to the nearest reading, Alt (Option) places it freely, Shift
  snaps to the nearest change edge. A tip gives the time as you drag, and
  Escape puts it back. Drag the band itself to move both edges. A focused
  handle moves a reading at a time with ← →, ten with Shift. On several
  meters it's one shared span: a handle on any chart moves it on all, and
  each meter's amount is measured over its own change near it, updating as
  you drag. The editor's Start and End follow, and the handles follow
  them.
- **Moments and ranges.** A tap (or a press that barely moves) notes a
  moment: a thin dashed line with a diamond, never a box, here and in the
  General lane, the card and the calendar (an instant event). Its readout
  gives one time, with no amount or length. In the editor a moment has
  an **At** time and **Make it a range**; a range has **Make it a
  moment**. Shift + drag a moment's handle to pull it out into a range.
  Very short ranges stay a band at least 4 px wide with their length in
  the label.
- **Dashboard card.** `custom:annotations-card` shows the same timeline for
  chosen entities, with drag-to-annotate and **+ Add annotation**. Charts
  can be zoomed and resized as in the panel; `chart_height` sets their
  height (S, M, L, XL or px):

  ```yaml
  type: custom:annotations-card
  title: Utilities
  entities:
    - sensor.gas_meter
    - sensor.grid_power
  hours_to_show: 24
  chart_height: M
  ```

## Cost per annotation

Where an amount is shown, so is what it cost at the prices in Home
Assistant's **Energy dashboard**: "18 ft³ · $0.21" in the editor, the
List, the chart's labels and readout, a tile's or more-info's "Its last
change", the Library (a typical amount at the current price), and the
calendar and logbook text. On meters of different kinds (a shower's water
and gas) each gets its own cost and the annotation a total ("· total
$0.47"); on two meters of one kind it has one price (below).

- **Prices** are read from the Energy preferences (`energy/get_prefs`,
  through Home Assistant's energy manager), never written. For the grid,
  gas and water sources:
  - a **fixed price** (per kWh for electricity, per the meter's unit for
    gas and water);
  - a **price entity**: its recorded state at the annotation's time, so a
    seasonal or time-of-use price is the one in force then. The unit after
    the "/" ("USD/kWh", "$/CCF") is what it's per;
  - or a **cost entity** with its meter: the price is the cost's rise over
    the meter's rise around the annotation (at least an hour).
- **Which price.** A meter is priced by the Energy source it is the meter
  of, or that shares its device, or whose meter it feeds or is fed by (a
  Riemann sum or utility meter's `source`, so a power sensor is priced as
  the kWh meter it integrates). Units are converted: Wh and kWh (a power
  sensor's amount is its energy); ft³, m³ and CCF; gal and L.
- **One event, one price.** An annotation on several meters that measure
  the same thing (an EV charge on the EV charger and on grid import, a
  heat-cable note on the cable and on House power) is priced from one of
  them: the **most specific**. That's a device or sub-meter before a
  circuit, and a circuit before the whole house. It is never counted twice.
  - Whole house: the Energy dashboard's grid, gas and water source meters,
    their power and cost sensors, and sensors on the same device or
    integrating them. A sensor outside the Energy dashboard named like the
    whole house ("House power", "Home consumption", a solar gateway)
    counts as the whole house too.
  - Devices: the Energy dashboard's **Individual devices** (electricity,
    gas and water), each inside the meter its "upstream device"
    (`included_in_stat`) names; one with others inside it is a circuit.
    Any other meter or plug is a device, unless its name says "circuit"
    or "panel".
  - A device's use is priced at its kind's price: an energy device at the
    electricity price in force over its span (each part at its own
    time-of-use price), a gas or water device at the gas or water price.
  - Where several of a carrier's meters are equally specific in the whole
    house, a cost meter (a monetary total) counts, then the Energy source
    meter, then the largest.
  - It says so plainly: "EV charger 20.1 kWh · $6.04 at grid price · Grid
    import 21 kWh · priced from: EV charger" in the List, "$6.04 priced
    from: EV charger" in the editor, and the same in Totals and the
    chart's readout. A meter that doesn't price it shows its amount only.
  - **Per label** in the **Library** (under **Priced from**): pick which of
    a label's meters prices it, or **Automatic**. The choice is kept in
    Home Assistant and goes with the label when it is renamed. Labels
    saved before 0.6.0 are automatic.
  - The editor's Compare, Totals (each label and the headline) and the
    Library use the same rule. Totals' **Unlabeled** row is each whole-house
    meter's use less what the labels' own meters measured, so labels and
    the rest add up to the meter.
- **No guesses.** Before a price entity's history the price comes from
  the Energy cost statistics then, else its earliest price, marked "≈".
  Where no price applies (no Energy prices, units that don't convert) a
  meter's cost is "—", which says why on hover or a tap; a temperature
  has none.
- **Power that is no Energy source** (a solar gateway's consumption) is
  priced at the grid import price, "at grid price".
- Costs are worked out when read, kept in memory, and never stored in an
  annotation.

Limits: electricity is priced at the grid price, also when solar covered
it. Every meter is measured over the annotation's span. A fixed price is today's (the Energy preferences keep no history). A
price entity's price follows the span: where it changes during it (a
time-of-use rate), each part of the use is priced at the price then.

## Totals per label and period

The panel's **Totals** tab adds up each label over a **day**, **week**
(from Monday), **month** or a **custom** range, with ‹ › for the one
before or after:

- per label (any case: "Shower" and "shower" are one), how many times,
  how much was used per unit ("203 gal · 238 ft³", power as kWh) and what
  it cost;
- beside the period before: the change in money (or times) and in %, and
  last period's figures;
- a bar per label, cost (or amount, or times) along a titled axis, this
  period and the last;
- **Include one-offs** (on by default) counts annotations marked "One-off
  (don't learn from it)";
- an **Unlabeled** row: what each Energy source's meter (and any other
  annotated meter) used in the period minus what its annotations used, one-offs
  included, priced reading by reading. Cumulative meters only, for periods
  up to about three months.

An annotation counts in the period it starts in. Days run midnight to
midnight in Home Assistant's time zone, so a day across a change of clocks
is 23 or 25 hours.

Scripts, cards and Assist get the same through the `annotations.totals`
action (response only) and the `annotations/totals` websocket command:

```yaml
action: annotations.totals
data:
  period: week # day, week, month or custom (with start and end)
  date: "2026-12-09" # a day in the period; today if left out
  label: shower # optional
  include_one_offs: true
  compare: elapsed # previous (whole) or elapsed (so far vs the same point)
response_variable: totals
```

In the panel, a week (day, month) in progress is compared with the same
point of the one before by default ("So far vs the same point last
week"); **vs all of last week** compares with the whole of it.

`annotations.compare` (response only) and `annotations/compare` compare
any meters over any interval with a past one of the same length:

```yaml
action: annotations.compare
data:
  entity_id: [sensor.gas_meter, sensor.water_meter]
  start: "2026-12-12 13:00"
  end: "2026-12-13 13:00"
  against: week # previous, week, month, year or custom (with compare_start)
response_variable: compare
```

Each row has `now`, `then` and `change` (amount and cost, each with `abs`
and `pct`).

The Totals tab opens with a headline, "This week so far $121.83 vs last
week, same time $98.20 (+24%)", and a line per meter type (electricity,
gas, water, then others) with its whole use, labeled and unlabeled, and
how its use and its cost changed ("71% more use, 72% more cost": prices
change too). The
websocket command's result has it as `meters`: per meter, `kind`,
`unit`, and `now` and `previous`, each `{amount, cost, currency,
partial_since}` or null. No percent is given where part of a period has
no price. Assist gets a read-only `compare` tool ("how does this week's
gas compare with last week?").

### Weather: degree-days and the outdoor temperature

A cold week uses more gas. With an outdoor temperature, Totals and Compare
say how much of a change the weather explains:

- **Totals** shows a **Weather** box under the headline: heating
  degree-days this period and the last ("Heating degree-days: 152 (avg
  21 °F) vs 120 (avg 28 °F) last week · 27% colder"), and the use per
  degree-day of each gas meter, and of electricity, beside the last
  period's. In a house with gas, which heats it, the whole house's
  electricity is per cooling degree-day only; a heat pump or heat cable
  is still per heating degree-day.
- **Compare** (on the Timeline, and in the editor) says it in one line:
  "12% more gas, but 20% colder: 7% less per degree-day.", for gas, the
  whole house's electricity, and devices named for heating or cooling (a
  heat pump, a heat cable, AC). An EV charger or a pool pump doesn't
  follow the weather, so it gets no line.
- In a hot spell it is **cooling** degree-days (and electricity per
  cooling degree-day: air conditioning, pool pumps); in spring and autumn,
  when neither dominates, both. Mild weather is said to be mild. Water,
  solar, batteries and grid export are never per degree-day. With two
  meters of a kind (grid import and a heat cable's power) each is named:
  "50% more on Heat cable, but 20% colder: 25% more per degree-day".
- "Colder" and "hotter" compare degree-days per hour with a reading, so
  this week so far compares fairly with all of last week.
- **⋮ → Show outdoor temperature** on the Timeline draws a faint dotted
  outdoor temperature line on each chart, on its own right-hand axis
  ("Outdoor °F"), and adds it to the readout. Off until you turn it on;
  remembered in this browser.

A degree-day is a day one degree below (heating) or above (cooling) the
**base**: 65 °F with US units, 18 °C in metric, changed in Settings. They
are worked out hour by hour from the mean temperature in each hour, so a
part day counts for its hours; an hour with no reading (more than three
hours after the last one) is a gap, left out and noted ("readings for 80%
of it"). Degree-days are shown for periods of 12 hours or more.

**Which temperature.** Settings → **Outdoor temperature** picks it:
**Automatic** (the default) takes the one temperature sensor with
"outdoor" or "outside" in its name, entity id or area, or, with none of
those, the only weather entity; with two candidates it picks none, and
asks you to choose. Or pick any temperature sensor or weather entity, or
**None**.

**History.** A temperature sensor is read from its hourly statistics
where it has them (it needs `state_class: measurement`, which most do),
so degree-days reach back as far as long-term statistics, and from
recorded states otherwise. A weather entity has no statistics: its
`temperature` attribute is read from recorded history, so degree-days
reach back only as far as the recorder keeps it (`purge_keep_days`, 10
days by default), and not at all if the weather entity is excluded from
the recorder. For last month or last year, use a temperature sensor
(a template sensor of the weather entity's temperature, with
`state_class: measurement`, works).

## Library of known changes

Every label you use on an entity becomes a known change. Case doesn't
count: "Shower" and "shower" are one known change, per entity and under
**Changes together**, shown as you first wrote it, and a new annotation
labeled "shower" is saved as your "Shower". Labels already saved are
left as they are. The panel's **Library** tab lists them per entity: how
many times you've annotated each, what they typically look like ("12–14
ft³, 11–13 min, mornings") and when you last saw one.

- **Rename** a known change, or **merge** it into another label. This
  relabels its annotations on that entity.
- **Don't suggest** stops a label being suggested for that entity. Its
  annotations are kept.
- **Show** opens the latest example on the timeline.

New changes are compared with your known changes on the same entity (amount,
length and time of day). A **guess** is one of your own labels with at
least 3 annotations on that meter (one-offs never count), offered as
"Looks like: Shower? likely · 72% · like your 6 showers: ~15 ft³,
mornings", with **Yes** (fills in the label; you still save) and **No**
(not offered for that change again, remembered in Home Assistant).
Guesses never save, label or notify anything. Turn them off in
**Settings** or from the ⋮ beside them (`guesses`, on by default):

- in the editor when you tap or drag across a change,
- in a list under the charts, with **Show unlabeled changes**: the
  changes in view that look like one of your labels, newest first, each
  with Yes and No,
- on the timeline, with **Show unlabeled changes** (off by default).
  Changes with no annotation are quiet dashed marks; hover or tap one for
  its amount, time and length ("12 ft³ · 07:22–07:35 · 13 min"), and tap
  to annotate it. A legend under the switch says what the marks mean.
  Only a guess from your own labels is written on the
  chart ("shower? · 14 ft³ · 07:22"), once you have annotated at least 3
  like it and it matches with 60% confidence. At most 8 are drawn, the
  biggest; the line under the chart says in plain words how many are
  outlined and how many shaded ("31 small uses (about 8 ft³ each) aren't
  labeled — shaded grey"), with "Mark N more". Frequent small changes are one
  grey band each stretch: a furnace's bursts on a gas meter (only
  isolated burns of 12 ft³ or more, after 20 min of no gas, get their own
  mark), and appliances under the minimum power (the fridge).
- in "What was that?" prompts and notifications,
- and by voice.

### Appliances running at the same time

On a power sensor, each appliance is found by its own on and off: the
reading steps up by a set amount when it starts and down by about the same
amount when it stops, even if other things came on and went off in between.
A kettle boiled while the dryer runs is its own change, "1.8 kW for 3 min",
not part of the dryer's.

- On the timeline each one is drawn as its own dashed slab, sitting on
  whatever was already running. Tap a slab to say what it was.
- "Snap to change", prompts and voice use the same runs. "The kettle at
  3:20" picks the kettle, not the dryer that started at 3.
- Its amount is the appliance's own energy, so the library learns
  "kettle: 1.8 kW, 3 min" and "dryer: 5 kW, 50 min" apart.
- Steps that last under a minute (glitches) are ignored, as is an appliance
  that is still on, until it goes off.
- A rise is paired with a fall at most 3 hours later, so a load that
  changed while other things came and went isn't taken for one 20-hour
  appliance.
- An element cycling on its thermostat (an oven or dryer switching every
  few minutes) is one block, not dozens of kettles.
- Small appliances count too. A 120 W fridge cycle is found even on a day
  with a 5 kW dryer: you can snap to it or name it by voice, and once
  labeled it is learned and suggested like anything else. On the
  timeline appliances under the minimum power are summarised, not marked
  one by one.
  It is not joined to a change on another meter that starts at the same
  time, so a fridge cycle beside the furnace stays its own change.
- Prompts on power sensors are only for appliances drawing at least 500 W,
  so the phone isn't asking about the fridge all day. Change it in
  Configure, or per sensor in the panel's Settings (down to 0 W: ask about
  everything).
- In the Library each known change is set to **Ask when seen** or **Just
  suggest**. Ones smaller than the sensor's minimum (your fridge) start as
  Just suggest: shown and guessed on the timeline, never prompted. Set a
  small one to Ask when seen to be asked about it, or a big one to Just
  suggest to stop being asked about something you already know.

### Meters that change together

Some things show on more than one meter: a shower uses water and gas (for
the water heater), a dishwasher fills with water and heats on power, a
washing machine fills and spins. Changes on different meters that start
within a few minutes of each other are treated as one change.

- A dishwasher's later fills are added to its water part, so the whole run
  is one change. A shower taken during the dishwasher run stays separate,
  because its water and gas start together and not with the dishwasher.
- On the timeline, each change together gets its own colour on every chart
  it touches, labeled with what else changed, e.g. "shower? (with Water)".
  Tap any part and the editor opens on all of its meters at once.
- In the editor, **On** lists every meter on screen with a checkbox, ticked
  for the ones that changed, and shows each one's own amount ("Water ·
  18 gal", "Gas · 12 ft³"). Untick one that doesn't belong.
- Drag on one meter and the editor checks the other meters on screen: if
  one changed with it, a line says so, "Gas meter changed too (18 ft³,
  11:01–11:13 AM) · Add". **Add** ticks it with its own change filled in.
  It only appears for a real change that started with yours, whether or
  not starter guesses are on.
- Each meter of an annotation on several is measured over its own change,
  found near the span the way a change together is, whichever way you
  made it. Snap finds every ticked meter's change (the shower's gas starts
  and ends a little after its water) and widens the span to cover them
  all; ticking a meter measures its change straight away; a save finds any
  that are missing. A span you set yourself is kept as it is, and each
  meter's part keeps its own times. A ticked meter that didn't change shows
  "no change" and isn't learned.
- An annotation on several meters keeps each meter's own amount. The
  library learns the label both per meter and as one known change across
  them: "shower: water 16–20 gal + gas 11–12 ft³ (from +1 min)".
- Suggestions for a change together compare all its meters at once ("water
  18 gal + gas 12 ft³, like your shower ×6"). A meter that usually changes
  but didn't makes it less likely; an extra meter that changed is counted
  against it too. That tells a bath from a shower, and a shower from a
  dishwasher, better than either meter alone.
- "What was that?" asks once about a change together, not once per meter,
  and the answer is saved on all of them.
- Voice: "the water at 7 was the shower" finds the gas that went with it
  and offers to save both.
- Starter combinations cover a shower and a bath (water + gas), a
  dishwasher and a washing machine (water + power).

A small **starter library** of typical gas, water and electricity changes
(furnace cycle, shower, washing machine, kettle, electric dryer and so on)
can make guesses before you have your own examples. It is **off by
default**: turn on **Suggest common appliances (starter guesses)** in
Configure or the panel's Settings. Its guesses show as "maybe kettle" in
the editor and prompts, never on the timeline. The gas ranges come from a
real furnace (bursts of 2–10 ft³ over 2–12 min) and shower (12–30 ft³ over
8–25 min, only after 20 min with no gas). One of your own labels ranks
first once it is learned from at least 3 annotations and matches with 60%
confidence. The same rule holds everywhere a guess is shown (chart,
editor chips, "What was that?", notifications, voice): a label you have
used once or twice is not offered yet.
Size counts strongly: a 0.3 kW step is not your 6 kW sauna, a 24 ft³
burst is not a 2 ft³ furnace puff, and a change of nothing (a flat line)
gets no guess at all. On a power sensor the draw is compared, not the
energy. A label you know across several meters is less likely when the
others didn't change: gas alone is not your shower if your showers always
used water too. Suggestions only ever fill in a label when you pick one.

A high power block (a sauna or an oven holding 5–7 kW for most of an hour)
is one change from its rise to its fall, even when the gateway reports
only once a minute and the element cycles inside it.

Amounts are written only when you save an annotation (in the panel, by a
service, by voice or a calendar event) or when it syncs with one. A span
saved without an amount (a calendar event, say) shows what history
measures for it as "≈18 ft³", measured the same way as Snap; nothing is
written in the background, and saving it stores the amount and updates
its "updated" time.

## Voice and Assist

With Home Assistant 2026.11 or newer and an LLM conversation agent that has
the Home Assistant API, you can talk to Annotations:

- "The gas just now was my shower." Annotations finds the change on that
  sensor near the time you gave. The assistant reads it back, for example
  "12 ft³ from 10:06 to 10:18. Save as shower?", and saves only when you say
  yes.
  - Usage on meters, spikes, rises and drops are all found.
  - Time phrases it understands: "just now", "20 minutes ago", "at 3",
    "around 5:20", "this morning", "last night", "yesterday evening".
- "What was that?" The assistant reads the latest detected change and its
  best guess, and saves your answer.
- "What was that at 3 on the gas?" finds the change and offers its best
  guess from the library.
- "What do you know about my gas meter?" lists its known changes.
- "Note that we were away from Friday to Sunday", "guests are staying this
  weekend", "I changed the furnace filter today": saved as a general
  annotation over that period (whole days, midnight to midnight) or at that
  moment, and read back. Periods it understands: "from Friday to Sunday",
  "until Tuesday", "since Monday", "this weekend", "last week", "the last 3
  days", "yesterday", "2026-12-01 to 2026-12-03".
- "What did I annotate today?", "change that to laundry", "delete that".
- "How much did showers cost this week?", "what did the sauna use last
  month?": the totals for that label and period, with the period before.
  Without Energy prices it says so rather than guessing.

## "What was that?" prompts (optional)

Annotations watches the entities you have annotated at least once. When one
has a settled change big enough to matter, a prompt goes into the **What was
that?** tab.

- **Big enough:** on a cumulative meter, at least 3 of its smallest steps
  (6 ft³ on a gas meter that counts in 2 ft³). On other sensors, a quarter of
  their recent range.
- **Best guess:** each prompt shows "Looks like: shower (82%)", from your past
  annotations on that entity with a similar amount, length and time of day.
- **Answering:** answer with a tap or your own words, and the annotation is
  saved. Dismiss drops the prompt. Unanswered prompts expire after 24 hours.
- **Similar changes are one row.** A furnace, boiler, fridge or pool pump
  cycles: its changes are grouped, "17 similar cycles overnight · Gas
  meter", with when, the total amount and what they cost. They are
  similar when they start on the same meter in the same way (gas used, a
  power sensor's appliance on and off), are of about the same size there
  and length (within half to twice the group's typical), and each starts
  within 3 hours of the one before. A burn that overlapped a tap or the
  blower's power stays in its furnace's row (each is still labelled on its
  own meters); a shower, which starts on the water meter, doesn't. **Show each** opens the row to the
  single changes.
- **Label all like this.** One tap on a label (or type one) labels every
  change in the row, one annotation each on its own span and amount. A
  toast and a line at the top say how many, with **Undo**, which deletes
  them and puts every change back in the queue. Labelling one change of a
  row offers "And the 16 others like it?".
- **Where it is.** While changes are waiting, the panel's header has
  **What was that? N to explain** on every tab; it opens the queue.
  Meters are named by their friendly names.
- **Times** are in your Home Assistant 12/24 h setting, with the date. In
  the To-do list the time comes first ("What was that? 7:56–8:05 PM · 12
  ft³ on Gas") so a narrow screen doesn't cut it off.
- **Off** (the default): nothing is collected, asked or listed, and the
  tab says so, with a button to turn it on. The per-entity Ask boxes in
  Settings are greyed out, with a note, while it is off.

Configure it under Settings → Devices & services → Annotations → **Configure**:

| Option                                                      | Default     |
| ----------------------------------------------------------- | ----------- |
| Offer guesses from your own labels                          | on          |
| Suggest common appliances (starter guesses)                 | off         |
| Ask "What was that?" about new changes                      | off         |
| Ask on these phones (`notify.mobile_app_*`)                 | none        |
| Include quick-label buttons                                 | on          |
| Also ask out loud on a voice assistant (`assist_satellite`) | off         |
| At most one prompt per entity every                         | 30 min      |
| Quiet hours                                                 | 22:00–07:00 |
| Smallest change, in meter steps                             | 3           |
| Smallest appliance to ask about on power sensors            | 500 W       |

In the panel's **Settings** tab you can turn prompts off for one entity or
give it its own minimum.

Phone notifications have buttons for the best guesses. On iOS, "Something
else…" lets you type an answer. Android shows the buttons only; type your
answer in the panel.

## Data Points compatibility

[Data Points](https://github.com/buggedcom/hass-datapoints) (`hass_datapoints`)
also keeps notes on a timeline. You can use either or both: whenever Data
Points is loaded, Annotations keeps itself in sync with it, both ways and
live. There is nothing to turn on, and without Data Points nothing happens.

### How it works

- **Field for field.** A note's time and end time are the annotation's span
  or moment. Its message becomes the label: the first line, cut to 64
  characters. When that isn't the whole message, the full message starts
  the note, followed by the note's own text (Data Points' "annotation").
  Tags, entities and colour carry over. A note with no entities is a
  [general annotation](#general-annotations).
- **What Annotations can't hold** (device, area and label ids, the icon, a
  message longer than the note allows, tags past 20) is kept with the
  mapping and put back on the note whenever the annotation goes back to Data
  Points, so a round trip loses nothing.
- **A mapping table** in `annotations.db` pairs each annotation with its
  Data Points note, with a hash of each side as last synced. Changes are
  found by comparing against those hashes, so nothing is copied twice, and a
  write Annotations made is not mistaken for an edit and sent back.
- **New notes** come in as soon as Data Points records them (its
  `hass_datapoints_event_recorded` event). **Edits and deletes** in Data
  Points are found at once through its store's change listener, and
  otherwise every 60 seconds and whenever the Annotations panel opens.
- **New annotations** go out through Data Points' public
  `hass_datapoints.record` service. It returns nothing, so the new note's id
  is taken from the recorded event that follows (matched on its message and
  time), or else by looking the note up.
- **Edits and deletes** made in Annotations go out through Data Points'
  store (`hass.data["hass_datapoints"]["store"].async_update_event` and
  `.async_delete_event`), and its notes are read with `.async_get_events`.
  **These are Data Points internals**, used because it has no public
  server-side way to update, delete or list notes (its websocket commands
  need an admin's browser connection). Each is checked for before use; if a
  Data Points update removes them, sync falls back to new notes only and
  says so in the log and in Settings.
- **The first sync** brings in your Data Points notes and sends out your
  existing annotations. Notes copied earlier by the old one-time import
  (source `datapoints:<id>`), or an annotation with the same times and
  label, are paired up rather than copied again; a note edited since that
  import updates its copy. The first sync only adds and updates, never
  deletes. After it, a delete on either side deletes the other.
- **Conflicts:** when both sides changed, the later edit wins.
- **Data Points going away** (disabled, unloaded, uninstalled) pauses sync,
  and it resumes when Data Points is back, without restarting Annotations.
  Nothing is ever deleted because the other side is missing, and if Data
  Points suddenly has no notes at all, Annotations deletes nothing.
- **Settings** shows how it's going ("In sync with Data Points · 42 notes ·
  last checked 1 min ago"), with **Sync now**. It shows nothing when Data
  Points isn't installed; if the status or a sync can't be had, it says
  why there, and Sync now tries again. Sync problems are logged as warnings
  with the note's id and the reason.
- **Moving back:** Settings → **Export in Data Points' format** downloads
  every annotation as Data Points events (`{"events": [...]}`, the shape
  Data Points stores). Synced ones keep their Data Points id and the rest
  get a stable id, so exporting twice, or exporting notes Data Points
  already has, makes no duplicates.

### Limits

- Data Points keeps no "updated at" time, so a Data Points edit is dated
  when Annotations notices it: at once while its change listener works,
  otherwise up to a minute later. Two edits to the same note on both sides
  within that time may resolve the wrong way.
- An annotation can't hold a note's devices, areas, labels or icon, and
  shows at most 20 tags and 2,000 characters of note; Data Points keeps all
  of it.
- Data Points' development notes (`dev`) are not synced.
- Updates and deletes rely on Data Points internals (above); a Data Points
  release that changes them stops edits and deletes from reaching it until
  Annotations is updated.

### Small Data Points changes that would make sync robust

None of these exist today; Annotations works without them.

1. **`hass_datapoints.record` returns the new note** (`supports_response=
SupportsResponse.OPTIONAL`, returning the stored event with its `id`),
   so a caller needn't match the recorded event.
2. **Bus events on update and delete**, e.g.
   `hass_datapoints_event_updated` (with the event) and
   `hass_datapoints_event_deleted` (with its `id`), fired from
   `async_update_event` and `async_delete_event`.
3. **An `updated_at` column** on `events`, set on record and update and
   returned with each event, so "latest edit wins" is exact.
4. **Server-side `hass_datapoints.update` and `hass_datapoints.delete`
   services** (and a read-only `hass_datapoints.list` or a non-admin events
   command callable from the server), so no integration has to call its
   store.

## Screenshots

From end-to-end runs in test Home Assistants with demo sensors. 90, 91,
94, 97, 115, 116 and 120–127 were taken for 0.6.0 in three simulated
demo houses; 01, 17, 18, 19, 75, 78, 100, 101, 102 and 103 for 0.4.2
(100 and 101 with last week's state history purged, so from hourly
statistics); 61, 96 and 99 for 0.4.1. The others are from earlier
versions and show the older tab order and editor.

|                                                                                                                                                                                      |                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| ![](docs/screenshots/01-panel-timeline-empty.png) A first visit: one click to energy meters, annotated or recent entities.                                                           | ![](docs/screenshots/02-gas-drag.png) Dragging across this morning's shower on the gas meter.                           |
| ![](docs/screenshots/03-gas-snapped.png) **Snap to change** narrows it to 18 ft³, 11:01–11:12 AM; typing goes on in the label.                                                       | ![](docs/screenshots/04-gas-shower-saved.png) Saved as "Shower", tagged "hot water".                                    |
| ![](docs/screenshots/06-temperature-moment-editor.png) Tapping the temperature drop to note a moment.                                                                                | ![](docs/screenshots/07-temperature-window-open-saved.png) Saved as "Window open".                                      |
| ![](docs/screenshots/08-assist-read-back.png) Assist: "the power spike at 1 was the dryer" is read back.                                                                             | ![](docs/screenshots/09-assist-saved.png) Saved after "yes".                                                            |
| ![](docs/screenshots/10-power-stacked-slabs.png) A day of power with the saved sauna, and the kettle, oven and heat tape as dashed changes (the heat tape changed with the gas too). | ![](docs/screenshots/11-kettle-looks-like.png) Tapping the morning kettle: 1.8 kW, 7:30–7:32 AM.                        |
| ![](docs/screenshots/12-kettle-saved.png) Saved as "Kettle".                                                                                                                         | ![](docs/screenshots/13-calendar-add-event.png) Adding an annotation in the Calendar panel.                             |
| ![](docs/screenshots/14-calendar-annotations-week.png) `calendar.annotations` in the Calendar panel.                                                                                 | ![](docs/screenshots/15-logbook-annotations.png) Logbook entries in Activity.                                           |
| ![](docs/screenshots/16-more-info-annotation-event.png) `event.annotation` and its activity.                                                                                         | ![](docs/screenshots/17-panel-list.png) The **List** tab.                                                               |
| ![](docs/screenshots/18-panel-library.png) The **Library** of known changes.                                                                                                         | ![](docs/screenshots/19-panel-settings.png) The **Settings** tab: with "What was that?" off, its tab is hidden.         |
| ![](docs/screenshots/20-what-was-that-looks-like-shower.png) A second shower is asked about: "Looks like: shower".                                                                   | ![](docs/screenshots/21-what-was-that-answered.png) Answered with the "shower" chip.                                    |
| ![](docs/screenshots/22-todo-what-was-that.png) The same prompts in the To-do panel.                                                                                                 | ![](docs/screenshots/23-todo-rename-to-shower.png) Renaming one to "shower"…                                            |
| ![](docs/screenshots/24-todo-answered.png) …takes it off the list…                                                                                                                   | ![](docs/screenshots/25-list-after-todo-answer.png) …and saves the annotation.                                          |
| ![](docs/screenshots/26-history-event-annotation.png) `event.annotation` in History with the sensors.                                                                                | ![](docs/screenshots/27-dashboard-button.png) A button card calling `annotations.annotate_change`.                      |
| ![](docs/screenshots/28-dashboard-button-tapped.png) After a tap, the card shows the new band.                                                                                       | ![](docs/screenshots/29-panel-band-from-button.png) The same shower in the panel.                                       |
| ![](docs/screenshots/30-changes-together-timeline.png) Changes together, each in its own colour on every meter it touches.                                                           | ![](docs/screenshots/37-shower-during-dishwasher.png) A shower during the dishwasher run stays its own change.          |
| ![](docs/screenshots/31-editor-change-together.png) Tapping one opens the editor on water and gas, each with its amount.                                                             | ![](docs/screenshots/32-saved-on-both-meters.png) Saved as "shower": one band on both meters.                           |
| ![](docs/screenshots/33-dishwasher-editor.png) The dishwasher, on water and power: "Looks like: dishwasher".                                                                         | ![](docs/screenshots/34-library-changes-together.png) **Changes together** in the Library.                              |
| ![](docs/screenshots/35-what-was-that-together.png) "What was that?" asks once about water and gas together.                                                                         | ![](docs/screenshots/36-todo-together.png) The same prompt in the To-do panel.                                          |
| ![](docs/screenshots/39-small-appliances-timeline.png) Fridge cycles beside the dryer, dashed as "maybe fridge cycle?".                                                              | ![](docs/screenshots/40-fridge-cycle-editor.png) After two are labeled "fridge", the next one: "Looks like: fridge".    |
| ![](docs/screenshots/41-library-ask-or-suggest.png) The fridge is **Just suggest**; the dryer and kettle **Ask when seen**.                                                          | ![](docs/screenshots/42-settings-power-minimum.png) The power sensor's smallest appliance to ask about, in W.           |
| ![](docs/screenshots/43-configure-power-minimum.png) **Configure**: "Smallest appliance to ask about on power sensors", 300 W.                                                       | ![](docs/screenshots/44-furnace-not-your-shower.png) A day of gas: one long burn marked, 30 furnace bursts shaded grey. |
| ![](docs/screenshots/45-furnace-editor.png) The long burn tapped on the timeline.                                                                                                    |                                                                                                                         |

General annotations and Data Points:

|                                                                                                                         |                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| ![](docs/screenshots/60-general-lane-holiday.png) The General lane: "On holiday" shows faintly across every chart.      | ![](docs/screenshots/61-editor-no-entities.png) Editing a general annotation: no entities ticked.                        |
| ![](docs/screenshots/62-datapoints-sync-status.png) Settings: "In sync with Data Points", with Sync now and the export. | ![](docs/screenshots/63-datapoints-note-in-annotations.png) "Window cleaner came", recorded in Data Points, in the List. |

Zoom, focus, taller charts and annotating from anywhere (0.3.2), on 16
days of demo data:

|                                                                                                                            |                                                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| ![](docs/screenshots/70-zoomed-shower.png) Ctrl + scroll over the evening shower: each reading is a dot.                   | ![](docs/screenshots/71-focus-gas.png) **Focus** on the gas meter during the cold snap: the furnace cycling, tall.   |
| ![](docs/screenshots/72-taller-power.png) House power at size L: the sauna's stones cycling.                               | ![](docs/screenshots/73-dragging-end-handle.png) Dragging the end handle of the dishwasher; the tip gives the times. |
| ![](docs/screenshots/74-moment-and-range.png) "Window open", a moment, next to "Heating back on", a range.                 | ![](docs/screenshots/75-entity-picker.png) **+ Add entity**: favourites, then meters, then annotated.                |
| ![](docs/screenshots/76-deep-link-editor.png) A link with `entity`, `start`, `end` and `new=1` opens the editor filled in. | ![](docs/screenshots/77-tile-feature-dashboard.png) The **Annotate** tile feature and button cards on a dashboard.   |
| ![](docs/screenshots/78-tile-feature-dialog.png) Its dialog: "Its last change" gives the amount and times.                 | ![](docs/screenshots/79-phone-more-info-annotate.png) On a phone: the optional **Annotate** button in more-info.     |
| ![](docs/screenshots/80-phone-zoomed.png) On a phone, zoomed in to a shower with a pinch.                                  | ![](docs/screenshots/81-phone-handles.png) On a phone, dragging an edge handle.                                      |

Costs and totals (0.4.0), on the same demo data with an electricity price
sensor (time of use) and fixed gas and water prices in the Energy
dashboard:

|                                                                                                                                                                          |                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| ![](docs/screenshots/90-totals-week.png) **Totals** for a week in the North demo house, beside the week before, with heating degree-days and gas per degree-day (0.6.0). | ![](docs/screenshots/91-phone-totals.png) The same on a phone (0.6.0).                                                                       |
| ![](docs/screenshots/100-compare-last-week.png) **Compare with… Same time last week**: a faint line and the difference per meter.                                        | ![](docs/screenshots/101-phone-compare.png) The same on a phone.                                                                             |
| ![](docs/screenshots/102-today-vs-yesterday.png) **Today**, compared with **Yesterday, same time**.                                                                      | ![](docs/screenshots/103-editor-custom-start.png) The editor's Compare from **a custom start**.                                              |
| ![](docs/screenshots/92-totals-day.png) One day, with ‹ › to page: Unlabeled "≥ $18.00 (partial: no price before …)" and a jump of 824 ft³ with **View**.                | ![](docs/screenshots/93-totals-without-one-offs.png) With **Include one-offs** off.                                                          |
| ![](docs/screenshots/94-list-costs.png) The List: each meter's amount and cost; the heat tape priced from its own meter (0.6.0).                                         | ![](docs/screenshots/95-chart-labels-cost.png) Chart labels with the cost: "Shower · 30 gal · $0.30".                                        |
| ![](docs/screenshots/96-editor-costs.png) The editor prices each meter over the span and totals them.                                                                    | ![](docs/screenshots/97-library-typical-cost.png) The Library: **Priced from** per label, and a typical amount at the current price (0.6.0). |
| ![](docs/screenshots/98-sauna-readout-cost.png) The sauna on a solar gateway's power: "$2.16 at grid price".                                                             | ![](docs/screenshots/99-phone-editor-costs.png) The editor on a phone.                                                                       |
| ![](docs/screenshots/96b-editor-extend.png) "Gas meter continued until 7:19 AM (+19 ft³) · Extend".                                                                      |                                                                                                                                              |

0.5.0:

|                                                                                                                                                 |                                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| ![](docs/screenshots/110-bars-24h.png) Meters open as **Bars**, each in its Energy dashboard colour; labels above each band's start.            | ![](docs/screenshots/111-drag-live.png) Dragging across bars: "33 gal · ≈$0.33" as you drag.                                              |
| ![](docs/screenshots/112-looks-like.png) An unlabeled shower tapped: "Looks like: Shower? maybe · 53%", with why, Yes and No.                   | ![](docs/screenshots/113-saved-show.png) Saved: the band flashes, and the note has **Show** and **Undo**.                                 |
| ![](docs/screenshots/114-phone-toolbar.png) On a phone: one sticky row with the period and **Compare**.                                         | ![](docs/screenshots/115-phone-menu.png) The ⋮ menu: moving, zooming, all meters as bars or totals, **Show outdoor temperature** (0.6.0). |
| ![](docs/screenshots/116-settings-guesses.png) **Settings**: guesses, prompts and the **Outdoor temperature** with its degree-day base (0.6.0). | ![](docs/screenshots/117-week-labels.png) A week in dark: close bands as one mark with a count, the rest in "+N".                         |

0.6.0, in three simulated demo houses (North: Minneapolis, gas heat;
South: Houston, all-electric; West: Fresno, solar and an EV):

|                                                                                                                                                                                            |                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![](docs/screenshots/120-what-was-that-groups.png) **What was that?**: a furnace's burns as one row, "12 similar cycles · CenterPoint gas meter", with the total and cost.                 | ![](docs/screenshots/121-group-offer-others.png) One labelled "Furnace cycle": "And the 11 others like it?"                                                                                        |
| ![](docs/screenshots/122-label-all-undo.png) "11 labelled “Furnace cycle”", with **Undo**.                                                                                                 | ![](docs/screenshots/123-phone-queue-button.png) On a phone: "What was that? 20 to explain" above the tabs.                                                                                        |
| ![](docs/screenshots/127-phone-what-was-that.png) The grouped queue on a phone.                                                                                                            | ![](docs/screenshots/124-editor-ev-priced-from.png) West: an EV charge on the charger and grid import, "$4.46 priced from: EV charger energy".                                                     |
| ![](docs/screenshots/126-outdoor-line-compare.png) North: 7 days against the 7 before, "22% more gas, but 23% colder: 1% less per degree-day", and the faint outdoor line on its own axis. | ![](docs/screenshots/125-totals-cooling-degree-days.png) South: cooling degree-days, "14% more electricity, but 82% hotter: 37% less per degree-day", and the pool pump priced from its own meter. |

Drag to annotate:

![Drag across a change, snap, label and save](docs/screenshots/05-drag-to-annotate.gif)

Tap a change together, pick a guess and save:

![Tap a change together, pick "shower" and save](docs/screenshots/38-tap-change-together.gif)

## Changes

### 0.6.0

- **One event, one price.** An annotation on several meters of the same
  kind (an EV charge on the charger and on grid import) is priced once,
  from the most specific: a device or sub-meter, then a circuit, then
  the whole house. It says "priced from: EV charger" in the editor, the
  List, Totals and the charts; Totals, Compare and the Library no longer
  count it twice, and Unlabeled is the whole house less what labelled
  device meters explain. Pick another meter per label in the Library.
- **"What was that?" groups similar changes.** A furnace's burns or a
  pump's cycles are one row, with how many, when, the total and cost,
  which opens to each. **Label all** labels them at once, with **Undo**;
  labelling one offers "and the N others like it?". A "What was that? N
  to explain" button sits above the tabs while any wait. Whether prompts
  are on, notifications and phone prompts are unchanged.
- **Weather.** Pick an outdoor temperature sensor or weather entity in
  Settings (or let it be found). Totals and Compare show heating or
  cooling degree-days and use per degree-day: "12% more gas, but 20%
  colder: 7% less per degree-day". The Timeline's ⋮ menu draws a faint
  outdoor temperature line on its own axis (off until turned on).

### 0.5.2

Fixes, from a usability panel:

- Turning "What was that?" on or off in Settings no longer throws you
  out of the panel.
- A span that crosses a time-of-use price change is priced at each price
  in force during it, in the editor, List, Totals and Compare.
- "Its last change" finds a meter's last change from earlier in the day
  (an overnight EV charge), not "none found".
- Snap follows a meter's whole run, so an EV charge snaps to all of it.
- Quick notes: "tonight" means this evening, "for the evening" stays out
  of the label, and the field clears once the note is saved.
- Totals: a week ends on Sunday, "until" reads the same for week and
  month, and the headline adds up to the table's cents.
- Numbers group thousands ("3,288 ft³"), small prices keep their digits
  ("0.0036 USD/gal"), the Activity entry uses a 12-hour clock where the
  home does, and Library lengths read in hours or days.
- A meter that used nothing gets an axis from 0, not −1 to 1.
- Two meters of the same kind in a "changed together" prompt are named.
- Layout: the Annotate card's header no longer wraps a word per line,
  labels keep off other annotations' lines, General annotations keep a
  label on a phone, and the phone Annotate dialog keeps Save on screen.
- Clicking a Settings switch's words flips it; the Add entity list's
  checkboxes have names.

### 0.5.1

- `annotations.add` takes `one_off`, so automations can note things
  without the Library learning from them. The README shows an automation
  that notes each finished Home Maintenance task.

### 0.5.0

From a review panel (a designer, a UX researcher and a home hobbyist):

- **Meters open as bars.** Gas, water, energy and other total meters show
  their use per hour (per day from 7 days) by default, with a **Bars |
  Total** switch per chart, remembered per chart (⋮ sets all of them).
  Dragging across bars says the amount and cost live, and the span snaps
  to the meter's readings. Compared with last week, its bars are a dashed
  step in the same hue, with a two-item legend.
- **A Totals headline:** this period so far against the last, same time,
  in money and per meter type, unlabeled use included. A label new this
  period gets a "new" chip; the "last week, same time: 0×" lines are gone.
  It always has a second line in words, "46% less than last week by now
  ($66.46)", or why the two aren't compared ("Gas had no readings
  then"): a percent only like for like, the same meters over the same
  stretch priced by the same rule, never a "≥" lower bound against a
  whole figure. Where state history began later, last week comes from
  hourly long-term statistics, or from another Energy source of the same
  kind kept only as statistics (a utility's import), marked "≈" and
  priced as Compare prices (cost statistics, else the earliest known
  price). Compare notes say "12 ft³ more (up 18%)" too.
- **Annotations are easy to spot.** Bands are at least 6 px, lightly
  filled with an edge in the label's colour; labels sit above their
  band's start, in up to three rows, cut short on a phone with the cost
  kept ("Lau… $0.27"), and a band with no room gets its initial. "Now"
  has room at the right with its word. Over a week or a month, narrow
  bands close together are one mark with a count ("3× Shower"), and
  labels with no room are counted in a "+N". A saved annotation flashes,
  and the note after saving (under the toolbar, off the editor's
  buttons) has **Show** as well as **Undo**. On a phone a drag of about
  half an hour's bar selects, even from a band; only a tap opens one.
- **Guesses** from your own labels ("Looks like: Shower?") with how sure
  and why, Yes and No, in the editor and a list of unlabeled changes; at
  most 8 marked per chart. On by default, off in Settings or the ⋮ beside
  them. Before any label has its 3 examples the editor says so, once.
  Nothing is saved, labeled or sent for you; "What was that?" prompts
  are unchanged.
- **Label is the one word.** The editor asks **What happened?** ("e.g.
  Shower"), says a missing label at the field, and offers at most 6 short
  labels used on those meters or their type (no "Sauna" on the gas
  chart).
- **Home Assistant's controls and phone sizes.** Home Assistant's
  switches, chips and alert where its frontend has them; everything
  tapped on a phone is at least 44 px. On a phone the toolbar is one
  sticky row: period, Compare, and a ⋮ menu for moving, zooming, all
  meters as bars or totals, and unlabeled changes. Switches are read out
  by their words. Axis text is 12 px; the size select is a
  height menu with sizes by name.
- **A colour per meter type**, the Energy dashboard's, for lines and
  bars; label colours stay the palette's (no red or green).
- New: `annotations/reject_guess` (`entity_ids`, `start_ms`, `label`),
  the `guesses` option, `meters` in `annotations/totals`, and `uses` in
  `annotations/labels` (each label's count, last use and entities).
  Nothing stored changes.

### 0.4.3

Fixes from a review panel on a real home
([review](docs/review-0.4.2-panel.md)):

- **Charts stay put.** Charts are kept in this browser, not only this
  tab. A save or delete on another device (or by anyone on the same login)
  no longer adds or drops a chart under the pointer; entities with
  annotations join when you choose a period or save one yourself.
- **The period survives a reload.** The timeline no longer drops back to
  Last 24 h on a reload. **Today** is kept as Today (`#day=today`), and
  the period button last chosen is remembered in this browser, as **Per
  hour** and a dismissed tip already were.
- **One-offs are never suggested.** A label saved with "One-off (don't
  learn from it)" no longer shows in **Label as**, the Annotate dialog or
  notification buttons.
- **No chip looks selected while nothing is shown.** The chart openers
  (Energy meters, Favourites) are no longer drawn filled in.
- **A moment made now is drawn whole** at the plot's right edge, in
  charts, the General lane and the overview.
- **Totals:** room between **Times** and **Used** (no more "1 4.45 kWh"),
  and the chart's legend lists only bars that are drawn.
- **Keyboard and screen readers:** List rows are buttons that Tab reaches
  and Enter or Space opens; the editor's, the Annotate dialog's and the
  List's fields are named by their visible words.
- **Short spans on touch:** the two edge handles sit side by side instead
  of one over the other, so both can be grabbed.
- **Brand icon:** Settings → Updates and Devices & services show an icon
  for Annotations (Home Assistant 2026.3 or later).

### 0.4.2

From the owner's answers to the 0.4.1 review:

- **What was that?** is hidden while its prompts are off; **Settings**
  has a clear "What was that?" prompts section to turn them on.
- **Finding meters.** Utility meters (energy, power, gas, water) are
  ranked first and grouped wherever entities are chosen: the picker, the
  first visit, the editor and the Annotate dialog. Export, return and
  solar production sensors are left out of **Energy meters**.
- **One click** opens your favourites, the energy meters, every entity
  with annotations, or one from **Recent** (newest first).
- **Favourites** (☆ / ★) and **saved views** are kept in Home Assistant;
  views saved in a browser are added once.
- **Home Assistant labels** in the picker, each with **open all**.
- **Compare with…** the previous interval, the same time last week,
  month or year, or a custom start: a faint line on each chart and the
  difference per meter. **Totals** compares a week so far with the same
  point last week, or with all of it. New `annotations.compare` action,
  `annotations/compare` command, `compare` option on totals and a
  `compare` tool for Assist.
- **One-off (don't learn from it)** is the new name for "Don't learn from
  this".
- **Label colours** no longer use red or green; an annotation saved with
  a red shows violet, one with a green blue (nothing stored changes).

Fixes from a test on a real home (before release):

- **One measure everywhere.** The editor, List, Totals and Compare measure
  a span the same way, over the same history, with one boundary rule:
  readings up to 1.5 s past either edge count. Compare had read history
  only up to the end, so a reading 0.2 s after a shower's end second was
  left out (12 ft³ there, 18 ft³ in the editor).
- **Before state history.** Where the recorder's state history doesn't
  reach back, Compare and Totals use the hourly long-term statistics (a
  meter's sum, a power sensor's or a level's mean), marked "≈ hourly" when
  the interval isn't whole hours; the timeline draws the past line from
  them. With nothing at all, a chart says "No readings for last week".
  Totals no longer calls a row "new" when the period before had
  annotations or use.
- **"annotated"** in the picker means an entity has annotations. It had
  counted every watched entity (all ever annotated, and still after their
  annotations were deleted) and every entity in the Library.
- **Today and Yesterday** on the timeline and in Totals. A period running
  to now is compared, by default, with the same elapsed span one period
  back: "Yesterday, same time", "Last week, same time", or "All of last
  week".
- **A custom start** in the editor's Compare, as on the timeline.

### 0.4.1

From a first-time user's review ([docs/review-0.4-ux.md](docs/review-0.4-ux.md)):

- **First visit.** With no chart, the timeline says what it's for and
  offers **Show my Energy meters** (one click: what the house uses, from
  the Energy dashboard) or **Choose entities…**,
  instead of tips about charts that aren't there.
- **Tapping an annotation** anywhere in its band opens it, also where its
  line is drawn on top; on a phone such a tap made a new moment.
- **Charts stay** while you zoom, page or open something from the List;
  before, a period with no annotations took every chart away.
- **Undo** after saving or deleting, in Home Assistant's toast; Delete no
  longer asks first.
- **The editor** is a card with a heading, on the page's background (its
  secondary text was below 4.5:1 on grey), with its fields in the order of
  the questions: what happened, on which entities, when (with **Snap to
  change** beside the times), a note, then tags and one-off. "Zoom to
  selection" is **Zoom to it**.
- **The Annotate dialog** (tile, button card, more-info) offers the
  entity's own labels first.
- **Totals** says "· so far" for a period in progress, and what it's
  compared with.
- **One add button**: the footer's "+ New annotation" (a moment on the
  first chart) and its permanent instructions are gone; **+ Add
  annotation** offers every charted entity. **Clear charts** asks first.
  The General lane looks like a place to drag.
- **Tabs** in the order of the jobs (Timeline, List, Totals, Library, What
  was that?, Settings), with keyboard ← → / Home / End.
- **Settings**: the option is called 'Ask "What was that?" about new
  changes' everywhere (it was "Look for changes" in Configure), **More
  options…** opens the integration's page, and the per-entity minimum's
  placeholder reads "auto". The Library folds starter guesses away while
  they are off.

### 0.4.0

- **Cost per annotation** from the Energy dashboard's prices (fixed, a
  price entity's state at the time, or a cost entity over its meter),
  matched by entity, device or source meter, with unit conversion: in the
  editor, List, chart labels and readout, last change, Library, calendar
  and logbook. A monetary total on an annotation is its own cost. Worked
  out when read; nothing new is stored, and the Energy preferences are
  only read.
- **Totals** tab per label and day, week, month or custom period, with
  the period before (absolute and %), one-offs in or out, an Unlabeled
  row and a bar chart.
- `annotations.totals` (response only), `annotations/totals`,
  `annotations/price`, and an `annotations__totals` tool for Assist ("how
  much did showers cost this week?").

Fixes from a test on a real home (before release):

- **Every meter over the annotation's span.** Each meter's amount is
  measured over the span the band shows (a meter's difference, a power
  sensor's energy), and its part keeps that span. Grid import had been
  counted from 42 min before the span, and gas cut short (8 ft³ of 14).
  Snap and a change together are what set the span to cover each ticked
  meter's own change; the editor says when one runs past it ("Gas meter
  continued until 8:47 AM (+2 ft³) · Extend"). Parts saved over a span of
  their own are measured again over the annotation's when read ("≈").
- **A power sensor that is no Energy source** (a solar gateway's
  consumption) is priced at the first grid import source's price, "at
  grid price", in the editor, List, chart labels and readout, Totals,
  Library, calendar and logbook.
- **No double counting.** Totals show each meter's amount ("solar gateway
  Consumption 7.46 kWh · House energy 7.7 kWh"), never kWh added across
  meters; a total cost counts each energy carrier once (a cost meter,
  else the Energy source meter, else the power sensor).
- **Before a price's history:** the Energy cost statistics paired with
  the source (its `stat_cost`, or the cost sensor Energy keeps) over the
  span, else the earliest recorded price, "≈ (earliest known price)".
- **Unlabeled is priced where it can be:** "≥ $18.00 (partial: no price
  before Dec 11, 12:38 AM)", and a single jump that is over 30% of a
  meter's Unlabeled use is pointed out with **View**.
- A cost of "—" says why on hover or a tap: "no price configured", "no
  price before …", "not matched to an Energy source".
- A new annotation on several meters shows amounts and costs before it is
  saved. "new" in Totals is neutral, not red.
- `entity=a,b` in a link ticks both; calendar, logbook and Assist name
  entities as the panel does ("gas meter Reading").

Limits: a price is never invented: without a price entity's history,
cost statistics or a fixed price, a meter has no cost and says why.
Unlabeled before a price's history, with no cost statistics then, is
left out of its cost (shown as "≥"). The earliest known price is an
estimate, marked "≈". Two grid import meters on one annotation count as
one electricity cost.

### 0.3.2

- **Zoom and pan** on the panel's timeline and the card: Ctrl/⌘ + scroll
  or pinch at the pointer, − +, Zoom to it, dragging the time
  axis, Shift + scroll. The period is in the address, so Back works.
  Zoomed in, readings are dots. History is fetched with room either side,
  so zooming in needs no new fetch.
- **Focus** one entity tall with the others as context strips, and **full
  screen**.
- **Taller charts**: S–XL or drag the bar under a chart, remembered per
  entity; more value labels when taller; the card's `chart_height`.
- **Annotate from anywhere**: an Annotate tile card feature, an Annotate
  button card, `text.annotations_quick_note`, `button.annotations_mark_now`,
  links that open the editor filled in, the `annotations.add` action, and
  an optional Annotate button in more-info dialogs (off by default).
- **Entity picker** with search, filters by area, type, device and
  label, presets (Energy dashboard, annotated, meters, watched), several at
  once, and saved views.
- **Handles** on both edges of the selection, with snapping, keyboard
  nudges and Escape; one shared span across meters, each measured over
  its own change.
- **Moments** look like moments: a line with a diamond, not a narrow box.
  A short or shaky click makes one; Shift + drag turns one into a range.

Fixes from two persona testers:

- **List search** as you type, across label, note, tags and entity names
  and ids, case-insensitive and inside words ("plumber", "water", "gas"),
  with matches highlighted and a date range.
- **Power annotations are energy.** A power sensor's amount is the energy
  over the span (kWh, by the trapezoid rule over its history), with the
  average and peak power in the readout and editor; shown in the editor,
  List, chart labels and Library. It had shown a single power reading.
- **Cumulative meters measured.** A night span on a lifetime energy meter
  (about 53,513 kWh) or a grid-cost meter said "no change"; it now gives
  the rise over the span. Every total and total_increasing sensor, monetary
  and large ones included, is measured over the span.
- **Each meter over its own span.** A meter's own change counts only if it
  overlaps the annotation's span. Energy and cost meters are measured over
  the annotation's span, or the power sensor's own run, so the sauna's
  cost no longer counts from 31 min before it.
- **Snap on a long span** prefers the change that best covers the
  selection; a selection longer than any one change is kept, with
  **Snap to the biggest change inside**.
- **Long loads are marked.** A sustained block above the power minimum (a
  heater on for hours) is never folded into the small changes.
- **Saved views** change only when you save: hiding or adding a chart says
  "modified · Save / Revert". **Clear charts** removes them all.
- **Quick note** reads a leading or trailing time phrase and "on
  <entity>", accepts the same text twice, and clears itself after saving.
  `when: "this morning"` just after midnight no longer means later today.
- **More-info "Its last change"** shows a change with its amount ("0.8 kWh
  · 11:00 PM–12:00 AM"), not a raw reading, and is chosen by default when
  it just happened.
- **Picker and editor:** a click anywhere on a picker row ticks it; Enter
  in **+ entity** attaches it without saving.
- **Link to this annotation** copies `/annotations?annotation=<id>`.
- **Don't learn from this** (a one-off) keeps an annotation out of the
  Library, its guesses and merges.
- **Moments** that pile up at the edge of a period are one marker with a
  count; a tap on a phone makes a moment (a line), not a box.
- **Now** is saved to the minute it shows; **+ New annotation** starts now
  when now is in the period.
- **Links** to a span measure it (≈ amount), and one ending now opens on a
  period ending now, not a week of empty future.
- **Periods** all roll, ending now, until you page back, and say so.
- The editor fits a narrow card; General-lane labels no longer overlap at
  30 d.
- **Time zones and Data Points.** Notes recorded in Data Points before its
  2026-12-09 fix with a time without an offset (the action UI's time
  picker) were stored by Data Points as UTC, so "10:30" shows as 3:30 AM in
  both Data Points and Annotations. Annotations reads every Data Points
  timestamp as Data Points does; nothing is migrated. To correct one, edit
  its time in either place (by the zone's UTC offset on that date); sync
  carries it across.

Bigger requests are written up as [proposals for 0.4](docs/proposals-0.4.md).

### 0.3.1

- Charts have time and value axes, a readout on hover, press-and-hold or
  the arrow keys, and labels with amounts that never overlap.
- Calmer by default. "What was that?" prompts and starter guesses are
  off until you turn them on; an install that saved its options keeps
  its choice for prompts. **Show unlabeled changes** is off; when on,
  changes are quiet marks, at most 8 a chart, and frequent small ones are
  summarised.
- Detection follows real usage: gas runs split at a 5 min pause, power
  rises pair with falls within 3 h, cycling elements are one block, and
  the power minimum is 500 W.
- Amounts are never written in the background. 0.3.0 filled in missing
  amounts when the Library opened, without changing "updated", and
  measured a span one reading short (a 18 ft³ shower became 12). Now an
  amount is measured only when you save (or create one by service, voice,
  calendar or sync without an amount), the same way as Snap, and saving
  updates "updated". Unsaved spans show "≈18 ft³", not stored. The
  migration that relied on the back-fill is gone.
- Opening an item from the List shows its history (a late load of the
  previous range no longer empties the charts).
- Suggestions weigh size strongly (draw on power sensors), a change of
  nothing gets none, and only labels learned from 3 annotations at 60%
  are offered anywhere.
- A drag can start on a band; a tap without moving opens it. Lifting a
  finger after press-and-hold opens nothing, and the readout stays on
  screen on a phone.
- High power blocks (a sauna at 6–7 kW for 45 min) are one change from
  rise to fall at the gateway's once-a-minute cadence.
- Times carry their day over multi-day periods, and use Home Assistant's
  12/24 h everywhere (What was that? included); list items have their
  date; to-do titles start with the time.
- One count under each chart ("The 8 biggest changes are marked; 475
  small ones are shaded grey"), with "Mark 85 more"; the grey is easier
  to see; a legend for the marks; "since 7:00 AM" instead of "since the
  start"; a first-time tip; ‹ › say "Back 12 h".
- "What was that?" off means no prompts at all, and Settings greys out
  each entity's Ask while it is off.
- Focus stays in the label after Snap; Delete asks in the editor; the
  Settings tab fits a phone.
- **Per hour** view for meters.
- On an annotation across several meters, each meter is measured over its
  own change, found the way a change together is, so dragging on the water
  and ticking gas gives the shower's gas its 18 ft³ (not the 12 ft³ that
  fell inside the water's span), the same as tapping the change together.
  A ticked meter that didn't change says "no change".
- A drag on one meter says when another meter on screen changed with it
  ("Gas meter changed too (18 ft³, 11:01–11:13 AM) · Add"), so the gas of a
  shower dragged on the water isn't missed.
- The List shows every meter's amount ("Water meter 20 gal · Gas meter
  18 ft³"), not only the first's.
- One label whatever its case: a save uses the spelling you wrote first
  ("shower" becomes your "Shower"), and the Library groups labels
  case-insensitively everywhere, per entity and under Changes together,
  showing the first spelling. Saved labels aren't rewritten.
- The selection on the charts follows the editor: after Snap it moves to
  the snapped span, each ticked meter's chart highlights its own part, and
  unticking a meter takes its highlight away.

## Install

### HACS

1. HACS → ⋮ → **Custom repositories** → add
   `https://github.com/jbeuckm/ha-annotations`, type **Integration**.
2. Download **Annotations**, then restart Home Assistant.
3. Settings → Devices & services → **Add integration** → **Annotations**.
   There's nothing to choose.

### Manual

Copy `custom_components/annotations` into `config/custom_components/` and
restart.

## Services

| Service               | Fields                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| `annotations.create`  | `entity_id` (none for a general annotation), `label`, `start` (default now), `end`, `note`, `tags`       |
| `annotations.update`  | `annotation_id` and any field to change                                                                  |
| `annotations.delete`  | `annotation_id`                                                                                          |
| `annotations.totals`  | `period` (day, week, month, custom), `date`, `start`, `end`, `label`, `include_one_offs`, `compare`      |
| `annotations.compare` | `entity_id`, `start`, `end`, `against` (previous, week, month, year, custom), `compare_start`, `elapsed` |

`annotations.create` and `annotations.update` return the annotation;
`annotations.totals` and `annotations.compare` return their results
(response only).

## Websocket API

- **Annotations:** `annotations/list` (`start_ms`, `end_ms`, `entity_ids`,
  `include_general` to also get general annotations with `entity_ids`,
  `general` for only those, `label`, `tag`, `limit`), `annotations/create`
  (`entity_ids` optional), `annotations/update`, `annotations/delete` and
  `annotations/labels`.
- **Finding changes:** `annotations/propose` (`entity_id`, `start_ms`,
  `end_ms`) returns candidate spans and saves nothing.
- **Prompts:** `annotations/pending` (open prompts, and `groups` of similar
  ones), `annotations/answer`, `annotations/answer_many` (`pending_ids`,
  `label`: "label all like this"), `annotations/undo_answers`
  (`annotation_ids`, `pending_ids`) and
  `annotations/dismiss`.
- **Library:** `annotations/library`, `annotations/suggest` (`entity_id`,
  `start_ms`, `end_ms`, optional `amount`), `annotations/changes`
  (unannotated changes in a window, with guesses), `annotations/rename_label`
  and `annotations/forget`.
- **Together:** `annotations/changes_together` (`entity_ids`, `start_ms`,
  `end_ms`) returns unannotated changes where several entities changed
  together, each with its parts and guesses; `annotations/suggest_together`
  (`entity_ids`, `start_ms`, `end_ms`) suggests labels for a span across
  several entities; `annotations/parts` (`entity_ids`, `start_ms`,
  `end_ms`) finds each entity's own change near a span and measures it,
  saving nothing. `annotations/create` and `annotations/update` take an
  optional `parts` map of each entity's own `amount`, `start_ms` and
  `end_ms`.
- **Costs and totals:** `annotations/list` gives each annotation `costs`
  ({entity_id: {cost, currency, source, via, price, per, counted,
  specific}}) and `cost` ({total, currency, priced_by}) where a price
  applies; `annotations/price` (`items` of `entity_id`, `amount`,
  `start_ms`, `end_ms`, and an optional `label`) prices amounts not saved
  yet, with their `total`; `annotations/set_price_meter` (admin; `label`,
  `entity_id` or null for automatic) sets which meter prices a label;
  `annotations/totals` (`period`, `anchor_ms`, or `start_ms` and `end_ms`
  for custom, `label`, `include_one_offs`, `unlabeled`, `compare`:
  `previous` or `elapsed`) returns per-label `rows` (with `priced_by`),
  `previous` and `change`; `annotations/compare`
  (`entity_ids`, `start_ms`, `end_ms`, `against`, `compare_start_ms`,
  `elapsed`, optional `label`) returns each meter's `now`, `then`,
  `change` and `counted`, and the one price's `total`. Both add
  `weather` (null for spans under 12 hours): `now` and `then` degree-days
  ({hdd, cdd, hours, of_hours, mean}), `season` (`heating`, `cooling`,
  `both` or null), `per_degree_day` per meter, `sentences`, and `missing`
  (`no_source` or `no_data`) when there is none.
- **Weather:** `annotations/weather` (the outdoor temperature `source`
  as set, `entity_id` used, `detected`, `base`, `unit`, `candidates`),
  `annotations/set_weather` (admin; `source`: `auto`, `none` or an
  entity id, and `base`, null for the default) and
  `annotations/outdoor_temperature` (`start_ms`, `end_ms`: readings for
  the charts' line).
- **Entities:** `annotations/entities` (annotated entities, newest
  first, and the favourites), `annotations/favourites`,
  `annotations/set_favourites` (admin; `entity_id` and `favourite`, or
  the whole `entity_ids` list), `annotations/views` and
  `annotations/set_views` (admin).
- **Settings:** `annotations/watched` and `annotations/set_watched`.
- **Import:** `annotations/import` (admin; `items`) adds annotations in
  bulk, skipping repeats by `source_id`. The panel no longer uses it.
- **Data Points:** `annotations/datapoints_status`,
  `annotations/datapoints_sync` (sync now; returns the status) and
  `annotations/datapoints_export` (every annotation as Data Points events).

The `annotations_changed` event fires on every change.

## Data

Everything is stored in `annotations.db` in your Home Assistant config folder,
and it's included in Home Assistant backups.

## Development

```bash
pnpm install          # frontend tooling and git hooks
pnpm py:install       # Python venv with pytest and ruff
pnpm test             # vitest, then pytest
pnpm lint             # eslint, prettier, tsc
pnpm lint:py          # ruff
pnpm build            # writes custom_components/annotations/frontend/annotations.js
```

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/).
The built bundle is committed, so a HACS install needs no build step.

## License

Apache License 2.0. The bump finder is derived from HASS-Data-Points; see
`NOTICE`.
