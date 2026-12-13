# Annotations 0.4.2: a three-person review panel

Three reviewers used Annotations 0.4.2 on the owner's real Home Assistant,
each on their own, and then read each other's notes and discussed them:

- **Home hobbyist** — two years of Home Assistant, mostly on a phone.
- **Visual/UI designer** — dark and light themes, desktop and phone.
- **UX researcher** — came to it cold; timed tasks on desktop and phone
  (touch).

This document gives each reviewer's notes (edited for length), the
discussion, what all three agree on, where they still disagree, and a
ranked list of recommended changes for the owner to decide on. The plain
bugs they found were fixed in 0.4.3; they are listed at the end, with what
actually caused each one. Nothing from the discussion that is a design,
wording or structural choice has been changed.

## First impressions

### Home hobbyist

| Job                          | How it went                                                                                                                                                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What did the gas do today?   | Partly. The main chart is a climbing running total, which tells nothing. Found **Per hour** by accident (it looks like text, not a button); the bars then made sense (2–3 am, 8–9 am, 12–1 pm). It says _when_, never _what_. |
| Label a shower and the dryer | Yes, the best part. Dragging across the bars opened a form already saying "≈30 ft³ · $0.34" and "≈2.93 kWh · $0.54". On a phone an hour is about 20 px wide: fiddly.                                                          |
| Note the furnace filter      | Easy (**+ Add annotation** on General). But on the chart it is a tiny purple diamond squashed against the right edge with no text: "I'd never spot it again."                                                                 |
| How many showers this week?  | Mostly. **Totals → Week** is a tidy bar chart, and "Unlabeled ≥ $33.27" was an eye-opener. But every row repeats "new / last week, same time: 0×", which is noise.                                                            |
| Star the meters              | Easy, and it stuck.                                                                                                                                                                                                           |

- **Confusing:** "Show unlabeled changes" said "0 changes are marked; 25
  small ones are shaded grey, about 8 ft³ each". Jargon: "snap to change",
  "unlabeled changes", "one-off".
- **Annoying:** the running-total default; Per hour not looking tappable,
  and off again after a reload; the range back to 24 h after a reload; the
  "Drag across a chart…" tip coming back; long robot-style sentences among
  the **Label as** chips; labels saved as one-offs suggested straight away;
  one-tap delete with no "are you sure" (Undo helps).
- **Loved:** live ft³ and $ while dragging; Undo after save and delete; the
  Totals bar chart.
- **To a friend:** "Turn on Per hour, drag across the bumps, then look at
  Totals. Surprisingly good at putting a price on a shower."
- **Keep it?** Yes, for the costs. Would want it to _guess_ what a bump
  was.

### Visual/UI designer

Dark theme:

1. **Annotation labels** stack at the top right of each chart, often 100
   px or more from their band; at 7 d and 30 d the bands are hairlines in
   look-alike purple, teal and blue. → Anchor each label to its band's
   start with a leader line; bands at least 4 px wide with a 15 % fill;
   long cost detail into a tooltip.
2. **Compare line** is grey and dashed, the same hue as the current line,
   with no legend. → Current line in the primary colour, the comparison
   muted, a two-item inline legend.
3. **Controls aren't Home Assistant's own** (native selects, checkboxes,
   date pickers, custom chips). → `ha-select`, `ha-switch`,
   `ha-date-input`, `ha-filter-chip`, `ha-button`, `ha-card`.
4. **Phone:** controls fill more than half of the first screen before any
   chart. → One sticky toolbar row and a bottom-sheet menu; dismiss the hint
   for good.
