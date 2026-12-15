# Review of 0.5.1: three regional homeowners and a product critic

Four testers used Annotations 0.5.1 cold, on desktop and on a phone. None of them read the docs, the source or earlier reviews.

**Three homeowners**, each in a simulated demo house for their region:

- **North (Minneapolis):** gas furnace and water heater, roof heat cable, humidifier, a cold snap.
- **South (Houston):** no gas. AC/heat pump, pool pump, dehumidifier, time-of-day electricity price with a 3–8 pm peak.
- **West (Fresno):** rooftop solar with export, time-of-use rates (4–9 pm peak), EV charging, irrigation, tiered water price.

**A product critic** wrote "in the style of Steve Jobs". That is a persona for critique, not quotes from the real person.

All houses and all figures below are simulated.

## What each homeowner found

### North

- **Questions they could answer:**
  - The cold snap cost $29.23 in gas, which the editor's Compare put at 42% over the previous three days.
  - The heat cable costs $2.99 a night.
  - Last week's heating was 26% up on the week before.
- **Liked:**
  - Dragging gives the amount and cost at once, by mouse or touch.
  - The editor suggests "changed too" meters.
  - Totals explains in words.
  - Search finds labels by meter name.
  - Deep links work.
- **Confused or annoyed:**
  - "What was that?" filled with 18 furnace cycles, mostly lumped "changed together" with stray water or power. Labelling one also tagged the water meter, and there's no "label all like this".
  - A sub-meter label is priced on the whole-house meter.
  - Charts reorder after an edit, so the next drag lands on the wrong meter.
  - A General annotation such as "Cold snap" has no cost and no hint to attach a meter.
  - Settings are split between the panel and the integration options.
- **Missing for the north:**
  - heating degree-days and outdoor temperature (gas per degree-day);
  - marking price changes;
  - comparing with last winter;
  - furnace run-time cost and night-setback savings.
- **Keep it?** Yes for cost questions. They would turn "What was that?" off in winter.

### South

- **Questions they could answer:**
  - The hot afternoon cost $2.72, while the cost sensor said $3.80, because of the pricing bug below.
  - The pool pump costs $0.80 a day. The tool said moving it off-peak changed nothing; by hand it saved about $0.12 a day.
  - The AC is 28% of the week's kWh.
- **Liked:**
  - Tapping an outlined unlabelled change fills in its span. That found a weekly sprinkler at $7.16 a run, "the best surprise of the session".
  - Compare shows the pump shift at a glance.
  - Entry points from dashboards, more-info, calendar, to-do, Activity and deep links all work.
  - Shower guesses with confidence levels.
- **Confused or annoyed:**
  - The same pump run costs $0.80 on its own meter and $1.88 on house power, and Totals uses $1.88.
  - Library estimates use the price right now (peak at 6 pm).
  - A long range swallows taps.
  - Quick-note sentences become label chips everywhere.
  - "Note this" silently targets Indoor humidity.
- **Missing for the south:**
  - the peak-window share and peak cost per annotation;
  - peak kW (demand);
  - cooling-degree hours and outdoor temperature;
  - AC duty cycle, to spot short cycling;
  - humidity context;
  - "$ saved by shifting" in Compare.
- **Keep it?** Yes for logging and spotting. No for money questions until peak pricing is right.

### West

- **Questions they could answer:**
  - A 6 pm EV charge came to 53¢/kWh against 31¢ overnight, but only by the tester's own arithmetic. The app never says "peak".
  - Irrigation cost $2.64 a run. The app never says "tier".
- **Liked:**
  - The List is the best screen: one line per event with kWh, $, rate and tags.
  - Tap an unlabelled box, make it a range, add a meter, and drag the handles with live figures.
  - Compare with last week.
  - Dashboard entry points.
  - Calendar and Activity.
  - Deep links.
