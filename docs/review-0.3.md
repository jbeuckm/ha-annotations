# Review of Annotations 0.3

How this review was done: a clean Home Assistant 2026.12 in Docker, the
integration added through the UI, six days of made-up history (water, gas,
house power, living-room temperature: showers, furnace cycles, toilet
flushes, a kettle, a fridge, a dishwasher, a dryer, an open window) and a
live run that fed a shower, a dryer and a kettle on top of it while HA
watched. Every tab, the editor, the card, Calendar, To-do, Activity, History,
the dashboard button, the voice tools (through a stand-in agent), a fake
Data Points and a fake phone (notify calls logged to a file) were used as a
new user would. Desktop at 1280 px, a 390 px touch phone, light and dark
themes, keyboard only, a few hundred annotations, and a restart of HA with
the data kept.

Review screenshots are in the reviewer's scratch folder
(`…/scratchpad/ha/review/`); names below refer to it.

Severity: **blocker** (stops a common task), **major** (a common task is
wrong, lost or very hard), **minor** (works, but confuses or slows),
**polish**.

**Status** is the commit that fixes it, _needs your call_, or _proposal_
(not built).

## Verdict

Creating an annotation is quick once you know the gesture: drag across a
chart, or tap a dashed change, pick a guess, save. The guesses are often
right and the "changes together" idea (a shower is water and gas) is the
best part of the product. Reading annotations back was the weak side: saved
annotations were coloured bands with their names only in tooltips, so on a
phone you could not tell what anything was, and at 7 days the guess labels
were an unreadable pile. The editor opened above every chart, away from what
you had just dragged on. On a phone you could not even leave the panel (no
menu button). After the fixes below both directions work: bands carry their
labels, labels never overprint, the editor opens under its chart, and
everything can be reached by keyboard and screen reader. It is now intuitive
for creating and reasonably clear for reading; reading amounts off a chart
(no values or axis) is the main gap left.

## Top 5 design changes

1. **Write labels on the charts, never on top of each other** (built,
   2bba4bd, 1c3d61f, fd67e96). The single biggest gain in readability.
2. **Open the editor under the chart you worked on, with the cursor in the
   label** (built, ce54ce0). Keeps the change in view while you name it.
3. **Make every band and change a real button** with a spoken name, plus a
   "+ New annotation" button (built, f0b57f2). Opens the product to keyboard
   and screen-reader users and makes hit targets bigger on touch (e150c2c).
4. **Show values on the charts**: a small y-axis or the value under the
   finger/cursor, and the amount on each band ("shower · 18 gal"). Proposal.
5. **Let people pick a band's colour, and keep one colour per label** across
   charts (today eight hashed colours collide: shower and dishwasher are both
   teal). Needs your call (adds a field to the editor).

## Bugs