5. **Totals table is noisy:** "Times" (right-aligned) runs into "Used" ("1
   4.45 kWh"); "last week, same time: 0×" on every row, four lines on a
   phone; the legend lists bars that aren't drawn. → Right-align numbers, a
   "new" chip, hide empty legend items.
6. **The empty state contradicts itself:** "Energy meters (2)" looks
   selected, with no chart under "Pick what to look at". → Chip state =
   what's shown; say "nothing annotated in this range".
7. **Library rows are crowded** (Show, Rename, a select, Don't suggest; a
   "×1" column wastes about 100 px; seven lines on a phone). → One primary
   control and a ⋮ menu.
8. **Small details:** axis text about 10 px; raw entity ids beside
   friendly names; a cryptic "S" size select; weak headings; a link-styled
   "Open in Annotations" in the dialog. → 12 px minimum, friendly names, an
   icon, HA's type scale, a text button.

Good: the tile feature looks native; the range editor's band and handles
are clear and tactile; the Annotate dialog reads well (but cap its
suggestion chips: seven, some of them sentences); wording is consistent;
dark-theme contrast is adequate.

Light theme: bands nearly disappear (pale outlines on white: use about 25 %
fill and a darker edge); the compare line is buried under a dense black
power line; the near-black data line dominates (use the theme's primary and
secondary colours); disabled chips and "Clear charts" are nearly invisible
and the grey hint box looks foreign; the palette carries no meaning (one
accent per meter type, energy, gas and water, as on the Energy dashboard).

**One thing:** tie each annotation's label and colour to its band, and make
bands visible at every zoom.

### UX researcher

| Task                      | Clicks     | Hesitation                                             | Success    |
| ------------------------- | ---------- | ------------------------------------------------------ | ---------- |
| What is it for?           | 1          | low; the empty-state copy is good                      | yes        |
| Gas and electricity       | 1          | the Energy meters chip looked already selected         | yes        |
| Shower yesterday morning  | 4 + typing | high: hourly bars only, and the furnace hides a shower | roughly    |
| A general event           | 2 + typing | the new marker is invisible                            | yes        |
| Find both again           | 2 each     | impossible with the keyboard                           | mouse only |
| This week vs last         | 1          | high: no grand total                                   | partial    |
| Today vs yesterday        | 2          | low                                                    | yes        |
| Adjust the edges          | 4          | low; live figures; touch and arrow keys both work      | yes        |
| Annotate from a dashboard | ~6 looking | no card; nothing in more-info                          | no         |

Issues:

1. **Charts moved by themselves.** Open charts vanished three times while
   working, and once a click landed on a chart that had just reappeared and
   opened an unwanted New annotation. (Guessed cause: charts and range kept
   per user on the server.) → Per device; never re-lay out under the
   pointer.
2. **Totals can't answer "this week vs last":** no grand total, "new · 0×",
   "≥ $33.72 (partial)". → A top line "This week $X vs last $Y (±%)", split
   by meter.
3. **Words don't match:** "What happened?" vs "Label as:" vs the error "Add
   a label first." vs Tags vs Note vs Home Assistant's own labels; the error
   sits beside Save, not on the field. → One word ("Name"), an inline error.
4. **The List can't be used by keyboard or screen reader** (Tab skips the
   rows); the "What happened?", Note and From/To inputs had no names. → Rows
   as buttons or links; name every input.
5. **A general annotation made now** is drawn on the chart's right edge,
   barely visible. → Room at the right edge; highlight it briefly; "Show"
   in the toast.
