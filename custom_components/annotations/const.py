"""Constants for Annotations."""

from __future__ import annotations

DOMAIN = "annotations"
DB_FILENAME = "annotations.db"
KEY_STORE = "store"
KEY_PROMPTER = "prompter"
KEY_SETUP_OPTIONS = "setup_options"

# The panel lives at /annotations, so static files need their own prefix.
FRONTEND_URL = "/annotations_static/annotations.js"
# The optional more-info "Annotate" button (off by default).
MORE_INFO_URL = "/annotations_static/annotations-more-info.js"
PANEL_URL_PATH = "annotations"
PANEL_COMPONENT = "annotations-panel"
PANEL_TITLE = "Annotations"
PANEL_ICON = "mdi:tag-text-outline"

EVENT_CHANGED = f"{DOMAIN}_changed"
EVENT_LOGGED = f"{DOMAIN}_annotation"

MAX_LABEL = 64
MAX_NOTE = 2000
MAX_TAGS = 20
MAX_ENTITIES = 50

# "What was that?" prompts. Entities are watched once they have an annotation.
CONF_DETECT = "detect"
CONF_NOTIFY_TARGETS = "notify_targets"
CONF_QUICK_LABELS = "quick_labels"
CONF_ANNOUNCE_ENTITY = "announce_entity"
CONF_THROTTLE_MINUTES = "throttle_minutes"
CONF_QUIET_START = "quiet_start"
CONF_QUIET_END = "quiet_end"
CONF_MIN_STEPS = "min_steps"
CONF_MIN_POWER = "min_power"
CONF_SIDEBAR = "sidebar"
# Guesses from the starter library ("maybe furnace cycle?"), off until asked
# for: only your own labels are suggested by default.
CONF_SUGGEST_STARTERS = "suggest_starters"
# "Looks like: Shower?" on a change you tap, drag across or list, from your
# own labels: on unless turned off. It never saves or notifies.
CONF_GUESSES = "guesses"
# An "Annotate" button in every more-info dialog, by hooking into Home
# Assistant's dialog (no supported API): off unless turned on.
CONF_MORE_INFO = "more_info_button"
# The "Mark now" button: what it labels, and on which entities.
CONF_MARK_ENTITIES = "mark_entities"
CONF_MARK_LABEL = "mark_label"

# Prompts are opt-in; an install that saved its options keeps its choice.
# Whether "What was that?" prompts are on in a new install: the one place
# this default lives (the options flow, the prompter and the panel all read
# it). Whether the panel shows the tab while they are off is the panel's
# SHOW_QUEUE_TAB_WHEN_OFF (src/panel.ts).
DEFAULT_DETECT = False
DEFAULT_QUICK_LABELS = True
DEFAULT_THROTTLE_MINUTES = 30
DEFAULT_QUIET_START = "22:00:00"
DEFAULT_QUIET_END = "07:00:00"
DEFAULT_MIN_STEPS = 3
# On power sensors, appliances drawing less than this (W) never prompt, and
# are not marked one by one on the timeline. 500 W clears a whole house's
# fridge and small cyclers; a plug or circuit sensor can set its own.
DEFAULT_MIN_POWER = 500
DEFAULT_SIDEBAR = True
DEFAULT_SUGGEST_STARTERS = False
DEFAULT_GUESSES = True
DEFAULT_MORE_INFO = False
DEFAULT_MARK_LABEL = "Something happened"

SCAN_MINUTES = 10
SCAN_LOOKBACK_HOURS = 6
# Increases on a cumulative meter more than this far apart are separate
# changes. Longer than a gas meter's longest packet gap (about 4 min), and
# shorter than a furnace's pause between heating bursts (8–13 min).
GAP_MINUTES = 5
# A change that ended this recently may still be going; wait for it to settle.
SETTLE_MINUTES = 10
PENDING_TTL_HOURS = 24
# A level sensor's change must be this share of its range over a day.
LEVEL_MIN_SHARE = 0.25

# Homes in these countries read a 12-hour clock in text Annotations writes
# (notifications, to-do items, voice); the panel uses each user's setting.
HOUR12_COUNTRIES = {"US", "CA", "AU", "NZ", "PH", "IN", "PK", "EG", "SA", "MX"}

ACTION_PREFIX = "ANNOTATIONS"
NOTIFY_LABEL_COUNT = 3

# Data Points (hass_datapoints): kept in sync whenever it is loaded.
DATAPOINTS_DOMAIN = "hass_datapoints"
DATAPOINTS_RECORD = "record"
DATAPOINTS_EVENT_RECORDED = f"{DATAPOINTS_DOMAIN}_event_recorded"
DATAPOINTS_SOURCE = "datapoints:"
KEY_DATAPOINTS = "datapoints_sync"
DATAPOINTS_POLL_SECONDS = 60
