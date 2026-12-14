"""Vigie: Netatmo-style timeline for Reolink clips."""

from __future__ import annotations

from homeassistant.core import HomeAssistant
from homeassistant.helpers.typing import ConfigType

DOMAIN = "vigie"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up the integration. SPIKE 1 wiring only (ROADMAP 0.3)."""
    if DOMAIN in config:
        from .spike import async_setup_spike  # noqa: PLC0415

        async_setup_spike(hass)
    return True
