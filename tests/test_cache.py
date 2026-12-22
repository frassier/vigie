"""Cache: thumbs, posters, remux, priority, LRU cap (ROADMAP 1.6, SPEC §4.6)."""

from __future__ import annotations

import asyncio
import io
import os
import shutil
import time
from pathlib import Path

import pytest
from PIL import Image

from custom_components.vigie.mp4probe import probe_mp4

from .conftest import POOL, put, setup

needs_pool = pytest.mark.skipif(not POOL.is_dir(), reason="needs the generated pool (devbox)")

STILL = "Garage_00_20261213100001_cour_person.jpg"
CLIP_FS = "Garage_00_20261213090000_cour_car.mp4"  # fixture clip: h264, moov first
DOOR = "Reolink Video Doorbell_00_20261213120000_sonnette_visitor_person.mp4"
MOOV_LAST = "Garage_00_20261213080000_cour_person.mp4"


def pool(pattern: str) -> Path:
    return sorted(POOL.glob(pattern))[0]


def put_from(media, name: str, src: Path) -> None:
    shutil.copyfile(src, media["sorted"] / name)


async def fid(entry, name: str) -> int:
    return entry.runtime_data.store.db.conn.execute(
        "SELECT id FROM files WHERE name=?", (name,)).fetchone()[0]


async def test_still_thumbs(hass, entry, media, hass_client):
    put(media, STILL)
    await setup(hass, entry)
    c = await hass_client()
    sid = await fid(entry, STILL)
    r = await c.get(f"/api/vigie/still/{sid}?width=300")  # snaps to 320
    body = await r.read()
    assert r.status == 200 and r.headers["Content-Type"] == "image/jpeg"
    assert Image.open(io.BytesIO(body)).width == 320
    assert len(body) <= 25 * 1024  # P7
    thumb = media["cache"] / "thumbs" / f"{sid}-320.jpg"
    mtime = thumb.stat().st_mtime_ns
    r = await c.get(f"/api/vigie/still/{sid}?width=320")
    assert await r.read() == body and thumb.stat().st_mtime_ns == mtime  # served from cache
    r = await c.get(f"/api/vigie/still/{sid}?width=huge")  # invalid -> original
    assert Image.open(io.BytesIO(await r.read())).width == 1280


@needs_pool
async def test_poster_hevc_square_and_sizes(hass, entry, media, hass_client):
    put_from(media, DOOR, pool("sonnette-day-*-hevc-hev1.mp4"))
    await setup(hass, entry)
    key = entry.runtime_data.store.db.conn.execute("SELECT key FROM events").fetchone()[0]
    c = await hass_client()
    t = time.monotonic()
    r = await c.get(f"/api/vigie/poster/{key}?width=320")
    first = time.monotonic() - t
    img = Image.open(io.BytesIO(await r.read()))
    assert r.status == 200 and img.size == (320, 320)  # square doorbell
    assert first < 1.5
    r = await c.get(f"/api/vigie/poster/{key}?width=1280")  # base size (source is 512 wide)
    assert Image.open(io.BytesIO(await r.read())).width == 512


@needs_pool
async def test_hev1_is_remuxed_on_first_play(hass, entry, media, hass_client, tmp_path):
    put_from(media, DOOR, pool("sonnette-day-*-hevc-hev1.mp4"))  # hev1 + moov at the end
    await setup(hass, entry)
    c = await hass_client()
    cid = await fid(entry, DOOR)
    r = await c.get(f"/api/vigie/clip/{cid}")
    out = tmp_path / "got.mp4"
    out.write_bytes(await r.read())
    info = probe_mp4(str(out))
    assert info.codec_tag == "hvc1" and info.moov_first
    assert (media["cache"] / "remux" / f"{cid}.mp4").is_file()
    # the original is untouched
    orig = probe_mp4(str(media["sorted"] / DOOR))
    assert orig.codec_tag == "hev1"
    # download always serves the original
    r = await c.get(f"/api/vigie/clip/{cid}?download=1")
    out.write_bytes(await r.read())
    assert probe_mp4(str(out)).codec_tag == "hev1"


@needs_pool
async def test_moov_last_served_now_remuxed_in_background(hass, entry, media, hass_client):
    put_from(media, MOOV_LAST, next(p for p in POOL.glob("cour-day-*-h264.mp4")))
    await setup(hass, entry)
    rt = entry.runtime_data
    c = await hass_client()
    cid = await fid(entry, MOOV_LAST)
    r = await c.get(f"/api/vigie/clip/{cid}")
    assert r.status == 200
    assert not (media["cache"] / "remux" / f"{cid}.mp4").exists()  # no waiting
    assert await rt.cache._backfill_round(time.time()) is True  # posters first...
    await rt.cache._backfill_round(time.time())  # ...then remux
    remuxed = media["cache"] / "remux" / f"{cid}.mp4"
    assert remuxed.is_file() and probe_mp4(str(remuxed)).moov_first
    r = await c.get(f"/api/vigie/clip/{cid}")  # now served from the streamable copy
    assert len(await r.read()) == remuxed.stat().st_size


async def test_backfill_waits_for_requests(hass, entry, media):
    put(media, CLIP_FS)
    await setup(hass, entry)
    cache = entry.runtime_data.cache
    cache._requests = 1
    cache._idle.clear()  # a request is in flight
    task = hass.async_create_task(cache._backfill_round(time.time()))
    await asyncio.sleep(0.5)
    assert not task.done()
    assert not list((media["cache"] / "posters").iterdir())
    cache._requests = 0
    cache._idle.set()
    assert await task is True
    assert list((media["cache"] / "posters").iterdir())


