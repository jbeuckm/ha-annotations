"""Changing an option from the panel's Settings tab must not reload the entry:
a reload takes the sidebar panel away and back, which throws the open page
out to the default dashboard."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

from custom_components.annotations import _async_reload
from custom_components.annotations.const import (
    DOMAIN,
    KEY_PROMPTER,
    KEY_SETUP_OPTIONS,
)


def _hass(before: dict):
    prompter = SimpleNamespace(options=dict(before), enabled=False)
    prompter.async_scan = MagicMock(return_value="scan")
    hass = SimpleNamespace(
        data={DOMAIN: {KEY_PROMPTER: prompter, KEY_SETUP_OPTIONS: dict(before)}},
        config_entries=SimpleNamespace(async_reload=AsyncMock()),
        async_create_task=MagicMock(),
    )
    return hass, prompter


def test_settings_toggle_updates_in_place_without_reload():
    hass, prompter = _hass({"detect": False, "throttle_minutes": 30})
    entry = SimpleNamespace(
        entry_id="e1", options={"detect": True, "throttle_minutes": 30}
    )
    prompter.enabled = True
    asyncio.run(_async_reload(hass, entry))
    hass.config_entries.async_reload.assert_not_awaited()
    assert prompter.options == {"detect": True, "throttle_minutes": 30}
    assert hass.data[DOMAIN][KEY_SETUP_OPTIONS]["detect"] is True
    # Turned on: look for changes now rather than at the next scan.
    hass.async_create_task.assert_called_once()


def test_guesses_and_starters_update_in_place():
    hass, prompter = _hass({"guesses": True})
    entry = SimpleNamespace(
        entry_id="e1", options={"guesses": False, "suggest_starters": True}
    )
    asyncio.run(_async_reload(hass, entry))
    hass.config_entries.async_reload.assert_not_awaited()
    assert prompter.options["guesses"] is False
    hass.async_create_task.assert_not_called()


def test_other_options_still_reload():
    hass, _ = _hass({"detect": True, "sidebar": True})
    entry = SimpleNamespace(entry_id="e1", options={"detect": False, "sidebar": False})
    asyncio.run(_async_reload(hass, entry))
    hass.config_entries.async_reload.assert_awaited_once_with("e1")
