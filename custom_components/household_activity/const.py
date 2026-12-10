"""Constants for Household Activity."""

from __future__ import annotations

DOMAIN = "household_activity"
DATAPOINTS_DOMAIN = "hass_datapoints"

CONF_METERS = "meters"
CONF_NOTIFY_SERVICE = "notify_service"
CONF_SCAN_INTERVAL = "scan_interval_minutes"
CONF_GAP_MINUTES = "gap_minutes"
CONF_LOOKBACK_HOURS = "lookback_hours"

DEFAULT_SCAN_INTERVAL = 15
DEFAULT_GAP_MINUTES = 10
DEFAULT_LOOKBACK_HOURS = 48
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
