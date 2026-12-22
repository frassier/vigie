"""Cache (SPEC §4.6): still thumbnails, clip posters, lossless remuxed copies, LRU cap.

Everything is written under the configured cache folder only, via *.tmp + atomic rename.
On-demand requests always beat the background backfill: the backfill runs one job at a time
and waits while any request is in flight.
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import os
import shutil
import time
from collections.abc import Awaitable, Callable
from typing import TYPE_CHECKING, Any

from homeassistant.core import HomeAssistant

if TYPE_CHECKING:
    from .store import Store

_LOGGER = logging.getLogger(__name__)

WIDTHS = (160, 320, 640, 1280)
POSTER_BASE = 960  # width ffmpeg renders posters at; smaller sizes are derived
REMUX_WAIT = 15.0
REMUX_RECENT_DAYS = 30
TOUCH_FLUSH = 60.0
JPEG_QUALITY = 72
CROP_MAX_W = (
    320  # smart crops apply to feed/detail thumbnails, not to video posters or the lightbox
)


def snap_width(width: str | int | None) -> int | None:
    try:
        w = int(width)  # type: ignore[arg-type]
    except TypeError, ValueError:
        return None
    for s in WIDTHS:
        if w <= s:
            return s
    return WIDTHS[-1]


def _resize_jpeg(
    src: str, dst: str, width: int, crop: tuple[float, float, float, float] | None = None
) -> int:
    """Pillow downscale (blocking), optionally to a width x width square cut at `crop` (0..1 of the
    upright image: a smart crop). Returns bytes written."""
    from PIL import Image, ImageOps

    with Image.open(src) as im:
        # fast JPEG decode at reduced scale; a crop keeps enough pixels for its part of the image
        need = width if crop is None else int(width / max(0.05, crop[2] - crop[0]))
        im.draft("RGB", (need, need * 4))
        im = ImageOps.exif_transpose(im).convert("RGB")
        if crop is not None:
            w, h = im.size
            box = (round(crop[0] * w), round(crop[1] * h), round(crop[2] * w), round(crop[3] * h))
            im = im.crop(box).resize((width, width), Image.Resampling.LANCZOS)
        elif im.width > width:
            im.thumbnail((width, width * 4), Image.Resampling.LANCZOS)
        tmp = dst + ".tmp"
        im.save(tmp, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
    os.replace(tmp, dst)
    return os.path.getsize(dst)


def _remove(path: str) -> None:
    with contextlib.suppress(FileNotFoundError):
        os.remove(path)


def _inside(root: str, path: str) -> bool:
    r = os.path.realpath(root)
    p = os.path.realpath(path)
    return p.startswith(r + os.sep)


class MediaCache:
    def __init__(
        self,
        hass: HomeAssistant,
        store: Store,
        media_dir: str,
        cache_dir: str,
        cap_gb: int,
        ffmpeg: str = "ffmpeg",
        on_error: Callable[[str, str], None] | None = None,
    ) -> None:
        self.hass = hass
        self.store = store
        self.media_dir = media_dir
        self.root = cache_dir
        self.cap = cap_gb * 1024**3
        self.ffmpeg = ffmpeg
        self.dirs = {k: os.path.join(cache_dir, k) for k in ("thumbs", "posters", "remux")}
        self.enabled = False
        self._on_error = on_error or (lambda where, msg: None)
        self._inflight: dict[tuple[int, str], asyncio.Future] = {}
        self._requests = 0
        self._idle = asyncio.Event()
        self._idle.set()
        self._req_sem = asyncio.Semaphore(2)
        self._touch: dict[tuple[int, str], int] = {}
        self._touch_handle: asyncio.TimerHandle | None = None
        self._wake = asyncio.Event()
        self._nice = shutil.which("nice")
        self.stats: dict[str, Any] = {"cache_bytes": 0, "posters_pending": 0, "remux_pending": 0}
        self._failed: set[tuple[int, str]] = set()  # don't retry broken files every request
        self._cursor: dict[str, int | None] = {"poster": None, "remux": None}
        self._counted_at = 0.0
        self.smart: Any = None  # SmartCrop when the option is on (set by async_setup_entry)

    # ------------------------------------------------------------------ lifecycle
    async def async_start(self) -> bool:
        def prepare() -> None:
            for d in self.dirs.values():
                os.makedirs(d, exist_ok=True)
            probe = os.path.join(self.root, ".write-test")
            with open(probe, "w") as fh:
                fh.write("ok")
            os.remove(probe)

        try:
            await self.hass.async_add_executor_job(prepare)
        except OSError as err:
            self.enabled = False
            self._on_error("cache", f"cache folder not writable: {err.strerror}")
            _LOGGER.warning("Vigie cache disabled (%s): thumbnails fall back to originals", err)
            return False
        self.enabled = True
        self.stats["cache_bytes"] = await self.store.call("cache_total")
        return True

    async def async_stop(self) -> None:
        if self._touch_handle:
            self._touch_handle.cancel()
            self._touch_handle = None
        await self._flush_touch()

    def wake(self) -> None:
        self._wake.set()

    # ------------------------------------------------------------------ request side
    async def _once(
        self, key: tuple[int, str], make: Callable[[], Awaitable[str | None]]
    ) -> str | None:
        """Run `make` once per key even with concurrent requests; count as a foreground request."""
        if key in self._failed:
            return None
        if fut := self._inflight.get(key):
            return await asyncio.shield(fut)
        fut = self.hass.loop.create_future()
        self._inflight[key] = fut
        self._requests += 1
        self._idle.clear()
        try:
            async with self._req_sem:
                res = await make()
            fut.set_result(res)
            return res
        except Exception as err:
            self._failed.add(key)
            _LOGGER.warning("cache %s failed: %s", key[1], err)
            self._on_error("cache", f"{key[1]}: {err}")
            fut.set_result(None)
            return None
        finally:
            self._release(key, fut)
            self._requests -= 1
            if self._requests == 0:
                self._idle.set()

    def _release(self, key: tuple[int, str], fut: asyncio.Future) -> None:
        """The job is over. If it was cancelled, those waiting for it get "nothing", not a hang."""
        self._inflight.pop(key, None)
        if not fut.done():
            fut.set_result(None)

    async def _existing(self, fid: int, variant: str) -> str | None:
        row = await self.store.call("cache_get", fid, variant)
        if row is None:
            return None
        st = await self.hass.async_add_executor_job(_stat_size, row["path"])
        if not st:
            await self.store.call("cache_drop", [(fid, variant)])
            return None
        self._mark_used(fid, variant)
        return row["path"]

    async def _crop(self, fid: int, w: int) -> tuple[float, float, float, float] | None:
        """Smart crop for small thumbnails only: the video poster and the lightbox stay whole."""
        if self.smart is None or w > CROP_MAX_W:
            return None
        return await self.store.call("detect_crop", fid)

    async def async_still_thumb(self, f: dict, path: str, width: Any) -> str | None:
        w = snap_width(width)
        if not self.enabled or w is None:
            return None
        crop = await self._crop(f["id"], w)
        suffix = "c" if crop else ""
        variant = f"t{w}{suffix}"
        if hit := await self._existing(f["id"], variant):
            return hit
        out = os.path.join(self.dirs["thumbs"], f"{f['id']}-{w}{suffix}.jpg")

        async def make() -> str:
            size = await self.hass.async_add_executor_job(_resize_jpeg, path, out, w, crop)
            await self._record(f["id"], variant, out, size)
            return out

        return await self._once((f["id"], variant), make)

    async def async_poster(self, f: dict, path: str, width: Any) -> str | None:
        if not self.enabled:
            return None
        w = snap_width(width) or 640
        base = await self._poster_base(f, path)
        if base is None or w >= POSTER_BASE:
            return base
        crop = await self._crop(f["id"], w)
        suffix = "c" if crop else ""
        variant = f"p{w}{suffix}"
        if hit := await self._existing(f["id"], variant):
            return hit
        out = os.path.join(self.dirs["posters"], f"{f['id']}-{w}{suffix}.jpg")

        async def make() -> str:
            if crop is not None:
                try:  # sharp: cut from the full-resolution frame, not the 960 px poster
                    await self._render_crop(f, path, out, w, crop)
                    size = await self.hass.async_add_executor_job(_stat_size, out)
                    await self._record(f["id"], variant, out, size)
                    return out
                except Exception as err:  # fall back to cropping the 960 px poster
                    _LOGGER.debug("full-res crop failed for %s: %s", f["id"], err)
            size = await self.hass.async_add_executor_job(_resize_jpeg, base, out, w, crop)
            await self._record(f["id"], variant, out, size)
            return out

        return await self._once((f["id"], variant), make)

    async def _render_crop(
        self, f: dict, path: str, out: str, w: int, crop: tuple[float, float, float, float]
    ) -> None:
        """A w x w square of the clip's poster frame, cropped at full resolution by ffmpeg."""
        x0, y0, x1, y1 = crop
        seek = "1" if (f.get("duration") or 0) >= 1.5 else "0"
        vf = (
            f"crop=w=iw*{x1 - x0:.4f}:h=ih*{y1 - y0:.4f}:x=iw*{x0:.4f}:y=ih*{y0:.4f},"
            f"scale={w}:{w}:flags=lanczos"
        )
        await self._ffmpeg(
            [
                "-ss",
                seek,
                "-i",
                path,
                "-frames:v",
                "1",
                "-an",
                "-vf",
                vf,
                "-q:v",
                "4",
                "-update",
                "1",
            ],
            out,
            fmt="image2",
        )

    async def _poster_base(self, f: dict, path: str) -> str | None:
        variant = f"p{POSTER_BASE}"
        if hit := await self._existing(f["id"], variant):
            return hit
        return await self._once((f["id"], variant), lambda: self._render_poster(f, path))

    async def _render_poster(self, f: dict, path: str) -> str:
        out = os.path.join(self.dirs["posters"], f"{f['id']}-{POSTER_BASE}.jpg")
        seek = "1" if (f.get("duration") or 0) >= 1.5 else "0"
        await self._ffmpeg(
            [
                "-ss",
                seek,
                "-i",
                path,
                "-frames:v",
                "1",
                "-an",
                "-vf",
                f"scale='min({POSTER_BASE},iw)':-2",
                "-q:v",
                "5",
                "-update",
                "1",
            ],
            out,
            fmt="image2",  # the *.tmp name hides the format from ffmpeg
        )
        size = await self.hass.async_add_executor_job(os.path.getsize, out)
        await self._record(f["id"], f"p{POSTER_BASE}", out, size)
        return out

    async def async_playable(self, f: dict, path: str, user_agent: str = "") -> str | None:
        """A streamable copy if the original needs one (SPEC §4.6), else None (serve original).

        hev1 is unplayable on Apple devices: remux now (bounded wait). moov-at-end only costs
        a round trip: serve the original and let the background job remux it.
        """
        if not self.enabled:
            return None
        needs_tag = f.get("codec_tag") == "hev1"
        needs_fs = f.get("moov_first") == 0
        if not (needs_tag or needs_fs):
            return None
        if hit := await self._existing(f["id"], "remux"):
            return hit
        if not needs_tag:
            self.wake()
            return None
        try:
            async with asyncio.timeout(REMUX_WAIT):
                return await self._once((f["id"], "remux"), lambda: self._remux(f, path))
        except TimeoutError:
            return None

    async def _remux(self, f: dict, path: str) -> str:
        out = os.path.join(self.dirs["remux"], f"{f['id']}.mp4")
        args = ["-i", path, "-map", "0", "-c", "copy", "-movflags", "+faststart"]
        if f.get("codec") == "hevc":
            args += ["-tag:v", "hvc1"]
        await self._ffmpeg(args, out, fmt="mp4")
        size = await self.hass.async_add_executor_job(os.path.getsize, out)
        await self._record(f["id"], "remux", out, size)
        return out

    async def _ffmpeg(self, args: list[str], out: str, fmt: str | None = None) -> None:
        tmp = out + ".tmp"
        cmd = [self.ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", *args]
        if fmt:
            cmd += ["-f", fmt]
        cmd.append(tmp)
        if self._nice:
            cmd = [self._nice, "-n", "10", *cmd]
        proc = await asyncio.create_subprocess_exec(
            *cmd, stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE
        )
        try:
            _, err = await asyncio.wait_for(proc.communicate(), 120)
        except BaseException as exc:  # timed out or cancelled: never leave it writing to tmp
            with contextlib.suppress(ProcessLookupError):
                proc.kill()
            await proc.wait()
            await self.hass.async_add_executor_job(_remove, tmp)
            if isinstance(exc, TimeoutError):
                raise RuntimeError("ffmpeg timed out") from None
            raise
        if proc.returncode != 0 or not await self.hass.async_add_executor_job(_stat_size, tmp):
            await self.hass.async_add_executor_job(_remove, tmp)
            raise RuntimeError(f"ffmpeg failed: {err.decode(errors='replace').strip()[-200:]}")
        await self.hass.async_add_executor_job(os.replace, tmp, out)

    # ------------------------------------------------------------------ bookkeeping
    async def _record(self, fid: int, variant: str, path: str, size: int) -> None:
        await self.store.call("cache_put", fid, variant, path, size)
        self.stats["cache_bytes"] += size
        if self.stats["cache_bytes"] > self.cap:
            await self.async_evict()

    def _mark_used(self, fid: int, variant: str) -> None:
        self._touch[(fid, variant)] = int(time.time())
        if self._touch_handle is None:
            self._touch_handle = self.hass.loop.call_later(
                TOUCH_FLUSH, lambda: self.hass.async_create_task(self._flush_touch())
            )

    async def _flush_touch(self) -> None:
        self._touch_handle = None
        if self._touch and self.store.db is not None:
            items = [(fid, v, t) for (fid, v), t in self._touch.items()]
            self._touch.clear()
            await self.store.call("cache_touch", items)

    async def async_evict(self) -> int:
        """Delete least recently used cache files until under the cap. Returns bytes freed."""
        await self._flush_touch()
        total = await self.store.call("cache_total")
        freed = 0
        while total - freed > self.cap * 0.9:
            rows = await self.store.call("cache_oldest", 200)
            if not rows:
                break
            safe = [r for r in rows if _inside(self.root, r["path"])]

            def delete(rows=safe) -> None:
                for r in rows:
                    _remove(r["path"])

            await self.hass.async_add_executor_job(delete)
            await self.store.call("cache_drop", [(r["file_id"], r["variant"]) for r in rows])
            freed += sum(r["bytes"] for r in rows)
        self.stats["cache_bytes"] = total - freed
        return freed

    async def async_forget_files(self, fids: list[int]) -> None:
        """Drop cache entries of files that left the index (trash/purge/gone)."""
        rows = await self.store.call("cache_rows_for_files", fids)
        safe = [r for r in rows if _inside(self.root, r["path"])]

        def delete() -> None:
            for r in safe:
                _remove(r["path"])

        await self.hass.async_add_executor_job(delete)
        await self.store.call("cache_drop", [(r["file_id"], r["variant"]) for r in rows])

    async def async_forget_crops(self, fids: list[int]) -> None:
        """Drop the cached *cropped* thumbnails of these files (their crop changed)."""
        rows = await self.store.call("cache_crop_rows", fids)
        safe = [r for r in rows if _inside(self.root, r["path"])]

        def delete() -> None:
            for r in safe:
                _remove(r["path"])

        await self.hass.async_add_executor_job(delete)
        await self.store.call("cache_drop", [(r["file_id"], r["variant"]) for r in rows])
        for r in rows:
            self._failed.discard((r["file_id"], r["variant"]))

    async def _prewarm_crops(self, items: list[dict]) -> None:
        """Make the 320 px cropped thumbnails right after detection, so the feed never waits
        (a poster crop is cut from the full-resolution video frame by ffmpeg)."""
        for it in items:
            await self._idle.wait()  # requests first
            path = os.path.join(self.media_dir, it["name"])
            if it["src"] == "still":
                await self.async_still_thumb({"id": it["id"]}, path, 320)
            else:
                full = await self.store.call("file_by_id", it["id"])
                if full:
                    await self.async_poster(full, path, 320)

    # ------------------------------------------------------------------ background backfill
    async def async_backfill(
        self, enabled: Callable[[], bool], tz_now: Callable[[], float]
    ) -> None:
        """Posters for events without stills, then remuxes for recent clips. One job at a time."""
        while True:
            if not enabled() or not self.enabled:
                return
            did = await self._backfill_round(tz_now())
            if not did:
                self._wake.clear()
                with contextlib.suppress(TimeoutError):
                    async with asyncio.timeout(600):
                        await self._wake.wait()

    async def _next_batch(self, kind: str, since: int) -> list[dict]:
        """Next rows needing work, continuing from the cursor (newest first).

        [] means the pass reached the end; the cursor then wraps to the newest for the next pass.
        Rows that already failed are skipped while advancing, so they can't keep the loop busy.
        """
        variant = f"p{POSTER_BASE}" if kind == "poster" else "remux"
        for _ in range(50):
            cur = self._cursor.get(kind)
            if kind == "poster":
                rows = await self.store.call("pending_posters", variant, 20, cur)
            else:
                rows = await self.store.call("pending_remux", since, 10, cur)
            if not rows:
                self._cursor[kind] = None
                return []
            self._cursor[kind] = min(r["ts"] for r in rows)
            todo = [
                r
                for r in rows
                if (r["id"], variant) not in self._failed
                and (r["id"], variant) not in self._inflight
            ]
            if todo:
                return todo
        return []

    async def _refresh_counts(self, now: float, since: int) -> None:
        self._counted_at = now
        self.stats["posters_pending"] = await self.store.call(
            "count_pending_posters", f"p{POSTER_BASE}"
        )
        self.stats["remux_pending"] = await self.store.call("count_pending_remux", since)
        if self.smart is not None:
            await self.smart.async_refresh_stats(f"p{POSTER_BASE}")
            self.stats.update(self.smart.stats)

    async def _backfill_round(self, now: float) -> bool:
        since = int(now - REMUX_RECENT_DAYS * 86400)
        if now - self._counted_at > 60:  # full counts are O(n): at most once a minute
            await self._refresh_counts(now, since)
        jobs: list[Callable[[], Awaitable[Any]]] = []
        for f in await self._next_batch("poster", since):
            path = os.path.join(self.media_dir, f["name"])
            jobs.append(
                lambda f=f, path=path: self._bg(f, "p960", lambda: self._render_poster(f, path))
            )
        if not jobs and self.smart is not None:
            # smart crops after posters (a poster is what gets detected for clips without stills),
            # before remux; the worker is a separate low-priority process
            await self._idle.wait()
            if await self.smart.async_recrop(self.async_forget_crops):
                return True  # crop rules changed: recompute from stored boxes first (cheap)
            if await self.smart.async_round(f"p{POSTER_BASE}"):
                await self._prewarm_crops(self.smart.prewarm)
                return True
        if not jobs:
            for f in await self._next_batch("remux", since):
                full = await self.store.call("file_by_id", f["id"])
                path = os.path.join(self.media_dir, f["name"])
                jobs.append(
                    lambda full=full, path=path: self._bg(
                        full, "remux", lambda: self._remux(full, path)
                    )
                )
        if not jobs:  # going idle: refresh the counts so the sensor doesn't show a stale backlog
            await self._refresh_counts(now, since)
        for job in jobs:
            await self._idle.wait()  # requests first
            await job()
            await asyncio.sleep(0.05)
        return bool(jobs)

    async def _bg(self, f: dict, variant: str, make: Callable[[], Awaitable[str]]) -> None:
        key = (f["id"], variant)
        if key in self._failed or key in self._inflight:
            return
        # Registered like a request: a page asking for the same image waits for this job. Two jobs
        # would write the same *.tmp file (seen with brand-new clips, 2026-12-22).
        fut = self.hass.loop.create_future()
        self._inflight[key] = fut
        try:
            fut.set_result(await make())
        except Exception as err:
            self._failed.add(key)
            _LOGGER.debug("background %s failed for file %s: %s", variant, f["id"], err)
        finally:
            self._release(key, fut)


def _stat_size(path: str) -> int:
    try:
        return os.path.getsize(path)
    except OSError:
        return 0
