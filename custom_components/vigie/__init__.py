"""Vigie: Netatmo-style timeline for Reolink clips."""

from __future__ import annotations

import asyncio
import hashlib
import logging
import os
import time
from collections.abc import Coroutine
from dataclasses import dataclass, field
from datetime import datetime, timedelta, tzinfo
from typing import Any

from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.event import (
    async_call_later,
    async_track_time_change,
    async_track_time_interval,
)
from homeassistant.helpers.typing import ConfigType
from homeassistant.util import dt as dt_util

from .alarm import AlarmLog
from .cache import MediaCache
from .const import (
    CONF_CACHE_DIR,
    CONF_CAMERAS,
    CONF_LOCATIONS,
    CONF_MEDIA_DIR,
    CONF_TRASH_DIR,
    DEFAULT_OPTIONS,
    DOMAIN,
    EVENT_NEW_CLIP,
    OPT_AI_DAILY,
    OPT_AI_ENTITY,
    OPT_ALARMS,
    OPT_BACKGROUND_JOBS,
    OPT_CACHE_CAP_GB,
    OPT_DEFAULT_CLIP_S,
    OPT_LINK_TTL_MIN,
    OPT_RECONCILE_MIN,
    OPT_RETENTION_DAYS,
    OPT_SMART_CROP,
    OPT_WATCH_MODE,
    SIGNAL_ALARM,
    SIGNAL_CHANGES,
    SIGNAL_PROGRESS,
)
from .db import Changes
from .describe import Describer
from .indexer import Indexer, Progress
from .names import types_from_mask
from .store import Store
from .trash import Trash

_LOGGER = logging.getLogger(__name__)
PLATFORMS = [Platform.SENSOR, Platform.BUTTON]
CARD_URL_BASE = "/vigie_static"
CARD_FILE = "vigie-card.js"
PROGRESS_THROTTLE = 1.0


@dataclass(frozen=True)
class Settings:
    media_dir: str
    trash_dir: str
    cache_dir: str
    cameras: dict[str, str]
    locations: dict[str, str]
    retention_days: int
    link_ttl_min: int
    cache_cap_gb: int
    background_jobs: bool
    reconcile_min: int
    default_clip_s: int
    watch_mode: str
    smart_crop: bool
    alarm_entities: tuple[str, ...]
    ai_entity: str
    ai_daily_limit: int

    @classmethod
    def from_entry(cls, entry: ConfigEntry) -> Settings:
        o = {**DEFAULT_OPTIONS, **entry.options}
        d = entry.data
        return cls(
            media_dir=d[CONF_MEDIA_DIR],
            trash_dir=d[CONF_TRASH_DIR],
            cache_dir=d[CONF_CACHE_DIR],
            cameras=dict(d[CONF_CAMERAS]),
            locations=dict(d[CONF_LOCATIONS]),
            retention_days=int(o[OPT_RETENTION_DAYS]),
            link_ttl_min=int(o[OPT_LINK_TTL_MIN]),
            cache_cap_gb=int(o[OPT_CACHE_CAP_GB]),
            background_jobs=bool(o[OPT_BACKGROUND_JOBS]),
            reconcile_min=int(o[OPT_RECONCILE_MIN]),
            default_clip_s=int(o[OPT_DEFAULT_CLIP_S]),
            watch_mode=str(o[OPT_WATCH_MODE]),
            smart_crop=bool(o[OPT_SMART_CROP]),
            alarm_entities=tuple(o[OPT_ALARMS]),
            ai_entity=str(o[OPT_AI_ENTITY] or ""),
            ai_daily_limit=int(o[OPT_AI_DAILY]),
        )


@dataclass
class VigieRuntime:
    settings: Settings
    tz: tzinfo
    store: Store
    indexer: Indexer
    cache: MediaCache | None = None
    trash: Trash | None = None
    alarm: AlarmLog | None = None  # None: no alarm panel picked
    describer: Describer | None = None  # None: no AI entity picked
    watch_mode: str = "none"
    errors: list[dict] = field(default_factory=list)  # last 20, for diagnostics
    tasks: set[asyncio.Task] = field(default_factory=set)  # background work using the store

    @property
    def stats(self) -> dict:
        return self.indexer.progress.stats

    def spawn(self, hass: HomeAssistant, coro: Coroutine[Any, Any, None], name: str) -> None:
        """Background work that must be over before the store closes. Home Assistant itself only
        cancels an entry's tasks after the unload, when the database is already gone."""
        task = hass.async_create_background_task(coro, name)
        self.tasks.add(task)
        task.add_done_callback(self.tasks.discard)

    async def async_stop_tasks(self) -> None:
        tasks = list(self.tasks)
        for t in tasks:
            t.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)

    def record_error(self, where: str, message: str) -> None:
        self.errors.append({"at": time.time(), "where": where, "message": message})
        del self.errors[:-20]


