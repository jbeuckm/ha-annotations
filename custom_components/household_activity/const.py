"""Constants for Household Activity."""

from __future__ import annotations

DOMAIN = "household_activity"
DATAPOINTS_DOMAIN = "hass_datapoints"

CONF_METERS = "meters"
CONF_NOTIFY_SERVICE = "notify_service"
CONF_SCAN_INTERVAL = "scan_interval_minutes"
CONF_GAP_MINUTES = "gap_minutes"
CONF_LOOKBACK_HOURS = "lookback_hours"
CONF_MIN_STEPS = "min_steps"
CONF_MIN_DURATION = "min_duration_minutes"

DEFAULT_SCAN_INTERVAL = 15
DEFAULT_GAP_MINUTES = 10
DEFAULT_LOOKBACK_HOURS = 48
# An event must use at least this many of the meter's smallest increments on
# some meter. A gas meter that counts in 2 ft³ steps needs 6 ft³, so a lone
# furnace tick never reaches the inbox.
DEFAULT_MIN_STEPS = 3
DEFAULT_MIN_DURATION = 0
# Events count as similar when every shared meter's amount, and the duration,
# are within this fraction of each other.
SIMILAR_TOLERANCE = 0.35
SIMILAR_DURATION_SLACK_MINUTES = 3
# Bumps that ended less than this long ago may still be running; the next scan
# picks them up once they have settled.
SETTLE_MINUTES = 10
# Bumps on different meters this close together count as one event.
GROUP_SLACK_MINUTES = 2

STATUS_NEW = "new"
STATUS_LABELLED = "labelled"
STATUS_IGNORED = "ignored"
STATUSES = (STATUS_NEW, STATUS_LABELLED, STATUS_IGNORED)

DB_FILENAME = "household_activity.db"

KEY_RUNTIME = "runtime"

FRONTEND_URL = "/household_activity/household-activity.js"
PANEL_URL_PATH = "household-activity"
PANEL_COMPONENT = "household-activity-panel"
PANEL_TITLE = "Activity"
PANEL_ICON = "mdi:home-analytics"

# Actionable notification ids: HOUSEHOLD_ACTIVITY|<event id>|label|<label>
# and HOUSEHOLD_ACTIVITY|<event id>|ignore.
ACTION_PREFIX = "HOUSEHOLD_ACTIVITY"
NOTIFY_LABEL_COUNT = 3

SIGNAL_EVENTS_CHANGED = f"{DOMAIN}_events_changed"
