"""Setup, initial scan, progress sensor, rescan button, unload (ROADMAP 1.2)."""

from __future__ import annotations

import asyncio

from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import ATTR_ENTITY_ID

from .conftest import put, setup

CLIPS = [
    "Garage_00_20261213100000_cour_person.mp4",
    "Terrasse_00_20261213110000_terrasse_cat.mp4",
    "Reolink Video Doorbell_00_20261213120000_sonnette_visitor_person.mp4",
]
STILLS = ["Garage_00_20261213100001_cour_person.jpg", "Garage_00_20261213100002_cour_person.jpg"]


async def test_setup_scans_and_reports(hass, entry, media):
    put(media, *CLIPS, *STILLS, "Thumbs.db")
    await setup(hass, entry)
    assert entry.state is ConfigEntryState.LOADED
    state = hass.states.get("sensor.vigie_index")
    assert state is not None
    assert state.state == "5"
    a = state.attributes
    assert a["phase"] == "ready" and a["progress"] == 100
    assert a["clips"] == 3 and a["stills"] == 2 and a["events_total"] == 3
    assert a["skipped"] == 1
    assert a["watch_mode"] == "inotify"
    assert a["last_full_scan"]
    stats = entry.runtime_data.stats
    assert stats["pending_probe"] == 0


async def test_rescan_button_picks_up_new_files(hass, entry, media):
    put(media, CLIPS[0])
    await setup(hass, entry)
    rt = entry.runtime_data
    await rt.indexer.async_stop()  # no watcher: only the rescan can see the new file
    put(media, CLIPS[1])
    await hass.services.async_call("button", "press", {ATTR_ENTITY_ID: "button.vigie_rescan"},
                                   blocking=True)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert rt.stats["files"] == {"clip": 2}


async def test_missing_media_folder_retries(hass, entry, media):
    media["sorted"].rmdir()
    assert not await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_RETRY


async def test_unload_and_reload_keeps_index(hass, entry, media):
    put(media, *CLIPS)
    await setup(hass, entry)
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.NOT_LOADED
    await setup(hass, entry)
    assert entry.runtime_data.stats["events"] == 3


async def test_unload_during_a_scan_stops_it_before_the_index_closes(hass, entry, media):
    """Saving the options while a scan ran left it reading a closed database (GitHub, 0.5.0)."""
    put(media, CLIPS[0])
    await setup(hass, entry)
    rt = entry.runtime_data
    real = rt.indexer._list_paced
    went_on = False

    async def slow():
        nonlocal went_on
        await asyncio.sleep(0.2)
        went_on = True
        return await real()

    rt.indexer._list_paced = slow
    rt.spawn(hass, rt.indexer.async_full_scan(), "scan")
    await asyncio.sleep(0.05)
    assert rt.tasks
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert not rt.tasks and rt.store.db is None
    await asyncio.sleep(0.3)
    assert not went_on