type VigieConfigEntry = ConfigEntry[VigieRuntime]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)  # UI only, no YAML


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Domain-level setup: views, websocket commands and the card's JS are registered once."""
    from . import media, websocket

    websocket.async_register(hass)
    media.async_register_views(hass)
    await _async_register_card(hass)
    return True


def _card_hash(path: str) -> str | None:
    try:
        with open(path, "rb") as fh:
            return hashlib.sha1(fh.read()).hexdigest()[:10]
    except OSError:
        return None


async def _async_register_card(hass: HomeAssistant) -> None:
    """Serve the card bundle (code only, no data) and load it in every dashboard.

    The URL carries the bundle's hash, so a new version is never served from a stale cache.
    """
    folder = os.path.join(os.path.dirname(__file__), "frontend")
    version = await hass.async_add_executor_job(_card_hash, os.path.join(folder, CARD_FILE))
    if version is None:
        _LOGGER.warning("card bundle missing (%s): the dashboard card won't load", CARD_FILE)
        return
    await hass.http.async_register_static_paths(
        [StaticPathConfig(CARD_URL_BASE, folder, cache_headers=True)]
    )
    if "frontend" in hass.config.components:
        from homeassistant.components.frontend import add_extra_js_url

        add_extra_js_url(hass, f"{CARD_URL_BASE}/{CARD_FILE}?v={version}")


def _prepare_dirs(media_dir: str, db_dir: str) -> None:
    if not os.path.isdir(media_dir):
        raise FileNotFoundError(media_dir)
    os.makedirs(db_dir, exist_ok=True)


