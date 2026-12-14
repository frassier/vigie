"""Smart crops end to end in the integration (ROADMAP 4.6): background detection on a still,
stored crop, square cropped small thumbnails, full-frame large ones, a push to open cards."""

from __future__ import annotations

import io
import os
import shutil
import time

from PIL import Image

from custom_components.vigie.const import SIGNAL_CHANGES
from custom_components.vigie.db import Changes
from custom_components.vigie.smartcrop import MODEL_ID, SmartCrop

from .conftest import put, setup
from .test_detect import demo_image

STILL = "Garage_00_20261213100002_cour_person.jpg"  # a photo with people in it
PLAIN = "Garage_00_20261213110002_cour_car.jpg"  # generated scene: no person or car to find


async def _drain(cache) -> int:
    rounds = 0
    while await cache._backfill_round(time.time()):
        rounds += 1
        assert rounds < 20, "backfill does not converge"
    return rounds


def _fid(entry, name: str) -> int:
    return entry.runtime_data.store.db.conn.execute(
        "SELECT id FROM files WHERE name=?", (name,)).fetchone()[0]


async def test_smart_crop_end_to_end(hass, entry, media, hass_client):
    shutil.copyfile(demo_image(2), media["sorted"] / STILL)
    put(media, PLAIN)
    await setup(hass, entry)
    rt = entry.runtime_data
    pushed: list[Changes] = []
    from homeassistant.helpers.dispatcher import async_dispatcher_connect

    async_dispatcher_connect(hass, SIGNAL_CHANGES.format(entry.entry_id), pushed.append)
    rt.cache.smart = SmartCrop(rt.store, str(media["sorted"]), rt.indexer._on_changes, rt.record_error)

    await _drain(rt.cache)
    db = rt.store.db.conn
    rows = {r["file_id"]: dict(r) for r in db.execute("SELECT * FROM detections")}
    sid, pid = _fid(entry, STILL), _fid(entry, PLAIN)
    assert set(rows) == {sid, pid}
    assert rows[sid]["model"] == MODEL_ID and rows[sid]["error"] is None
    assert rows[sid]["crop"], rows[sid]  # people found: a crop
    assert rows[pid]["crop"] is None  # nothing found: the full frame stays
    ev = db.execute("SELECT event_id FROM files WHERE id=?", (sid,)).fetchone()[0]
    assert any(ev in ch.updated for ch in pushed)  # open cards refresh that row
    # idle afterwards: nothing left to detect
    assert await rt.cache._backfill_round(time.time()) is False

    # the small thumbnail is a square crop; the big one keeps the whole picture
    small = await rt.cache.async_still_thumb({"id": sid}, str(media["sorted"] / STILL), 320)
    big = await rt.cache.async_still_thumb({"id": sid}, str(media["sorted"] / STILL), 1280)
    assert small and small.endswith("-320c.jpg")
    with Image.open(small) as im:
        assert im.size == (320, 320)
    with Image.open(big) as im, Image.open(demo_image(2)) as orig:
        assert abs(im.width / im.height - orig.width / orig.height) < 0.01
    plain = await rt.cache.async_still_thumb({"id": pid}, str(media["sorted"] / PLAIN), 320)
    assert plain and plain.endswith("-320.jpg")

    # through the HTTP view the card uses
    client = await hass_client()
    r = await client.get(f"/api/vigie/still/{sid}?width=320")
    assert r.status == 200
    with Image.open(io.BytesIO(await r.read())) as im:
        assert im.size == (320, 320)

    # sensor attributes
    await rt.cache._refresh_counts(time.time(), 0)
    assert rt.cache.stats["crops_pending"] == 0 and rt.cache.stats["cropped"] == 1


async def test_smart_crop_never_touches_recordings(hass, entry, media):
    shutil.copyfile(demo_image(1), media["sorted"] / STILL)
    await setup(hass, entry)
    rt = entry.runtime_data
    before = {p: (os.stat(media["sorted"] / p).st_mtime_ns, os.stat(media["sorted"] / p).st_size)
              for p in os.listdir(media["sorted"])}
    rt.cache.smart = SmartCrop(rt.store, str(media["sorted"]), lambda ch: None)
    await _drain(rt.cache)
    after = {p: (os.stat(media["sorted"] / p).st_mtime_ns, os.stat(media["sorted"] / p).st_size)
             for p in os.listdir(media["sorted"])}
    assert after == before


async def test_broken_worker_stops_cleanly(hass, entry, media):
    shutil.copyfile(demo_image(1), media["sorted"] / STILL)
    await setup(hass, entry)
    rt = entry.runtime_data
    errors: list[tuple[str, str]] = []
    smart = SmartCrop(rt.store, str(media["sorted"]), lambda ch: None,
                      lambda where, msg: errors.append((where, msg)))
    smart.model_base = "/nonexistent/model"  # the worker can't load it
    rt.cache.smart = smart
    await _drain(rt.cache)  # converges: no endless retries
    assert smart._broken and errors and errors[0][0] == "smart_crop"
    assert rt.store.db.conn.execute("SELECT COUNT(*) FROM detections").fetchone()[0] == 0