- **Confused or annoyed:**
  - Every cost is at grid price. A dryer run on solar shows $1.67 (about $0.32 at the 6¢ export credit), and lost solar from fog shows as an $8.69 "cost".
  - Snap shortened a 6:00–8:00 charge to 6:10–7:15.
  - One event has two prices, and Totals takes the larger.
  - 7 d and 30 d use daily bars, so a short leak can't be seen.
  - "Mark now" saves "Odd noise" without asking.
- **Missing for the west:**
  - solar self-consumption vs grid per annotation;
  - export credit;
  - rate period on each annotation, and "move to off-peak, save $X";
  - water tier names and warnings;
  - EV sessions as a first-class idea.
- **Keep it?** Yes for spotting events. They wouldn't trust Totals until it accounts for solar and export.

## The critic, in the style of Steve Jobs

- **One sentence:** "You draw on your meter charts to say what happened, and the house tells you what each thing cost." The product can't say it in one sentence: it has five or six tabs.
- **First 30 seconds:** about 15 controls before any data. That's six range pills, Compare, a ⋮ menu, four arrow and zoom buttons, an empty General lane and a three-sentence hint box. The one line that matters, "EV charge · 21.6 kWh · $6.70", is buried under them.
- **Makes you think:**
  - four modes per chart header (Bars/Total, scale, Focus, ✕);
  - an editor with about 14 decisions to write "Dinner party";
  - two prices for one thing in the Library.
- **Cut:**
  - merge List into Timeline;
  - Library becomes a sheet reached from a label;
  - Settings moves into HA's options;
  - in the editor, cut the stars, "Zoom to it", its own Compare, Tags and "One-off";
  - the Library's "Common appliances (not in use)";
  - "Export in Data Points' format";
  - all but one of the many Annotate buttons on the dashboard.
- **Naming:** "Annotations" is a developer's word, because people explain their house rather than annotate it. "What was that?" is the best phrase in the product. Drop "General", "Changes together", "One-off" and "Snap to change".
- **Defaults:** open on the last 24 hours of every energy meter with no hint box. Mark the three biggest unexplained changes and ask "What was that?", which is off by default in one house.
- **The insanely great thing:** the "What was that?" queue. Make it the whole product: a feed of unexplained changes, each with a thumbnail, one tap to label and "label all 12 like this". Today it's 17 near-identical furnace cycles, which is a chore.

## What they had in common

1. **Prices are wrong or ambiguous where it matters most.**
   - A span was priced at the rate at its start (a bug; see below).
   - One event gets different prices on different meters.
   - Solar-covered use and lost solar are priced at grid rate.
   - All three homeowners said they'd trust the money figures less because of this.
2. **"What was that?" is the heart of the product, but it floods.** Furnace cycles, pool pumps and EV charges repeat. Testers want grouping and "label all like this".
3. **Too much on screen at first,** and too many decisions in the editor (critic, North, West).
4. **Charts move under the pointer,** so taps land on the wrong chart (critic, North).
5. **The phone works but is cramped:** meter names are cut short and a dialog's buttons fall off-screen.
6. **Home Maintenance and voice notes don't work out of the box.** The maintenance link is an automation on one real house, not part of the integration. Assist has no "note that…" sentences.

## Regional gaps

|                 | North                                   | South                                      | West                                                                                  |
| --------------- | --------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------- |
| Weather context | heating degree-days, gas per degree-day | cooling-degree hours, humidity             |                                                                                       |
| Pricing         | price-change markers                    | peak share and peak cost; demand (peak kW) | time-of-use period per annotation; export credit; solar-covered at $0 or export value |
| Comparisons     | this winter vs last (utility history)   | "$ saved by shifting"                      |                                                                                       |
| Appliances      | furnace run time; setback savings       | AC duty cycle (short cycling)              | EV sessions; water tiers                                                              |

## Recommended changes, ranked