| #   | Sev             | Finding                                                                                                                                                                                                                                                                                              | Status                 |
| --- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| B1  | blocker (phone) | **No way out of the panel on a phone.** At 390 px the panel had no menu button, so the sidebar could not be opened. Should show HA's menu button when narrow. (`r13a-mobile-light.png`)                                                                                                              | 06a0017                |
| B2  | major           | **Saving in the editor did not close the matching prompt** (known #1). Labelled the 13:02 dryer and 13:21 kettle in the editor; both stayed in "What was that?", To-do and on the phone. Saving now closes the prompts the annotation answers, and clears their phone notifications (checked live).  | e5c36e9                |
| B3  | major           | **Any overlapping annotation counted as covering a change** (known #2). The kettle-on-dryer case was already handled for appliance runs, but a toilet flush during a labelled dishwasher run was never asked about. An annotation now covers only the change it fits best.                           | e5c36e9                |
| B4  | major           | **A dryer under a kettle was never asked about.** Live: the kettle settled first and was prompted; the dryer settled later and was skipped because a prompt overlapped it. Prompts now cover only the change they fit best.                                                                          | 0568648                |
| B5  | major           | **One missed "off" shifted every later fridge run.** A fridge off hidden under the dishwasher's step made the fridge appear to run 2 h 20 min, for the rest of the day. Pairing now prefers the most recent "on" of the same size.                                                                   | 1e4e8a7                |
| B6  | major           | **The card ignored `hours_to_show`** and always showed 24 h.                                                                                                                                                                                                                                         | 52ca19c                |
| B7  | minor           | **event.annotation's Activity said only "Created"** (known #7). Now also: created "shower" on Water meter and Gas meter, 07:05–07:20 (also in its own Activity, checked live). The sensor's own "Annotation shower" line stays, so the unfiltered Activity shows both; see N4.                       | 08954c9, a684e9d       |
| B8  | minor           | **Calendar: Entities typed by name failed** ("Not an entity id: gas meter"); a repeating event was saved once without a word. Names now work; repeats are refused with a reason. Location is still ignored silently.                                                                                 | e592081                |
| B9  | minor           | **Voice create failed on names** ("Not an entity id: house power") though find_change accepts names.                                                                                                                                                                                                 | 22bd0dc                |
| B10 | minor           | **Data Points import said "not installed" on any error.**                                                                                                                                                                                                                                            | 6aa4ead                |
| B11 | minor           | **"Ask on these phones" listed every notify service** (notify, persistent_notification, send_message). Now phones only; others can be typed.                                                                                                                                                         | 8a88234                |
| B12 | minor           | **Snap to change picked a change reaching in from outside** a wide drag (the evening temperature rise instead of the window-open drop dragged over, `r04b-snap.png`).                                                                                                                                | 542d64b                |
| B13 | minor           | **Changes together depend on which charts are shown.** With gas hidden, the dishwasher's water part swallowed the shower during it (22.9 gal, guessed "washing machine", `r07c-dishwasher.png`). Grouping should use all watched meters, not the rows on screen.                                     | proposal               |
| B14 | minor           | **annotate_change "just now" during an ongoing change saves a partial span** (2.5 min of a 9 min shower) and teaches the library a wrong size ("shower 4.5–9.5 ft³"). It also hid the later prompt for that shower.                                                                                  | needs your call (N2)   |
| B15 | minor           | **Prompts found in quiet hours or within the throttle are never sent later.** They show in the panel and To-do only (now said in the options, 8a88234).                                                                                                                                              | needs your call (N3)   |
| B16 | minor           | **Unrelated changes that start in the same minute are grouped** "together" (live: a dryer started with a shower). Probably rare in real homes.                                                                                                                                                       | proposal               |
| B17 | polish          | Answering a prompt sends `clear_notification` twice.                                                                                                                                                                                                                                                 | not fixed (harmless)   |
| B18 | polish          | A Data Points note longer than 64 characters becomes a label cut mid-word ("…sixty-f"). Should cut at a word and keep the full text in the note.                                                                                                                                                     | proposal               |
| K3  | minor           | **Dryer and kettle guess labels overlapped** (known #3). Labels now sit on separate lines or are left out.                                                                                                                                                                                           | 2bba4bd                |
| K4  | minor           | **A fridge cycle under a noisy dryer can't be detected** (known #4). Confirmed: under the dryer's noisy draw the fridge's 120 W on and off edges are not found. Not reliably fixable with whole-house power alone; the timeline just shows the dryer.                                                | won't fix (documented) |
| K5  | minor           | **A gas-only morning change can rank "maybe shower (water heater)" first** (known #5). Confirmed in code: 10–15 ft³ over 15–25 min fits both "furnace cycle" and the water-heater starter equally. Fix: drop the water-heater starter when a watched water meter saw no use in the half hour before. | proposal               |
| K6  | polish          | `docs/screenshots/16-more-info-logbook.png` was unused (known #6).                                                                                                                                                                                                                                   | 252f1e7                |

## Usability

| #   | Sev    | Finding                                                                                                                                                                                                                                                          | Status               |
| --- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| U1  | major  | **The editor opened above all charts**; on a long page or a phone the chart you had dragged on scrolled away (`r04a-after-drag-bottom-row.png`). Now opens under it, scrolls into view, focuses the label; Escape closes it (`v01b-editor-under-row.png`).       | ce54ce0              |
| U2  | major  | **Tapping inside a dashed change made a new moment** unless you hit a 16 px strip at its top or its 6 px width; the new moment then hid the change. Now any tap inside opens the change, and narrow changes have a 16 px target.                                 | e150c2c              |
| U3  | major  | **No keyboard or screen-reader path** to annotate or edit: bands and changes were not focusable, charts were `role=img`. Now buttons with names ("Edit shower, Thu, Dec 10, 7:05–7:20 AM"), Enter/Space, a "+ New annotation" button (`v01c-band-keyboard.png`). | f0b57f2              |
| U4  | major  | **Charts added with + Add entity vanished on reload**, and charts reordered after every save. Now remembered per browser and kept in place.                                                                                                                      | 615b648              |
| U5  | minor  | **Typing a sensor's name in + Add entity did nothing.** Names and unique partial names work; anything else says so.                                                                                                                                              | f108fdb              |
| U6  | minor  | **Prompt text started lower-case** ("something drew …").                                                                                                                                                                                                         | bfe0b4d              |
| U7  | minor  | **Options:** throttle was a 0–1440 slider (now a box); the quick-labels description was wrong; nothing explained what happens in quiet hours. Quiet hours still show seconds (HA's time selector has no option to hide them).                                    | 8a88234              |
| U8  | minor  | **Guess chips are ordered "yours first" but show percentages that contradict the order** ("kettle 53%" before "maybe microwave 59%").                                                                                                                            | needs your call (N1) |
| U9  | minor  | Dragging across a change together on one meter doesn't tick the partner meter, though the README says it does.                                                                                                                                                   | proposal             |
| U10 | minor  | "usually 4.5 gal, 72 min" is said after a single example. Should say "last time" until there are two or three.                                                                                                                                                   | proposal             |
| U11 | minor  | Prompts use 24 h times; the panel uses the user's 12 h locale.                                                                                                                                                                                                   | proposal             |
| U12 | minor  | Prompts have no "Show on timeline" link.                                                                                                                                                                                                                         | proposal             |
| U13 | minor  | Voice create needs ISO times ("Not a date and time: 16:00"). The tool description asks for ISO, so a model usually complies.                                                                                                                                     | proposal             |
| U14 | polish | On a phone the tabs scroll sideways with no hint ("Settings" is cut off); the Library table is cramped (`v13d-Library-dark.png`).                                                                                                                                | proposal             |

## Design

| #   | Sev    | Finding                                                                                                                                                                                                                                                                                                     | Status               |
| --- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| D1  | major  | **Saved annotations had no visible label on the charts** (tooltip only; the lane showed a name only when the band was wide). Every band now carries its label (`v01a-today-labels.png`, README shots 07, 12, 32).                                                                                           | 2bba4bd              |
| D2  | major  | **At 7 days and on the card, change labels overprinted** into unreadable text. Labels now never overlap; those without room are left out (their band keeps its tooltip and spoken name). With 300 annotations at 7 days the panel loads in about 0.5 s and stays legible, though dense (`v03-bulk-7d.png`). | 2bba4bd              |
| D3  | minor  | **The time axis was stretched** (squashed text on a phone/card) and not lined up with the charts; its last time was cut off.                                                                                                                                                                                | 5add847              |
| D4  | minor  | On a phone the axis times ran together, and labels overlapped slightly.                                                                                                                                                                                                                                     | fd67e96              |
| D5  | minor  | A band running past the right edge had its label cut off.                                                                                                                                                                                                                                                   | 1c3d61f              |
| D6  | minor  | **Dark theme: date-picker icons were dark on dark.**                                                                                                                                                                                                                                                        | 2f39614              |
| D7  | minor  | **Card navigation wrapped awkwardly** at card widths.                                                                                                                                                                                                                                                       | 731e518              |
| D8  | polish | "+ Add entity" and "+ New annotation" broke over two lines.                                                                                                                                                                                                                                                 | 2677626              |
| D9  | minor  | No values or y-axis on charts; amounts can't be read off.                                                                                                                                                                                                                                                   | proposal (top 5, #4) |
| D10 | minor  | Eight hashed colours collide (shower and dishwasher both teal); no colour choice.                                                                                                                                                                                                                           | needs your call (N5) |
| D11 | minor  | A slow temperature change overnight is drawn as a huge "?" box covering most of the chart (`v01a-today-labels.png`). Could be drawn as an outline on the line itself.                                                                                                                                       | proposal             |
| D12 | polish | The integration shows "icon not available" in Devices & services (needs a brands entry or `icon.png`).                                                                                                                                                                                                      | proposal             |

## Checked and fine

Adding the integration and the options flow; periods, zoom and pan; tap for
a moment; tags, notes, editing and deleting; Library rename (also renames
annotations); the To-do list (rename to answer, check off to dismiss);
Calendar create and edit; History and automations on `event.annotation`;
annotate_change from a dashboard button; the card; Data Points import
(colour, several entities, notes without entities left out and counted);
voice create, find_change ("what was that?"), list, update "last", delete,
pending, answer; phone notifications with answer buttons and a reply field,
and the 30-minute throttle; restarting HA keeps every annotation, prompt and
setting; touch drag and tap at 390 px; light and dark themes.

## Needs your call

- **N1 Guess order vs percentages** (U8). Recommendation: keep "yours
  first" but drop the percentage from the chips and say "your kettle" vs
  "maybe microwave"; show the numbers only in the explanation line.
- **N2 annotate_change during an ongoing change** (B14). Recommendation:
  if the change hasn't settled, say "still going, I'll ask when it stops"
  and open a prompt instead of saving a partial span.
- **N3 Quiet hours and throttle** (B15). Recommendation: send one summary
  notification at the end of quiet hours ("3 things to label") rather than
  nothing.
- **N4 Two Activity lines per annotation** (B7): the sensor's line (as
  Data Points does) and event.annotation's line. Recommendation: keep both;
  drop the sensor line only if you find the main Activity noisy.
- **N5 Colour choice** (D10). Recommendation: a colour row in the editor,
  stored per label (all showers share it), defaulting to today's hash.
- Defaults stay as they are (300 W minimum, no auto-generated annotations):
  nothing seen argues for changing them.
