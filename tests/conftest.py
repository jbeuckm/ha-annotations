"""Stub Home Assistant so the integration's modules import without it.

The pure modules (bumps, events, store) need nothing from HA. The runtime and
LLM tools import HA at module level, so those imports are stubbed here and the
tests drive them with mocks.
"""

from __future__ import annotations

import sys
from types import ModuleType, SimpleNamespace
from unittest.mock import MagicMock


def _stub(name: str, obj: object | None = None) -> None:
    if name not in sys.modules:
        sys.modules[name] = obj if obj is not None else MagicMock()


class HomeAssistantError(Exception):
    pass


class ServiceValidationError(HomeAssistantError):
    pass


class Unauthorized(HomeAssistantError):
    pass


exceptions = ModuleType("homeassistant.exceptions")
exceptions.HomeAssistantError = HomeAssistantError
exceptions.ServiceValidationError = ServiceValidationError
exceptions.Unauthorized = Unauthorized

core = ModuleType("homeassistant.core")
core.HomeAssistant = object
core.Event = SimpleNamespace
core.ServiceCall = object
core.CoreState = SimpleNamespace(running="running")
core.SupportsResponse = SimpleNamespace(OPTIONAL="optional", ONLY="only")
core.callback = lambda func: func

_stub("homeassistant", ModuleType("homeassistant"))
_stub("homeassistant.core", core)
_stub("homeassistant.exceptions", exceptions)
for name in (
    "homeassistant.components",
    "homeassistant.components.frontend",
    "homeassistant.components.http",
    "homeassistant.components.panel_custom",
    "homeassistant.components.websocket_api",
    "homeassistant.config_entries",
    "homeassistant.const",
    "homeassistant.helpers",
    "homeassistant.helpers.config_validation",
    "homeassistant.helpers.event",
    "homeassistant.helpers.llm",
    "homeassistant.helpers.selector",
    "homeassistant.util",
    "homeassistant.util.dt",
):
    _stub(name)
