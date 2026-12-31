"""sensor.vigie_index: index progress and status (SPEC §4.3)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from . import VigieConfigEntry
from .const import SIGNAL_PROGRESS
from .entity import VigieEntity
from .indexer import Progress


async def async_setup_entry(
    hass: HomeAssistant, entry: VigieConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([IndexSensor(entry)])


def _iso(ts: float | None) -> str | None:
    return dt_util.utc_from_timestamp(ts).isoformat() if ts else None


class IndexSensor(VigieEntity, SensorEntity):
    _attr_icon = "mdi:database-search"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = "files"

    def __init__(self, entry: VigieConfigEntry) -> None:
        super().__init__(entry.entry_id, "index")
        self._entry = entry

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(
            async_dispatcher_connect(
                self.hass, SIGNAL_PROGRESS.format(self._entry.entry_id), self._on_progress
            )
        )

    @callback
    def _on_progress(self, _p: Progress) -> None:
        self.async_write_ha_state()

    @property
    def native_value(self) -> int:
        return self._entry.runtime_data.indexer.progress.files_indexed

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        rt = self._entry.runtime_data
        p = rt.indexer.progress
        files = rt.stats.get("files", {})
        return {
            "phase": p.phase,
            "progress": p.progress,
            "files_total": p.files_seen,
            "clips": files.get("clip"),
            "stills": files.get("still"),
            "events_total": rt.stats.get("events"),
            "skipped": p.skipped,
            "trash_count": rt.stats.get("trash_count"),
            "delete_available": bool(rt.trash and rt.trash.enabled),
            "watch_mode": rt.watch_mode,
            "cache_bytes": rt.cache.stats["cache_bytes"] if rt.cache else None,
            "posters_pending": rt.cache.stats["posters_pending"] if rt.cache else None,
            "remux_pending": rt.cache.stats["remux_pending"] if rt.cache else None,
            # smart crops (None when the option is off)
            "smart_crop": bool(rt.cache and rt.cache.smart),
            "crops_pending": rt.cache.stats.get("crops_pending")
            if rt.cache and rt.cache.smart
            else None,
            "crops_done": rt.cache.stats.get("cropped") if rt.cache and rt.cache.smart else None,
            "detect_ms_avg": rt.cache.stats.get("detect_ms_avg")
            if rt.cache and rt.cache.smart
            else None,
            # AI descriptions (None when no AI entity is picked)
            "ai_described_today": rt.describer.today if rt.describer else None,
            "ai_last_error": rt.describer.last_error if rt.describer else None,
            "last_full_scan": _iso(p.last_full_scan),
            "last_reconcile": _iso(p.last_reconcile),
            "last_error": p.last_error,
        }
