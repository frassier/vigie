"""button.vigie_rescan: full reconcile on demand (SPEC §4.8)."""

from __future__ import annotations

from homeassistant.components.button import ButtonEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import VigieConfigEntry, async_rescan
from .entity import VigieEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: VigieConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([RescanButton(entry)])


class RescanButton(VigieEntity, ButtonEntity):
    _attr_icon = "mdi:folder-refresh-outline"
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, entry: VigieConfigEntry) -> None:
        super().__init__(entry.entry_id, "rescan")
        self._entry = entry

    async def async_press(self) -> None:
        self._entry.async_create_background_task(
            self.hass, async_rescan(self.hass, self._entry), "vigie rescan"
        )
