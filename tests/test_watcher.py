"""Watcher, stable-file detection, self-move suppression, reconcile, polling (ROADMAP 1.3)."""

from __future__ import annotations

import asyncio
import os
import shutil
import time
from datetime import timedelta

import pytest
from homeassistant.util import dt as dt_util
from pytest_homeassistant.common import async_fire_time_changed

from custom_components.vigie.const import OPT_WATCH_MODE

from .conftest import put, sample_clip, setup

NAME = "Garage_00_20261213100000_cour_person.mp4"


async def wait_for(cond, timeout: float = 5.0) -> float:
    """Poll a (sync) condition in real time; returns seconds waited."""
    t = time.monotonic()
    while not cond():
        if time.monotonic() - t > timeout:
            raise TimeoutError
        await asyncio.sleep(0.05)
    return time.monotonic() - t


async def known(entry) -> dict:
    return await entry.runtime_data.store.call("known_files")


async def indexed(hass, entry, name: str, timeout: float = 5.0) -> float:
    t = time.monotonic()
    while name not in await known(entry):
        if time.monotonic() - t > timeout:
            raise TimeoutError(name)
        await asyncio.sleep(0.05)
    return time.monotonic() - t


async def test_rename_in_is_indexed_fast(hass, entry, media, tmp_path):
    await setup(hass, entry)
    staging = tmp_path / "staging"
    staging.mkdir()
    shutil.copyfile(sample_clip(), staging / NAME)
    os.rename(staging / NAME, media["sorted"] / NAME)
    waited = await indexed(hass, entry, NAME)
    assert waited < 1.0


async def test_growing_file_is_not_indexed_before_close(hass, entry, media):
    await setup(hass, entry)
    data = sample_clip().read_bytes()
    f = open(media["sorted"] / NAME, "wb")  # noqa: SIM115, ASYNC230
    try:
        f.write(data[:1000])
        f.flush()
        await asyncio.sleep(0.6)  # well past the 150 ms "created" grace
        assert NAME not in await known(entry)
        f.write(data[1000:])
    finally:
        f.close()
    await indexed(hass, entry, NAME)
    # the probe saw the complete file (it runs just after the name appears: wait for it)
    q = "SELECT duration, probed FROM files WHERE name=?"
    t = time.monotonic()
    while (row := entry.runtime_data.store.db.conn.execute(q, (NAME,)).fetchone())[1] != 1:
        assert time.monotonic() - t < 10, "probe never ran"
        await asyncio.sleep(0.05)
    assert row[0] and row[0] > 1


async def test_unload_while_indexing_a_new_file_is_clean(hass, entry, media):
    """A job started by a file event must not touch the index after unload closes it."""
    await setup(hass, entry)
    ix = entry.runtime_data.indexer
    put(media, NAME)
    ix._mark_ready(NAME)
    ix._flush_handle.cancel()
    ix._flush()  # starts the indexing job now
    assert ix._jobs
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert not ix._jobs
    ix._flush()  # a late flush after stop starts nothing
    assert not ix._jobs
    await hass.async_block_till_done()


async def test_external_delete_removes_event(hass, entry, media):
    put(media, NAME)
    await setup(hass, entry)
    assert entry.runtime_data.stats["events"] == 1
    os.remove(media["sorted"] / NAME)
    await wait_for(lambda: True)  # let the event arrive
    t = time.monotonic()
    while NAME in await known(entry):
        assert time.monotonic() - t < 5
        await asyncio.sleep(0.05)
    ev = entry.runtime_data.store.db.conn.execute(
        "SELECT COUNT(*) FROM events WHERE state='active'"
    ).fetchone()[0]
    assert ev == 0


async def test_self_move_is_ignored(hass, entry, media):
    """Vigie's own trash moves must not be seen as external deletions."""
    put(media, NAME)
    await setup(hass, entry)
    idx = entry.runtime_data.indexer
    idx.ignore_gone({NAME})
    assert media["trash"].is_dir()  # created by the trash startup check
    os.rename(media["sorted"] / NAME, media["trash"] / NAME)
    await asyncio.sleep(0.5)
    assert NAME in await known(entry)  # still active: the trash code marks it itself
    idx.unignore_gone({NAME})


async def test_periodic_reconcile_finds_missed_file(hass, entry, media):
    await setup(hass, entry)
    await entry.runtime_data.indexer.async_stop()  # simulate missed inotify events
    put(media, NAME)
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(minutes=11))
    await hass.async_block_till_done(wait_background_tasks=True)
    assert NAME in await known(entry)


@pytest.mark.parametrize("entry_options", [{OPT_WATCH_MODE: "polling"}])
async def test_polling_mode(hass, entry, media, tmp_path, entry_options):
    hass.config_entries.async_update_entry(entry, options={**entry.options, **entry_options})
    await setup(hass, entry)
    assert entry.runtime_data.watch_mode == "polling"
    staging = tmp_path / "staging"
    staging.mkdir()
    shutil.copyfile(sample_clip(), staging / NAME)
    os.rename(staging / NAME, media["sorted"] / NAME)
    await indexed(hass, entry, NAME, timeout=10)
    os.remove(media["sorted"] / NAME)
    t = time.monotonic()
    while NAME in await known(entry):
        assert time.monotonic() - t < 10
        await asyncio.sleep(0.1)
