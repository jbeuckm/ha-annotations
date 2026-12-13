"""Config flow: one step, nothing to choose. Annotations are made later.

The options hold the "what was that?" prompts, all opt-in.
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_ANNOUNCE_ENTITY,
    CONF_DETECT,
    CONF_GUESSES,
    CONF_MARK_ENTITIES,
    CONF_MARK_LABEL,
    CONF_MIN_POWER,
    CONF_MIN_STEPS,
    CONF_MORE_INFO,
    CONF_NOTIFY_TARGETS,
    CONF_QUICK_LABELS,
    CONF_QUIET_END,
    CONF_QUIET_START,
    CONF_SIDEBAR,
    CONF_SUGGEST_STARTERS,
    CONF_THROTTLE_MINUTES,
    DEFAULT_DETECT,
    DEFAULT_GUESSES,
    DEFAULT_MARK_LABEL,
    DEFAULT_MIN_POWER,
    DEFAULT_MIN_STEPS,
    DEFAULT_MORE_INFO,
    DEFAULT_QUICK_LABELS,
    DEFAULT_QUIET_END,
    DEFAULT_QUIET_START,
    DEFAULT_SIDEBAR,
    DEFAULT_SUGGEST_STARTERS,
    DEFAULT_THROTTLE_MINUTES,
    DOMAIN,
)


class AnnotationsConfigFlow(ConfigFlow, domain=DOMAIN):
    """One entry per Home Assistant."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title="Annotations", data={})
        return self.async_show_form(step_id="user")

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return AnnotationsOptionsFlow()


def phone_services(services, chosen: list[str]) -> list[str]:
    """The notify services that reach a phone (the companion app's
    mobile_app_*), plus any already chosen. Others, such as notify.notify or
    persistent_notification, can still be typed in."""
    return sorted({s for s in services if s.startswith("mobile_app_")} | set(chosen))


class AnnotationsOptionsFlow(OptionsFlow):
    """Prompts: on/off, where to ask, how often, and how big a change is."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        current = dict(self.config_entry.options)
        notify_services = phone_services(
            self.hass.services.async_services().get("notify", {}),
            current.get(CONF_NOTIFY_TARGETS) or [],
        )

        def suggested(key: str, default: Any = None) -> dict:
            return {"suggested_value": current.get(key, default)}

        schema = vol.Schema(
            {
                vol.Required(
                    CONF_SIDEBAR, default=current.get(CONF_SIDEBAR, DEFAULT_SIDEBAR)
                ): selector.BooleanSelector(),
                vol.Required(
                    CONF_MORE_INFO,
                    default=current.get(CONF_MORE_INFO, DEFAULT_MORE_INFO),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_MARK_ENTITIES, description=suggested(CONF_MARK_ENTITIES, [])
                ): selector.EntitySelector(
                    selector.EntitySelectorConfig(multiple=True)
                ),
                vol.Required(
                    CONF_MARK_LABEL,
                    default=current.get(CONF_MARK_LABEL, DEFAULT_MARK_LABEL),
                ): selector.TextSelector(),
                vol.Required(
                    CONF_GUESSES,
                    default=current.get(CONF_GUESSES, DEFAULT_GUESSES),
                ): selector.BooleanSelector(),
                vol.Required(
                    CONF_SUGGEST_STARTERS,
                    default=current.get(
                        CONF_SUGGEST_STARTERS, DEFAULT_SUGGEST_STARTERS
                    ),
                ): selector.BooleanSelector(),
                vol.Required(
                    CONF_DETECT, default=current.get(CONF_DETECT, DEFAULT_DETECT)
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_NOTIFY_TARGETS, description=suggested(CONF_NOTIFY_TARGETS, [])
                ): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=notify_services,
                        multiple=True,
                        custom_value=True,
                        mode=selector.SelectSelectorMode.DROPDOWN,
                    )
                ),
                vol.Required(
                    CONF_QUICK_LABELS,
                    default=current.get(CONF_QUICK_LABELS, DEFAULT_QUICK_LABELS),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_ANNOUNCE_ENTITY, description=suggested(CONF_ANNOUNCE_ENTITY)
                ): selector.EntitySelector(
                    selector.EntitySelectorConfig(domain="assist_satellite")
                ),
                vol.Required(
                    CONF_THROTTLE_MINUTES,
                    default=current.get(
                        CONF_THROTTLE_MINUTES, DEFAULT_THROTTLE_MINUTES
                    ),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=0,
                        max=1440,
                        step=5,
                        unit_of_measurement="min",
                        mode=selector.NumberSelectorMode.BOX,
                    )
                ),
                vol.Required(
                    CONF_QUIET_START,
                    default=current.get(CONF_QUIET_START, DEFAULT_QUIET_START),
                ): selector.TimeSelector(),
                vol.Required(
                    CONF_QUIET_END,
                    default=current.get(CONF_QUIET_END, DEFAULT_QUIET_END),
                ): selector.TimeSelector(),
                vol.Required(
                    CONF_MIN_STEPS,
                    default=current.get(CONF_MIN_STEPS, DEFAULT_MIN_STEPS),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=1, max=100, step=1, mode=selector.NumberSelectorMode.BOX
                    )
                ),
                vol.Required(
                    CONF_MIN_POWER,
                    default=current.get(CONF_MIN_POWER, DEFAULT_MIN_POWER),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=0,
                        max=20000,
                        step=10,
                        unit_of_measurement="W",
                        mode=selector.NumberSelectorMode.BOX,
                    )
                ),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
