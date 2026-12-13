# Annotations 0.4.0: a first-time user's UX review

Reviewed on 0.4.0 (9144bbe) in a throwaway Home Assistant 2026.12.1 with 16
days of demo water, gas, power and temperature and Energy dashboard prices.
Desktop 1440 × 900 and phone 390 × 844 with touch, light and dark themes.
I started cold, as someone who has just installed the integration, and did
the core jobs before reading the README. Fixes made in 0.4.1 are marked
**Fixed**; screenshots are in [`docs/ux/`](ux/) (demo data only).

## How a user should think about it (the mental model)

> **An annotation is a note pinned to time.** It is either a **moment**
> (one time) or a **range** (a start and an end), it has a **label** ("what
> happened") and it is **on** zero or more entities. With no entity it is a
> **general annotation** ("on holiday").

1. **The timeline is where you look and annotate.** Each chart is an
   entity's history. Drag across a chart for a range, tap for a moment, tap
   an annotation to edit it. Annotations are coloured bands; the strip at the
   top shows all of them in the period, and the **General** lane holds the
   ones on no entity.
2. **Annotations on a meter are measured.** On a water, gas or energy meter,
   an annotation knows how much was used in it and, with Energy prices, what
   that cost. **Snap to change** fits a rough range to the change the meter
   actually made. One annotation can be on several meters at once (a shower
   is water _and_ gas).
3. **Labels add up.** Every label you use builds two things: **Totals**
   (how often, how much, what it cost, against the period before) and the
   **Library** (what each label typically looks like on each entity).
4. **Nothing happens on its own.** The integration never annotates for you.
   Suggestions from your own labels appear in the editor; starter guesses
   and "What was that?" prompts are opt-in.

Everything else (List, Calendar, To-do, tile feature, more-info, quick note,
Mark now, Assist, links) is another door into the same annotations.

## Recommended terminology

| Use                         | Means                                                           | Avoid in the UI                         |
| --------------------------- | --------------------------------------------------------------- | --------------------------------------- |
| **Annotation**              | the thing you save                                              | note, event, entry (except in Calendar) |
| **Label**                   | an annotation's name, "what happened"                           | title, name, kind                       |
| **Moment** / **Range**      | an annotation with one time / with a start and an end           | point, span, selection, band, window    |
| **General annotation**      | one on no entity                                                | "not on an entity" as a heading         |
| **Entity**                  | as everywhere in Home Assistant                                 | sensor, device (when it means entity)   |
| **Meter**                   | an entity that counts up (water, gas, energy)                   | cumulative sensor                       |
| **Change**                  | a rise the integration found on a meter or a power sensor       | event, edge, step, part                 |
| **Snap to change**          | fit the range to the change it covers                           | fit, auto-trim                          |
| **Known change** (Library)  | a label as it typically looks on one entity                     | pattern, signature                      |
| **One-off**                 | an annotation kept out of the Library ("Don't learn from this") | exception, ignore                       |
| **"What was that?" prompt** | the optional question about an unlabeled change                 | detection, alert                        |
| **Unlabeled**               | what meters used outside any annotation (Totals)                | other, rest                             |

"Part" (one meter's share of an annotation) stays an API word; the UI says
"Water meter 30 gal".

## Click counts for the core jobs

Counted as pointer actions (clicks, taps, drags); typing a label is not
counted. Desktop / phone, re-run in the same test Home Assistant after the
0.4.1 changes.

| Job                                      | 0.4.0                                                                                  | 0.4.1                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Understand what you're looking at (cold) | 3 / 3: no chart until **+ Add entity** → preset → **Add**                              | 1 / 1: **Show my Energy meters**                |
| Label a shower (water only)              | 4 / 4: drag, **Shower** chip, **Snap to change**, **Save**                             | 4 / 4                                           |
| Label something on two meters            | 5 / 5: drag, chip, **Add** (gas changed too), **Snap**, **Save**                       | 5 / 5, then **Undo** is one tap if it was wrong |
| Record a general event                   | 2 / 2: **+ Add annotation**, type, **Save**                                            | 2 / 2                                           |
| Find it again                            | 2 / 2: **List**, type, open; the charts then vanished (finding 3)                      | 2 / 2, charts kept                              |
| See costs and this week against last     | 1 / 1: **Totals**                                                                      | 1 / 1, "so far" said                            |
| Adjust a range                           | 3 / fails: on a phone the tap made a new moment (finding 2)                            | 3 / 3: tap it, drag a handle, **Save**          |
| Zoom in                                  | 1 / 1: **+**, Ctrl/⌘ + scroll, or pinch                                                | 1 / 1                                           |
| Annotate from a dashboard tile           | 4 / 4: **Annotate**, label (Laundry not offered: typed), **Its last change**, **Save** | 4 / 4, the water meter's own labels are one tap |
| Delete by mistake and get it back        | impossible                                                                             | 1 / 1: **Undo**                                 |

## Findings, worst first

Ranked by how badly they would confuse or slow a first-time user. Severity:
critical (blocks a core job), major (slows or misleads), minor (polish).

### 1. Critical: the first screen has nothing to annotate on — **Fixed**

![Cold start](ux/before-00-cold-timeline.png)

- **What happens.** A fresh install opens on an empty timeline: a General
  lane, a grey tip "Drag across a chart to annotate…" and "No annotations in
  this period. Add an entity below…". There is no chart to drag across. The
  way forward is a small **+ Add entity** button under the text, and the
  same instructions appear three times (tip, empty text, footer).
- **Expected.** The first screen offers the obvious charts. The Energy
  dashboard already says which meters matter.
- **Change.** An empty state that says what the panel is for in one line
  and offers **Show my Energy meters** (one click: water, gas, electricity
  from the Energy dashboard) beside **Choose entities…**. Nothing is
  annotated and nothing is saved on the server. The tip appears only once
  there is a chart.

### 2. Critical: tapping an annotation where its line is drawn makes a new moment — **Fixed**

![Phone: tapping the sauna opens a new moment](ux/before-m-18-edit-sauna.png)

- **What happens.** Tapping the Sauna on a phone opened "New annotation ·
  Moment · 6:45 PM" instead of the Sauna. The plotted line sits on top of
  the band and takes the tap, so whether a tap opens an annotation depends
  on whether you hit the line. On a phone's narrow chart a busy power line
  covers most of the band. Adjusting a range on a phone was effectively
  impossible.
- **Expected.** A tap anywhere inside a band opens it.
- **Change.** Hit-test by time: a tap whose time falls in an annotation (or
  within a few pixels of a moment) opens it, whatever element is on top.

### 3. Critical: charts disappear when you zoom, pan or open something from the List — **Fixed**

![After opening from the List: no charts](ux/before-17-list-opened.png)

- **What happens.** The default view plots "entities with annotations _in
  this period_". Opening "Plumber" from the List zoomed to 4 hours with no
  other annotation, and every chart vanished, replaced by "No annotations in
  this period. Add an entity below…". Zooming in or paging back does the
  same. Charts the user just added were kept, but ones that came from
  annotations were not.
- **Expected.** Charts stay put while you move through time; only ✕ removes
  one.
- **Change.** A chart shown once stays for the visit. Annotated entities
  still appear when you reach their annotations.

### 4. Major: the editor's text and fields are hard to see, and in an odd order — **Fixed**

![Editor](ux/before-13-editor-snapped.png)

- **What happens.** The editor is a grey block (`--secondary-background-color`)
  on which secondary text is about 3.8:1 (below WCAG AA's 4.5:1), and the
  field borders almost vanish (Tags looks like a label, not a field). Fields
  run What happened → chips → Start/End → **Tags** → On → one-off → Note.
  The question a newcomer has after the label ("on which meters?") comes
  after Tags. **Snap to change**, the step that makes a rough drag exact,
  is a plain button between Save and Cancel.
- **Expected.** Label, then where (meters), then when, then note; optional
  things last. Clearly visible fields.
- **Change.** The editor is a card with an outline and a coloured edge on
  the card background, with a real heading. Order: What happened → On →
  Start/End with **Snap to change** beside them → Note → Tags and
  one-off. The editor's footer stays Save / Cancel / Delete.

### 5. Major: delete can't be undone, and nothing confirms a save — **Fixed**

- **What happens.** Delete asks "This can't be undone." Saving closes the
  editor without a word, so a mis-save (wrong label, wrong meter) goes
  unnoticed.
- **Expected.** Home Assistant's own pattern: a toast at the bottom with
  **Undo** (as when deleting from a to-do list or dashboard).
- **Change.** After a save or a delete a Home Assistant toast says what
  happened ("Saved Shower", "Deleted Shower") with **Undo**. Undo puts the
  annotation back as it was (a deleted annotation comes back with a new id).
  With Undo, Delete no longer asks first.

### 6. Major: two "add" buttons with different names, and a cluttered footer — **Fixed**

![Timeline footer](ux/before-01-timeline.png)

- **What happens.** "+ Add annotation" (General lane) makes a general
  moment now; "+ New annotation" in the footer makes a moment now on
  whichever chart happens to be first. The footer also mixes **+ Add
  entity**, a View menu, **Clear charts** (which removes every chart with no
  undo), the unlabeled-changes switch and a permanent paragraph of
  instructions.
- **Expected.** One way to start an annotation without the mouse, named one
  way.
- **Change.** One **+ Add annotation** (in the General lane: a moment now,
  with every charted entity offered as a checkbox). The footer's "+ New
  annotation" and the permanent paragraph are gone; the instructions live
  in the dismissible tip, which can be brought back with **How to
  annotate**. **Clear charts** asks first.

### 7. Major: the General lane looks like a disabled text field — **Fixed**

![General lane](ux/before-15-general-editor.png)

- **What happens.** "not on an entity" is drawn as a grey pill (a CSS class
  shared with the tip), so it reads as an empty input. The lane under it is
  invisible: nothing says it can be dragged or tapped. The coloured strip
  above it (all annotations in the period) has no name.
- **Expected.** A lane that looks like a place to put things.
- **Change.** The lane has a faint fill and border and, while empty, says
  "drag or tap here for something on no entity, like a holiday". "not on an
  entity" is plain secondary text. The overview strip's tooltip names it.

### 8. Major: the tile dialog offers the wrong labels first — **Fixed**

![Tile dialog on the water meter](ux/before-m-31-tile-dialog.png)

- **What happens.** Annotate on the water meter's tile offers "Plumber,
  Shower, Cold snap, Tap dripping, Dryer at 3 am, Space heater left on,
  Window open, Sauna": the eight latest labels anywhere. Laundry and
  Dishwasher, the water meter's own, are missing.
- **Expected.** This entity's labels first, most used first.
- **Change.** The dialog puts the entity's own labels first (by how often
  they're used on it), then the rest.

### 9. Major: Totals compares a week in progress with a whole week — **Partly fixed**

![Totals](ux/before-04-totals.png)

- **What happens.** On Sunday morning "this week" is 6½ days and is
  compared with all of last week, so changes read "+691%" in red. Nothing
  says the current period isn't over.
- **Expected.** "So far", and ideally a like-for-like comparison.
- **Change (made).** The period reads "Mon, Dec 7 – Sun, Dec 13 · so far"
  and the comparison line says "This week so far, compared with all of last
  week". Comparing with the same part of last week needs a backend
  parameter; see the questions.

### 10. Major: settings live in two places under two names — **Fixed**

![Settings tab](ux/before-00-cold-settings.png)

- **What happens.** The panel's Settings has "Ask 'What was that?' about
  new changes"; Devices & services → Configure calls the same switch "Look
  for changes". Notification targets, quiet hours, the sidebar and the
  more-info button are only in Configure, and the panel doesn't say how to
  get there except in a sentence. The per-entity minimum field's
  placeholder is cut to "defaul".
- **Expected.** One name; a button to the rest.
- **Change.** The option is called 'Ask "What was that?" about new
  changes' in both places; Settings has **More options** opening the
  integration's page; the placeholder reads "auto".

### 11. Major: the Library shows starter guesses that are turned off — **Fixed**

![Library, cold](ux/before-00-cold-library.png)

- **What happens.** With "Suggest common appliances" off (the default), the
  Library still lists 21 starter guesses as if they were in use. A newcomer
  reads them as their own data or as something that will be suggested.
- **Expected.** Hidden or clearly marked as off.
- **Change.** While off, they're folded under "Starter guesses (off): turn
  on in Settings to have them suggested".

### 12. Minor: tab order puts an optional, off-by-default feature second — **Fixed (order only)**

- **What happens.** Timeline, **What was that?**, List, Library, Totals,
  Settings. The second tab is a feature that is off by default and, when
  off, is an empty page saying so.
- **Change.** Timeline, List, Totals, Library, What was that?, Settings
  (the order of the core jobs). Whether to hide it while off is a question
  below.

### 13. Minor: tabs aren't keyboard tabs — **Fixed**

- **What happens.** The tab buttons have `role="tab"` but no
  `aria-controls`, no tab panel and no arrow keys; every tab is a Tab stop.
- **Change.** A `tabpanel`, roving focus and ← → / Home / End, as
  WAI-ARIA tabs.

### 14. Minor: the hover readout stays on the chart after a drag

![Readout left over a new range](ux/before-13-editor-snapped.png)

The readout from where the drag ended stays over the new selection until
the pointer leaves the chart. Left as is: it's informative (the reading at
the edge) and moves away with the pointer.

### 15. Minor: colours

- Laundry's red (#ef4444 from the label palette) reads as an error next
  to red "+$0.31" in Totals. Left: label colours are stable per label and
  changing the palette would recolour everyone's history.
- Light and dark: chart lines, axes and bands are readable in both
  ([dark](ux/before-dark-01-timeline.png)). The primary button (white on
  `--primary-color`, 2.8:1) is Home Assistant's own style and is left.

### 16. Minor: smaller things

- The editor's "+ entity" box is a free-text field with every entity id in
  a datalist; it reads as a stray input. Its placeholder is now "+ another
  entity".
- The dashboard card's meter header wraps into three lines in a narrow
  column. Left.
- Totals' "Unlabeled" row is italic and last, though it is often the
  biggest cost. Left: that's the right place for a remainder.

## What works well

- Drag to annotate, Snap to change and "Gas meter changed too · Add" make
  the two-meter shower a five-action job with exact amounts and costs.
- The tile feature's dialog is a good Home Assistant-native dialog;
  **Its last change** with its amount is the right default after a shower.
- Costs in labels, List and Totals ("Shower · 30 gal · $0.30") answer
  "what did that cost?" with no extra step.
- Calendar, To-do and Logbook integration means annotations show up where
  Home Assistant users already look.
- Keyboard access to the charts (arrow keys, Enter, + −) is unusually good.

## Questions for the owner

1. **Hide "What was that?" while it's off?** Today the tab is an empty page
   with a switch. _Recommendation:_ hide the tab while the feature is off
   and there are no prompts; the switch stays in Settings. I only moved it
   to fifth place.
2. **Show the Energy meters on first open without a click?** The empty
   state now offers them with one click. _Recommendation:_ keep the click:
   it's explicit and costs one tap once, and a household with 30 Energy
   sensors shouldn't get 30 charts unasked.
3. **Like-for-like comparisons in Totals?** "This week so far vs the same
   part of last week" needs an `annotations/totals` option.
   _Recommendation:_ add `compare: "elapsed"` as the panel's default for a
   period in progress; keep "whole period" in the API.
4. **Make "Don't learn from this" a tag-like chip?** It's a long checkbox
   sentence. _Recommendation:_ leave as is until the Library has more users.
5. **Label colours.** Red and green come up as label colours and also mean
   "up" and "down" in Totals. _Recommendation:_ drop red and green from the
   label palette for new labels only.
