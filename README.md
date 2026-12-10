# Household Activity

A Home Assistant integration that finds bursts of usage on your meters and
asks you what they were. Each answer is saved as a labelled time range, so you
build up a record of what the household does: showers, dishwasher runs,
laundry, and so on.

This is phase 1 of a larger plan. It detects events and makes labelling them
quick. Later phases will recognise activities from past labels and report what
each one uses and costs.

## What it does

- **Watches cumulative meters** such as gas, water or energy totals (any sensor
  with state class `total` or `total_increasing`). Every 15 minutes it looks
  at recorder history and finds usage bumps: runs of increases with no gap
  longer than 10 minutes.
- **Skips noise**: an event must use at least 3 of the meter's smallest
  increments (a gas meter that counts in 2 ft³ steps needs 6 ft³), so a lone
  furnace tick never reaches the inbox. Both this and a minimum duration are
  options; raising them also clears queued events that no longer qualify.
- **Groups bumps that overlap on different meters** into one event. Hot water
  shows up on both the gas and the water meter, for example.
- **Inbox panel** (sidebar: _Activity_): each unlabelled event shows its time
  span, the amount per meter, a small chart of each meter around it, and chips
  for labels you have used before. Tap a chip, or type a new label and press
  Enter. **Ignore** removes an event without labelling it.
- **Bulk actions**: after you label an event, the inbox offers to give the same
  label to unlabelled events with the same meters and a similar amount and
  length. **Ignore all like this** does the same for ignoring. Both ask first.
- **Lovelace card** `custom:household-activity-inbox-card`, the same inbox for
  a dashboard.
- **Phone notifications (optional)**: for each new event, a notification asks
  "What was that?" with your three most recent labels and Ignore as buttons.
- **Timeline** tab: one lane per activity for a day, drawn from your labelled
  ranges.
- **Labels are stored in [Data Points](https://github.com/buggedcom/HASS-Data-Points)**
  as range notes tagged with the activity name and linked to the meters. They
  appear on Data Points charts like any other annotation.

## Requirements

- Home Assistant 2024.8 or newer, with the recorder keeping history for the
  meters you choose.
- The Data Points integration with time-range support (`end_date` and `tags`
  on `hass_datapoints.record`). Until that support is released upstream, use a
  build that includes it.
- For notifications, the Home Assistant Companion app (a `notify.mobile_app_*`
  service).

## Install

### HACS

1. HACS → Integrations → ⋮ → **Custom repositories**.
2. Add `https://github.com/jbeuckm/ha-household-activity`, category
   **Integration**.
3. Install **Household Activity**, then restart Home Assistant.

### Manual

Copy `custom_components/household_activity` into your Home Assistant
`config/custom_components/` folder and restart.

## Set up

1. Settings → Devices & services → **Add integration** → _Household Activity_.
2. Choose the meters to watch.
3. Optional: open the integration's **Configure** to choose a phone for
   notifications, the scan interval, and the gap that splits one event from
   the next.

The first scan looks back 48 hours. Events older than two hours go to the
inbox without a notification.

## Services

| Service                           | What it does                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------- |
| `household_activity.label_event`  | Labels an event (`event_id`, `label`, optional `note`) and saves the range note. |
| `household_activity.ignore_event` | Removes an event from the inbox.                                                 |
| `household_activity.scan`         | Scans now instead of waiting for the next interval.                              |

## Websocket API

`household_activity/events` (`status`: `new`, `labelled`, `ignored` or null;
`limit`; optional `start_ms`, `end_ms`), `household_activity/labels`,
`household_activity/label`, `household_activity/ignore`,
`household_activity/similar` (`event_id`), `household_activity/label_many`
(`event_ids`, `label`), `household_activity/ignore_many` (`event_ids`),
`household_activity/scan` (admin) and `household_activity/config`.

The event `household_activity_events_changed` fires whenever the inbox changes.

## Voice and AI assistants

On Home Assistant 2026.11 and newer, the administrator LLM API gets a
read-only tool, `household_activity__list_unlabelled_events`, so an assistant
can answer "what's waiting to be labelled?" and label an event through the
`label_event` service.

## Data

Detected events are stored in `household_activity.db` in your Home Assistant
config folder. Labels live in Data Points, not in this file.

## Notes on the Data Points API

- `hass_datapoints.record` does not return the id of the note it creates, so
  an event cannot be linked to its note by id. The tag carries the link.
- There is no Python or service API to query notes, so the timeline reads them
  in the browser through the `hass_datapoints/events` websocket command.

## Development

```bash
pnpm install          # frontend tooling and git hooks
pnpm py:install       # Python venv with pytest and ruff
pnpm test             # vitest, then pytest
pnpm lint             # eslint, prettier, tsc
pnpm lint:py          # ruff
pnpm build            # writes custom_components/household_activity/frontend/household-activity.js
```

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/).
The built bundle is committed so HACS installs work without a build step.

## License

Apache License 2.0. The bump finder is derived from HASS-Data-Points; see
`NOTICE`.