async def async_setup_entry(hass: HomeAssistant, entry: VigieConfigEntry) -> bool:
    settings = Settings.from_entry(entry)
    db_dir = hass.config.path(DOMAIN)
    try:
        await hass.async_add_executor_job(_prepare_dirs, settings.media_dir, db_dir)
    except FileNotFoundError as err:
        raise ConfigEntryNotReady(f"media folder not found: {settings.media_dir}") from err

    tz = dt_util.get_time_zone(hass.config.time_zone) or dt_util.UTC
    store = Store(os.path.join(db_dir, "index.db"), settings.default_clip_s)
    await store.async_open()

    changes_signal = SIGNAL_CHANGES.format(entry.entry_id)
    progress_signal = SIGNAL_PROGRESS.format(entry.entry_id)
    throttle: dict[str, object] = {"handle": None}

    @callback
    def on_changes(ch: Changes) -> None:
        async_dispatcher_send(hass, changes_signal, ch)

    @callback
    def _send_progress(_now=None) -> None:
        throttle["handle"] = None
        async_dispatcher_send(hass, progress_signal, indexer.progress)

    @callback
    def on_progress(p: Progress) -> None:
        if p.phase in ("ready", "error"):  # state changes go out immediately
            if throttle["handle"]:
                throttle["handle"]()  # cancel
            _send_progress()
        elif throttle["handle"] is None:
            throttle["handle"] = async_call_later(hass, PROGRESS_THROTTLE, _send_progress)

    @callback
    def on_new_clips(rows: list[dict]) -> None:
        for r in rows:
            hass.bus.async_fire(
                EVENT_NEW_CLIP,
                {
                    "key": r["key"],
                    # append to the dashboard's path: opens and plays this clip (card, SPEC §6.4)
                    "link": f"#vigie=e:{r['key']}",
                    "timestamp": r["ts"],
                    "time": datetime.fromtimestamp(r["ts"], tz).strftime("%H:%M"),
                    "camera": r["camera"],
                    "location": r["location"],
                    "location_name": settings.locations.get(r["location"], r["location"]),
                    "types": types_from_mask(r["types"]),
                },
            )

    indexer = Indexer(
        hass,
        store,
        settings.media_dir,
        tz,
        settings.cameras,
        on_changes,
        on_progress,
        on_new_clips,
    )
    runtime = VigieRuntime(settings=settings, tz=tz, store=store, indexer=indexer)
    entry.runtime_data = runtime

    ffmpeg_bin = "ffmpeg"
    if "ffmpeg" in hass.config.components:
        from homeassistant.components.ffmpeg import get_ffmpeg_manager

        ffmpeg_bin = get_ffmpeg_manager(hass).binary
    cache = MediaCache(
        hass,
        store,
        settings.media_dir,
        settings.cache_dir,
        settings.cache_cap_gb,
        ffmpeg_bin,
        on_error=runtime.record_error,
    )
    runtime.cache = cache
    await cache.async_start()

    trash = Trash(
        hass,
        store,
        indexer,
        cache,
        settings.media_dir,
        settings.trash_dir,
        settings.retention_days,
        on_changes,
    )
    runtime.trash = trash
    await trash.async_check()

    async def _daily_purge(_now) -> None:
        await trash.async_auto_purge()
        await store.call("detect_prune")
        await store.call("descriptions_prune")

    entry.async_on_unload(async_track_time_change(hass, _daily_purge, hour=3, minute=30, second=0))

    if settings.alarm_entities:

        @callback
        def on_alarm(row: dict) -> None:
            async_dispatcher_send(hass, SIGNAL_ALARM.format(entry.entry_id), alarm.present(row))

        alarm = AlarmLog(hass, store, list(settings.alarm_entities), tz, on_alarm)
        runtime.alarm = alarm
        entry.async_on_unload(alarm.async_start())

    if settings.ai_entity:
        await store.call("describe_since")  # from now on, not the recordings already there
        runtime.describer = Describer(
            hass,
            store,
            settings.ai_entity,
            settings.ai_daily_limit,
            settings.locations,
            tz,
            on_changes,
            runtime.record_error,
        )
    else:
        await store.call("describe_off")

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    runtime.watch_mode = await hass.async_add_executor_job(
        indexer.start_watcher, settings.watch_mode == "polling"
    )

    async def _initial() -> None:
        await indexer.async_full_scan(initial=True)
        await indexer.async_probe_pass()
        cache.wake()

    runtime.spawn(hass, _initial(), "vigie initial scan")

    if settings.background_jobs and cache.enabled:
        if settings.smart_crop:
            from .smartcrop import SmartCrop

            cache.smart = SmartCrop(
                store,
                settings.media_dir,
                on_changes,
                runtime.record_error,
                executor=hass.async_add_executor_job,
            )
        runtime.spawn(hass, cache.async_backfill(lambda: True, time.time), "vigie cache backfill")

        @callback
        def _wake_cache(ch: Changes) -> None:
            # "updated" too: a new still joining an existing event needs its smart crop
            if ch.added or ch.updated:
                cache.wake()

        entry.async_on_unload(async_dispatcher_connect(hass, changes_signal, _wake_cache))

    if settings.background_jobs and cache.enabled and (describer := runtime.describer):
        runtime.spawn(hass, describer.async_run(), "vigie AI descriptions")

        @callback
        def _wake_describer(ch: Changes) -> None:
            if ch.added:
                describer.wake()

        entry.async_on_unload(async_dispatcher_connect(hass, changes_signal, _wake_describer))

    async def _rescan() -> None:
        await indexer.async_full_scan()
        await indexer.async_probe_pass()

    @callback
    def _reconcile(_now) -> None:
        runtime.spawn(hass, _rescan(), "vigie reconcile")

    entry.async_on_unload(
        async_track_time_interval(
            hass, _reconcile, timedelta(minutes=settings.reconcile_min), cancel_on_shutdown=True
        )
    )

    @callback
    def _cancel_throttle() -> None:
        if throttle["handle"]:
            throttle["handle"]()

    entry.async_on_unload(_cancel_throttle)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: VigieConfigEntry) -> bool:
    ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if ok:
        rt = entry.runtime_data
        await rt.async_stop_tasks()
        await rt.indexer.async_stop()
        if rt.cache:
            await rt.cache.async_stop()
        await rt.store.async_close()
    return ok


async def async_rescan(hass: HomeAssistant, entry: VigieConfigEntry) -> None:
    rt = entry.runtime_data
    await rt.indexer.async_full_scan()
    await rt.indexer.async_probe_pass()