1. **Price every interval at the price in force then.** This is the time-of-use bug, being fixed in 0.5.2. Also give one event one price: use the meter the label is about, not the largest.
2. **Make "What was that?" the front door:**
   - group repeats ("17 furnace cycles: label all");
   - name the meters;
   - don't lump in stray tiny changes;
   - consider turning it on by default.
3. **Solar and time-of-use aware costs:**
   - grid vs solar share per annotation;
   - export credit;
   - peak share;
   - "shift and save $X".
4. **Calm the first screen:**
   - no hint box;
   - fewer controls: range pills in a menu, one per-chart menu;
   - chart order never changes on its own.
5. **Shrink the editor** to name, meters, when and Save. Move Tags, One-off, Compare and Zoom into "More".
6. **Weather context:** outdoor temperature and degree-days beside each heating or cooling annotation and in Compare.
7. **Built-in Home Maintenance link** (an option instead of a hand-made automation), and **Assist sentences** ("note that …").
8. **Cut:**
   - "Common appliances (not in use)";
   - "Export in Data Points' format" (move it to an advanced spot);
   - the duplicate Annotate buttons on the dashboard;
   - the per-chart Focus;
   - "Zoom to it".
9. **Naming:**
   - consider a plainer name than "Annotations" (for example "What was that?" for the queue);
   - replace "General", "Changes together", "One-off" and "Snap to change".
10. **Phone polish:**
    - full meter names (buttons into a menu);
    - dialogs that fit;
    - a 7 d view that still shows short events.

## Bugs fixed in 0.5.2

Each fix comes with a test and was checked in the demo houses.

- **Settings:** flipping a Settings switch no longer throws you out to the Overview page. Clicking a switch's words now flips it too.
- **Time-of-use prices:** a span is priced at each price in force during it, not the price at its start. This covers the editor, List, Totals and Compare. A hot afternoon went from $2.72 to $3.80, matching the cost sensor.
- **Its last change:** this now finds a change hours ago. Energy meters had said "none found" after an overnight EV charge.
- **Snap to change:** it follows a run past the edge of what it first read. The 6 pm EV charge now snaps to 6:10–7:40 PM, 11.4 kWh.
- **Totals:**
  - dates are written in the house's time zone, and a week no longer reads as 8 days;
  - "so far" compares the same time of day across a clock change;
  - the headline adds up unrounded costs, so it matches the table to the cent.
- **Quick note:**
  - "tonight" no longer means last night;
  - "for the evening" stays out of the label;
  - the field clears after saving.
- **Charts:**
  - a meter that used nothing gets an axis from 0;
  - small prices keep their digits in the readout ("0.0047 USD/gal", not "0");
  - a General-lane label is shortened instead of dropped;
  - labels no longer cross each other's leaders.
- **Annotate card and dialog:**
  - the card's header lays out by the card's own width;
  - the phone dialog keeps Save on screen.
- **"Changed together" prompts** name two meters of the same kind by name.
- **Formatting:**
  - thousands are grouped ("3,288 ft³");
  - Activity times follow the home's 12/24-hour clock;
  - Library lengths read "3 days" and "16 h".
- **Accessibility:** the Add entity checkboxes have names.

## Need a decision (not changed)

- **Which meter prices a label.** The documented rule prefers the cost meter, then the Energy source, then the largest. So a heat cable or EV charge is priced on the whole-house or grid meter, not its own sub-meter. Testers expected the sub-meter.
- **What "tonight" covers in a quick note.** Quick notes are never in the future, so "tonight" means this evening up to now, not 8 PM–4 AM.
- **Chart order across devices.** Within a browser it stays put. A new browser orders charts by the earliest annotation shown. A fixed order everywhere would need it stored on the server.
- **Mark now confirmation.** A button entity can't show a toast, so confirming would need a notification or a sound.
- **Voice.** The integration ships no Assist sentences, only tools for an LLM agent. "Note that…" with the built-in agent would need sentences added.