async def test_backfill_finishes_and_goes_idle(hass, entry, media):
    """Cursor-based: bounded rounds, then idle; a broken clip can't keep it spinning."""
    names = [f"Garage_00_20261213{h:02d}{m:02d}00_cour_person.mp4" for h in range(10, 13) for m in range(0, 60, 4)]
    put(media, *names)
    (media["sorted"] / "Garage_00_20261213090000_cour_car.mp4").write_bytes(b"\x00" * 2048)  # broken
    await setup(hass, entry)
    cache = entry.runtime_data.cache
    rounds = 0
    while await cache._backfill_round(time.time()):
        rounds += 1
        assert rounds < 10, "backfill does not converge"
    posters = list((media["cache"] / "posters").glob("*-960.jpg"))
    assert len(posters) == len(names)  # every good clip has its poster
    assert rounds <= 3  # 45 clips in pages of 20
    # idle now: further rounds find nothing to do, despite the broken clip
    assert await cache._backfill_round(time.time()) is False
    assert await cache._backfill_round(time.time()) is False
    assert cache.stats["posters_pending"] == 1  # only the broken clip; not a stale count


async def test_eviction_respects_cap_and_folder(hass, entry, media, hass_client, tmp_path):
    put(media, STILL)
    await setup(hass, entry)
    rt = entry.runtime_data
    c = await hass_client()
    sid = await fid(entry, STILL)
    for w in (160, 320, 640):
        await (await c.get(f"/api/vigie/still/{sid}?width={w}")).read()
    outside = tmp_path / "precious.jpg"
    outside.write_bytes(b"x" * 10)
    await rt.store.call("cache_put", sid, "evil", str(outside), 10**9)  # corrupted row
    rt.cache.cap = 1  # everything is over the cap
    await rt.cache.async_evict()
    assert outside.exists()  # never deleted outside the cache folder
    assert not list((media["cache"] / "thumbs").iterdir())
    assert await rt.store.call("cache_total") == 0


async def test_unwritable_cache_falls_back(hass, entry, media, hass_client):
    put(media, STILL, CLIP_FS)
    media["cache"].parent.mkdir(parents=True)
    media["cache"].write_text("not a folder")  # can't create the cache dir
    await setup(hass, entry)
    rt = entry.runtime_data
    assert rt.cache.enabled is False
    assert any(e["where"] == "cache" for e in rt.errors)
    c = await hass_client()
    r = await c.get(f"/api/vigie/still/{await fid(entry, STILL)}?width=320")
    assert Image.open(io.BytesIO(await r.read())).width == 1280  # original
    key = rt.store.db.conn.execute("SELECT key FROM events WHERE clip_id IS NOT NULL").fetchone()[0]
    assert (await c.get(f"/api/vigie/poster/{key}")).status == 404


async def test_broken_clip_poster_fails_once(hass, entry, media, hass_client):
    (media["sorted"] / CLIP_FS).write_bytes(b"\x00" * 4096)
    await setup(hass, entry)
    rt = entry.runtime_data
    key = rt.store.db.conn.execute("SELECT key FROM events").fetchone()[0]
    c = await hass_client()
    assert (await c.get(f"/api/vigie/poster/{key}")).status == 404
    calls = 0
    orig = rt.cache._ffmpeg

    async def counting(*a, **k):
        nonlocal calls
        calls += 1
        return await orig(*a, **k)

    rt.cache._ffmpeg = counting
    assert (await c.get(f"/api/vigie/poster/{key}")).status == 404
    assert calls == 0  # not retried
    assert any("poster" in e["message"] or e["where"] == "cache" for e in rt.errors)
    assert os.listdir(media["sorted"]) == [CLIP_FS]  # nothing written next to recordings


async def _clip(hass, entry, media):
    put(media, CLIP_FS)
    await setup(hass, entry)
    cache = entry.runtime_data.cache
    f = await entry.runtime_data.store.call("file_by_id", await fid(entry, CLIP_FS))
    return cache, f, str(media["sorted"] / CLIP_FS)


async def test_a_request_joins_the_background_job_for_the_same_poster(hass, entry, media):
    """Both used to render into the same *.tmp: the loser failed (brand-new clips)."""
    cache, f, path = await _clip(hass, entry, media)
    runs = 0
    real = cache._ffmpeg

    async def slow(*a, **kw):
        nonlocal runs
        runs += 1
        await asyncio.sleep(0.3)
        await real(*a, **kw)

    cache._ffmpeg = slow
    bg = hass.async_create_task(cache._bg(f, "p960", lambda: cache._render_poster(f, path)))
    await asyncio.sleep(0.1)
    got = await cache._poster_base(f, path)
    await bg
    assert runs == 1
    assert got and Path(got).is_file()
    assert not cache._failed and not cache._inflight


async def test_a_cancelled_job_frees_those_waiting_and_leaves_no_file(hass, entry, media):
    cache, f, _ = await _clip(hass, entry, media)
    out = os.path.join(cache.dirs["posters"], "x.jpg")
    # an ffmpeg that never ends by itself: real-time test source
    args = ["-re", "-f", "lavfi", "-i", "testsrc=duration=60", "-update", "1"]

    async def make():
        await cache._ffmpeg(args, out, fmt="image2")
        return out

    first = asyncio.ensure_future(cache._once((f["id"], "x"), make))
    await asyncio.sleep(0.4)
    waiting = asyncio.ensure_future(cache._once((f["id"], "x"), make))
    await asyncio.sleep(0.05)
    first.cancel()
    assert await asyncio.wait_for(waiting, 3) is None
    with pytest.raises(asyncio.CancelledError):
        await first
    assert not os.path.exists(out + ".tmp") and not os.path.exists(out)
    assert not cache._inflight and cache._idle.is_set()