6. **Accessible names differ from the visible text** ("Energy meters (2)"
   read as "Open gas meter Reading…"; "Snap to change" as "Fit the start
   and end…"); Per hour's state is only blue text. → Names start with the
   visible words; `aria-pressed`.
7. **No way in from a dashboard:** no card, nothing in more-info (that
   option is off in the integration's options). → Ship a card, or turn it
   on by default.
8. **Touch targets** are 26 px on a phone, the arrows 30 × 26; on short
   spans the two 44 × 78 edge handles overlap. Every save is learned into
   the Library and suggestions unless One-off is ticked. → At least 44 px;
   offset the handles.

Good: Undo toasts rather than confirms; live amount and cost while
dragging; focus goes to "What happened?"; a List row opens the timeline
zoomed with the editor; Compare's text is plain ("vs yesterday: +44 ft³
(+17%) · +$0.49"); the handles work from the keyboard; the range is in the
URL; touch drag works.

**One thing:** keep open charts and the time range per device.

## Discussion

Each reviewer read the other two's notes and answered.

### Home hobbyist

- **Felt it too:** the invisible filter marker (all three noticed it);
  the "new · 0×" noise in Totals; no grand total ("showers this week: $X");
  a chip that looks selected with nothing showing; small phone targets; the
  range slipping back to 24 h.
- **Don't care about:** fill percentages, leader lines, 10 vs 12 px axis
  text, the light theme, Library column widths, which exact Home Assistant
  controls are used "as long as they work".
- **Would make it worse:** a wall of HA-style chips before the chart; a
  bottom-sheet toolbar ("I'd never find Per hour or Today again — I found
  Per hour by accident as it is"); a confirm on delete ("Undo worked
  great"); more learning and suggestions ("already cluttered with robot
  sentences — fewer and shorter"). Renaming to "Name" is fine, but "What
  happened?" is friendly.
- **What the others missed:** the running-total default answers nothing,
  so per-hour bars should be the default for meters; Per hour doesn't look
  tappable and turns itself off after a reload; it shows _when_, never
  _what_; "Unlabeled ≥ $33" was the eye-opener and nobody built on it.
- **Top 3:** (1) per-hour bars by default, with a clear toggle that
  remembers; (2) guess what a bump was ("Shower? Dryer?") from my own past
  labels, with a yes/no tap; (3) a plain total line at the top of Totals,
  drop "0×", and keep the range and charts per device.

### Visual designer

- **Contradicted:** I ranked band and label placement first, but the
  hobbyist never noticed; their problem came earlier: the running total is
  the wrong default chart, and Per hour looks like text. The right-edge
  diamond was a real failure for them, not a detail. Sentence-long labels
  bothered them more than the number of chips.
- **My own advice that would hurt:** cost detail into a tooltip hides
  what they love, and a phone has no hover, so keep it visible and shorter;
  a bottom sheet would bury Per hour; HA-native chips are polish, not the
  fix.
- **With the UX researcher:** agree that nothing may jump under the
  pointer; 44 px targets and offset handles (an hour is about 20 px on a
  phone); a Totals headline beats column tweaks. Partly disagree on "Name":
  the editor's hierarchy (label vs note vs tags) has to be fixed at the same
  time.
- **Top 3:** (1) per-hour or per-day bars by default for meters, the
  toggle a real segmented button; (2) annotations findable at every zoom:
  wider filled bands, labels anchored to their bands, room at the right
  edge for "now"; (3) a Totals headline "This week $X vs last week $Y",
  without "new / 0×".

### UX researcher

- **Contradicted:** the List reads well for sighted touch users but is
  still unreachable by keyboard and screen reader; Undo is enough (agree);
  the running total is the real barrier, bigger than Per hour's state cue;
  "One-off" still being learned from is a bug; they want guesses; they want
  more remembered, not less.
- **My own advice that could backfire:** "Name" implies a one-off title,
  but people think in reusable, totalled labels, so use "Label" everywhere
  and drop "What happened?". "No way in from a dashboard" was wrong: the
  designer found the tile feature and the Annotate dialog, and a card would
  duplicate them.
- **With the designer:** strongly agree on HA-native controls (they fix
  accessible names, target size and on/off state at once); partly disagree
  on the bottom sheet: keep Per hour and Compare on the sticky row and move
  the range arrows and chart size into the sheet; agree on anchored labels
  and visible bands, with a phone fallback for leader lines and not colour
  alone.
- **Top 3:** (1) a per-hour usage chart by default, with a native switch
  that shows its state and survives a reload; (2) "Label" as the one term,
  One-off honoured, short suggestions only, guesses offered; (3) findable
  annotations: anchored labels on visible bands, room at the right edge,
  keyboard-reachable List rows. Per-device charts drop to fourth: a login
  shared among the testers exaggerated it.

## What all three agree on

- **The running total is the wrong default for a meter.** Per-hour (or
  per-day) bars answer "what happened when"; the toggle must look like a
  control and remember its state.
- **Totals needs a headline:** this week against last week in dollars, and
  far less "0×" noise.
- **An annotation made now must be visible**, not a clipped diamond at the
  right edge, and annotations should be findable at every zoom.
- **Nothing may move under the pointer**, and charts and range should be
  kept per device.
- **Undo beats confirmation dialogs**; live amount and cost while dragging
  is the best part.
- **Suggestions should be fewer and shorter**, and a one-off must never be
  learned from.
- **Phone targets are too small** (26 px), and the edge handles overlap on
  short spans.

## Where they still disagree, and why

| Question                                  | Positions                                                                                                                                                                                                                                                             | Why it matters                                                                                                  |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **A bottom-sheet toolbar on phones**      | Designer: one sticky row plus a sheet, to get charts on the first screen. UX: a sheet, but with Per hour and Compare kept on the sticky row. Hobbyist: against; he found Per hour by accident and would never find it, or Today, in a sheet.                          | The first screen is crowded, but the controls people need most are the ones a sheet would hide.                 |
| **"Name" vs "Label" vs "What happened?"** | UX (first): "Name". UX (after discussion): "Label" everywhere, as people think in reusable, totalled labels. Designer: fine, but only with the editor's hierarchy (label, note, tags) fixed at the same time. Hobbyist: "Name" is OK, "What happened?" is friendlier. | One word would remove the mismatch between field, chips and error; which word decides how reusable labels feel. |
| **Cost detail: tooltip vs visible**       | Designer (first): long cost detail into a tooltip to declutter. Designer (after) and hobbyist: keep it visible and shorter; the cost is what people love, and a phone has no hover.                                                                                   | The figures are the product's main payoff.                                                                      |
| **How much to learn**                     | Hobbyist: suggestions already cluttered; fewer and shorter, but would like it to guess what a bump was. UX: honour One-off, offer guesses with a yes/no, remember more rather than less. Designer: cap the chips.                                                     | Guessing needs learning; learning without limits produces the "robot sentence" chips everyone disliked.         |

## Recommended changes, ranked

For the owner to decide; none of these is made in 0.4.3.

| #   | Change                                                                                                                            | Wanted by                                                                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | **Meters default to per-hour bars** (per-day on long spans), with a clear toggle that looks like a control and is remembered.     | All three                                                                                 |
| 2   | **A Totals headline**, "This week $X vs last week $Y", split by meter, without the "0×" noise.                                    | All three                                                                                 |
| 3   | **Annotations findable at every zoom:** visible filled bands, labels anchored to their bands, room at the right edge for "now".   | Designer, UX researcher; hobbyist on the marker                                           |
| 4   | **Guesses for unlabelled bumps** from your own past labels, with a yes/no tap.                                                    | Hobbyist, UX researcher                                                                   |
| 5   | **One term, "Label"**, and short suggestions only.                                                                                | UX researcher; hobbyist on clutter; designer wants the editor's hierarchy fixed alongside |
| 6   | **Home Assistant's own controls, 44 px touch targets**, and a sticky row that keeps Per hour and Compare visible.                 | Designer, UX researcher; hobbyist against burying them                                    |
| 7   | **Colour that means something per meter type** (energy, gas, water, as on the Energy dashboard), and contrast in the light theme. | Designer                                                                                  |

Also raised, smaller: a dashboard card (the UX researcher withdrew this,
since the tile feature and Annotate dialog already exist); turning the
more-info option on by default; a "Show" action in the save toast; the
Library row layout; inline field errors; plainer words than "snap to
change" and "unlabeled changes".

## Bugs fixed in 0.4.3

Each was traced to its cause in the code before fixing; some causes differ
from the reviewers' guesses. Each fix has a test.

1. **Charts vanished and reappeared under the pointer.** Not server-side:
   the charts in "View: with annotations" were derived on every render from
   the annotations in the period, and the charts already shown were kept
   only for the browser tab (session storage). A new tab or session showed
   a different set, and a save or delete anywhere (another device, or
   another tester on the same login) added a chart mid-session. The
   reviewers' scripts started a fresh browser session for each task, so they
   saw this often. **Fix:** charts shown are kept in this browser, and
   entities with annotations join only when you load a period or save one
   yourself, never on a save elsewhere or the minute's roll.
2. **The range dropped back to 24 h after a reload.** On its first update
   the timeline replaced the period read from the address with its default
   24 h, so any range was lost on a reload; Today was also written as "hours
   ending now". **Fix:** the period from the address is kept, Today is
   written as `#day=today`, and the period button last chosen is remembered
   in this browser for when the panel opens from the sidebar.
3. **One-off labels were suggested straight away.** The Library and its
   guesses already left one-offs out, but the plain list of labels behind
   the editor's **Label as** chips, the Annotate dialog and notification
   buttons did not. **Fix:** one-offs are left out of those lists, server
   and panel.
4. **The "Energy meters (N)" chip looked selected with no charts.** On a
   first visit the opener was drawn filled in, like a pressed button.
   **Fix:** openers are never filled in.
5. **A general annotation made now was a clipped diamond at the right
   edge.** It was drawn at the plot's very edge, half outside it. **Fix:**
   moments, clusters and the overview's diamonds are kept whole inside the
   plot.
6. **Totals:** "Times" and "Used" had only 8 px between a right-aligned
   count and left-aligned text; the legend always listed the previous
   period. **Fix:** room between the two columns and tabular figures; a
   legend entry only for bars that are drawn.
7. **Accessibility:** List rows were plain list items with a click
   handler. **Fix:** each row is a button that Tab reaches and Enter or
   Space opens, named by its text, label first. The editor's, Annotate
   dialog's and List's fields carry their visible words as names (the
   editor's End field also took in its button's text).
8. **Edge handles overlapped on short spans.** Both 44 px touch hit areas
   were centred on their edges, so the end's covered the start's. **Fix:**
   close handles meet in the middle and reach outwards, each as wide as
   before.
9. **"Icon not available" in Settings → Updates.** Home Assistant 2026.3
   and later (checked on 2026.11 and 2026.12) serve a custom integration's
   own `brand/icon.png`. **Fix:** a simple tag icon is shipped, 256 and 512
   px.

Checked and found not to be code bugs:

- **Per hour switching off and the tip coming back after a reload.** Both
  are kept in this browser's local storage, and survive a reload in the
  same browser (now covered by a test). The reviewers' runs each started in
  a fresh browser profile, where nothing is remembered.
- **Accessible names from tooltips.** In Chrome's accessibility tree the
  buttons are named by their visible text ("Energy meters (2)", "Snap to
  change"); the long text is their tooltip (description). The reviewer's
  tool read the tooltip first. Per hour already exposes `aria-pressed`.
