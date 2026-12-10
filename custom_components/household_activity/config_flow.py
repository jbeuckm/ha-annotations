"""Config flow: pick the meters to watch, then options for notifications."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import selector

from .bumps import detect_mode
from .const import (
    CONF_GAP_MINUTES,
    CONF_METERS,
    CONF_MIN_DURATION,
    CONF_MIN_STEPS,
    CONF_NOTIFY_SERVICE,
    CONF_SCAN_INTERVAL,
    DEFAULT_GAP_MINUTES,
    DEFAULT_MIN_DURATION,
    DEFAULT_MIN_STEPS,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
)


def _non_meters(hass: HomeAssistant, entity_ids: list[str]) -> list[str]:
    """Entities that are not cumulative meters (state class total/increasing)."""
    bad = []
    for entity_id in entity_ids:
        state = hass.states.get(entity_id)
        if state is None or detect_mode(dict(state.attributes)) != "counter":
            bad.append(entity_id)
    return bad


def _meters_schema(default: list[str]) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(CONF_METERS, default=default): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="sensor", multiple=True)
            )
        }
    )


class HouseholdActivityConfigFlow(ConfigFlow, domain=DOMAIN):
    """One entry per Home Assistant: the household."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        errors: dict[str, str] = {}
        if user_input is not None:
            meters = user_input.get(CONF_METERS) or []
            if not meters:
                errors[CONF_METERS] = "no_meters"
            elif _non_meters(self.hass, meters):
                errors[CONF_METERS] = "not_a_meter"
            else:
                return self.async_create_entry(
                    title="Household Activity", data={CONF_METERS: meters}
                )
        return self.async_show_form(
            step_id="user", data_schema=_meters_schema([]), errors=errors
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return HouseholdActivityOptionsFlow()


class HouseholdActivityOptionsFlow(OptionsFlow):
    """Meters, the phone to ask, and scan timing."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        current = {**self.config_entry.data, **self.config_entry.options}
        errors: dict[str, str] = {}
        if user_input is not None:
            meters = user_input.get(CONF_METERS) or []
            if not meters:
                errors[CONF_METERS] = "no_meters"
            elif _non_meters(self.hass, meters):
                errors[CONF_METERS] = "not_a_meter"
            else:
                return self.async_create_entry(data=user_input)
        notify_services = sorted(self.hass.services.async_services().get("notify", {}))
        schema = _meters_schema(current.get(CONF_METERS, [])).extend(
            {
                vol.Optional(
                    CONF_NOTIFY_SERVICE,
                    description={
                        "suggested_value": current.get(CONF_NOTIFY_SERVICE, "")
                    },
                ): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=notify_services,
                        custom_value=True,
                        mode=selector.SelectSelectorMode.DROPDOWN,
                    )
                ),
                vol.Required(
                    CONF_SCAN_INTERVAL,
                    default=current.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=5, max=120, step=5, unit_of_measurement="min"
                    )
                ),
                vol.Required(
                    CONF_GAP_MINUTES,
                    default=current.get(CONF_GAP_MINUTES, DEFAULT_GAP_MINUTES),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=1, max=120, step=1, unit_of_measurement="min"
                    )
                ),
                vol.Required(
                    CONF_MIN_STEPS,
                    default=current.get(CONF_MIN_STEPS, DEFAULT_MIN_STEPS),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=1, max=100, step=1, mode=selector.NumberSelectorMode.BOX
                    )
                ),
                vol.Required(
                    CONF_MIN_DURATION,
                    default=current.get(CONF_MIN_DURATION, DEFAULT_MIN_DURATION),
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=0, max=240, step=1, unit_of_measurement="min"
                    )
                ),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema, errors=errors)
