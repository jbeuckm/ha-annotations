"""Tests for the websocket command schemas."""

from __future__ import annotations

import voluptuous as vol

from custom_components.annotations.websocket_api import _FIELDS


class DescribeAnnotationFields:
    def it_accepts_the_amount_the_panel_sends(self):
        schema = vol.Schema(_FIELDS)
        assert schema({"amount": 12}) == {"amount": 12.0}
        assert schema({"amount": 0.5}) == {"amount": 0.5}
        assert schema({"amount": None}) == {"amount": None}
