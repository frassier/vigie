"""Index lifecycle (SPEC §4.3): full scan, probe pass, watcher, reconcile.

Nothing here blocks the event loop: directory listing, stat, parsing and MP4 probing
run in HA's executor; SQLite runs on the DB thread (store.py).
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import os
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import tzinfo
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant, callback

from .db import Changes
from .mp4probe import ProbeError, probe_mp4
from .names import Parsed, SkipFile, parse_name
from .store import Store

_LOGGER = logging.getLogger(__name__)

# Background work is paced (Spike 2): Python-heavy work in a thread starves the event loop of the
# GIL (convoy effect), so it runs in small batches (~5-10 ms each) followed by equal idle time.
LIST_CHUNK = 2000
PARSE_CHUNK = 300  # ~6 ms per batch (Spike 2)
BATCH = 60
PROBE_BATCH = 20
DUTY_IDLE = 1.0  # idle time = DUTY_IDLE x batch work time
MIN_IDLE = 0.002
STABLE_SECONDS = 2.0
STABLE_POLL = 0.5
STABLE_MAX = 600.0
DEBOUNCE = 0.05
NEW_CLIP_MAX_AGE = 3600  # older clips dropped into the folder are not news
CREATED_GRACE = 0.15  # a "created" file with no "opened" within this is a completed rename-in


@dataclass
class Progress:
    phase: str = "starting"  # starting | scanning | probing | ready | error
    progress: int = 0
    files_seen: int = 0
    files_indexed: int = 0
    skipped: int = 0
    last_full_scan: float | None = None
    last_reconcile: float | None = None
    last_error: str | None = None
    timings: dict[str, float] = field(default_factory=dict)
    stats: dict[str, Any] = field(default_factory=dict)  # db.stats(), refreshed before "ready"

    def as_dict(self) -> dict[str, Any]:
        return dict(self.__dict__)


class _DirLister:
    """os.scandir consumed in chunks, one executor job per chunk."""

    def __init__(self, path: str) -> None:
        self._it = os.scandir(path)
        self.done = False

    def next_chunk(self, n: int) -> dict[str, tuple[int, int]]:
        out: dict[str, tuple[int, int]] = {}
        for _ in range(n):
            try:
                e = next(self._it)
            except StopIteration:
                self.close()
                break
            try:
                if e.is_file(follow_symlinks=False):
                    st = e.stat(follow_symlinks=False)
                    out[e.name] = (st.st_size, st.st_mtime_ns)
            except FileNotFoundError:
                continue
        return out

    def close(self) -> None:
        if not self.done:
            self.done = True
            self._it.close()


def _stat(path: str) -> tuple[int, int] | None:
    try:
        st = os.stat(path)
    except FileNotFoundError:
        return None
    return st.st_size, st.st_mtime_ns


def _stat_many(root: str, names: list[str]) -> dict[str, tuple[int, int] | None]:
    return {n: _stat(os.path.join(root, n)) for n in names}


def _probe_batch(root: str, items: list[tuple[int, str]]) -> list[tuple[int, dict | None]]:
    out: list[tuple[int, dict | None]] = []
    for fid, name in items:
        try:
            info = probe_mp4(os.path.join(root, name))
            out.append(
                (
                    fid,
                    {
                        "duration": info.duration,
                        "width": info.width,
                        "height": info.height,
                        "codec": info.codec,
                        "codec_tag": info.codec_tag,
                        "moov_first": info.moov_first,
                    },
                )
            )
        except (ProbeError, OSError) as err:
            _LOGGER.debug("probe failed for a clip: %s", err)
            out.append((fid, None))
    return out


class Indexer:
    def __init__(
        self,
        hass: HomeAssistant,
        store: Store,
        media_dir: str,
        tz: tzinfo,
        camera_map: dict[str, str],
        on_changes: Callable[[Changes], None],
        on_progress: Callable[[Progress], None] | None = None,
        on_new_clips: Callable[[list[dict]], None] | None = None,
    ) -> None:
        self.hass = hass
        self.store = store
        self.media_dir = media_dir
        self.tz = tz
        self.camera_map = camera_map
        self._on_changes = on_changes
        self._on_progress = on_progress or (lambda p: None)
        self._on_new_clips = on_new_clips or (lambda rows: None)
        self.progress = Progress()
        self._scan_lock = asyncio.Lock()
        self._observer: Any = None
        self._pending: dict[str, float] = {}  # name -> first seen (monotonic), awaiting stability
        self._opened: set[str] = set()  # names a writer currently has open
        self.batch_stats: dict[str, list] = {}  # label -> [count, total_s, max_s] (diagnostics)
        self._timers: set[asyncio.TimerHandle] = set()
        self._stopped = True
        self._polling = False
        self._ready: set[str] = set()
        self._flush_handle: asyncio.TimerHandle | None = None
        self._ignore_gone: dict[str, float] = {}  # names Vigie itself moves out (trash)
        self._ignore_new: dict[str, float] = {}  # names Vigie itself moves back in (restore)
        self._stable_task: asyncio.Task | None = None
        # Indexing/removal jobs started by file events: cancelled and awaited on stop, so none
        # can touch the store after it closes (found by CI's slower runner).
        self._jobs: set[asyncio.Task] = set()

    # ------------------------------------------------------------------ helpers
    def _emit(self, ch: Changes) -> None:
        if ch:
            self._on_changes(ch)

    def _set(self, **kw: Any) -> None:
        for k, v in kw.items():
            setattr(self.progress, k, v)
        self._on_progress(self.progress)

    def _parse_many(self, names: list[str]) -> tuple[list[Parsed], list[tuple[str, str]]]:
        now = int(time.time())
        ok, bad = [], []
        for n in names:
            try:
                ok.append(parse_name(n, self.tz, self.camera_map, now_epoch=now))
            except SkipFile as err:
                bad.append((n, err.reason))
        return ok, bad

    async def _paced(self, fn: Callable[[], Any], label: str = "batch") -> Any:
        """Run one background batch, then leave the loop idle for as long as the batch took."""
        t = time.perf_counter()
        res = await fn()
        dt = time.perf_counter() - t
        s = self.batch_stats.setdefault(label, [0, 0.0, 0.0])  # count, total, max
        s[0] += 1
        s[1] += dt
        s[2] = max(s[2], dt)
        await asyncio.sleep(max(MIN_IDLE, dt * DUTY_IDLE))
        return res

    async def _list_paced(self) -> dict[str, tuple[int, int]]:
        lister = await self.hass.async_add_executor_job(_DirLister, self.media_dir)
        listing: dict[str, tuple[int, int]] = {}
        try:
            while not lister.done:
                listing.update(
                    await self._paced(
                        lambda: self.hass.async_add_executor_job(lister.next_chunk, LIST_CHUNK),
                        "list",
                    )
                )
        finally:
            await self.hass.async_add_executor_job(lister.close)
        return listing

    async def _known_paced(self) -> dict[str, tuple[int, int]]:
        known: dict[str, tuple[int, int]] = {}
        after = 0
        while True:
            rows = await self._paced(
                lambda after=after: self.store.call("known_files_chunk", after, LIST_CHUNK), "known"
            )
            if not rows:
                return known
            for _fid, name, size, mtime in rows:
                known[name] = (size, mtime)
            after = rows[-1][0]

    # ------------------------------------------------------------------ full scan / reconcile
    async def async_full_scan(self, *, initial: bool = False) -> None:
        async with self._scan_lock:
            t0 = time.monotonic()
            self._set(phase="scanning" if initial else self.progress.phase, progress=0)
            try:
                listing = await self._list_paced()
            except OSError as err:
                self._set(phase="error", last_error=f"list_failed: {err.strerror}")
                return
            t_list = time.monotonic()
            known = await self._known_paced()
            skipped = await self.store.call("skipped_names")
            new = [n for n in listing if n not in known and n not in skipped]
            changed = [n for n in listing if n in known and known[n] != listing[n]]
            gone = [n for n in known if n not in listing]
            self.progress.files_seen = len(listing)

            todo = new + changed
            parsed: list[Parsed] = []
            for i in range(0, len(todo), PARSE_CHUNK):
                part = todo[i : i + PARSE_CHUNK]
                ok, bad = await self._paced(
                    lambda part=part: self.hass.async_add_executor_job(self._parse_many, part),
                    "parse",
                )
                parsed.extend(ok)
                if bad:
                    await self.store.call("record_skipped", bad)
            t_parse = time.monotonic()
            parsed.sort(key=lambda p: -p.ts)
            total = max(1, len(parsed))
            done = 0
            for chunk in _time_chunks(parsed, BATCH):
                items = [(p, *listing[p.name]) for p in chunk]
                self._emit(
                    await self._paced(
                        lambda items=items: self.store.call("add_files", items), "insert"
                    )
                )
                done += len(chunk)
                self._set(progress=min(99, int(done * 100 / total)), files_indexed=done)
            for i in range(0, len(gone), BATCH):
                part = gone[i : i + BATCH]
                self._emit(
                    await self._paced(lambda part=part: self.store.call("mark_gone", part), "gone")
                )
            stats = await self.store.call("stats")
            self.progress.stats = stats
            now = time.time()
            self.progress.timings.update(
                list_s=round(t_list - t0, 3),
                parse_s=round(t_parse - t_list, 3),
                insert_s=round(time.monotonic() - t_parse, 3),
                scan_total_s=round(time.monotonic() - t0, 3),
            )
            self._set(
                progress=100,
                skipped=stats["skipped"],
                files_indexed=sum(stats["files"].values()),
                **({"last_full_scan": now} if initial else {"last_reconcile": now}),
            )
            _LOGGER.info(
                "scan: %d listed, %d new, %d changed, %d gone, %d skipped in %.2fs",
                len(listing),
                len(new),
                len(changed),
                len(gone),
                len(todo) - len(parsed),
                time.monotonic() - t0,
            )

    async def async_probe_pass(self) -> None:
        """Read MP4 headers, newest first, in small batches."""
        t0 = time.monotonic()
        total = await self.store.call("count_pending_probe")
        if not total:
            self.progress.stats = await self.store.call("stats")
            self._set(phase="ready", progress=100)
            return
        self._set(phase="probing", progress=0)
        done = 0
        while True:
            batch = await self.store.call("pending_probe", PROBE_BATCH)
            if not batch:
                break
            results = await self._paced(
                lambda batch=batch: self.hass.async_add_executor_job(
                    _probe_batch, self.media_dir, batch
                ),
                "probe_io",
            )
            self._emit(
                await self._paced(
                    lambda results=results: self.store.call("set_probe_results", results),
                    "probe_db",
                )
            )
            done += len(batch)
            self._set(progress=min(99, int(done * 100 / total)))
        self.progress.timings["probe_s"] = round(time.monotonic() - t0, 3)
        self.progress.stats = await self.store.call("stats")
        self._set(phase="ready", progress=100)

    # ------------------------------------------------------------------ watcher
    def start_watcher(self, polling: bool = False) -> str:
        """Start watchdog; returns the mode actually used ('inotify', 'polling' or 'none')."""
        try:
            from watchdog.events import FileSystemEventHandler
            from watchdog.observers import Observer
            from watchdog.observers.polling import PollingObserver
        except ImportError:
            _LOGGER.warning("watchdog not available: relying on periodic reconcile only")
            return "none"

        loop = self.hass.loop
        indexer = self
        media = Path(self.media_dir)

        class Handler(FileSystemEventHandler):
            def _send(self, kind: str, src: str, dest: str | None = None) -> None:
                if indexer._stopped:
                    return
                with contextlib.suppress(RuntimeError):  # loop closed during shutdown
                    loop.call_soon_threadsafe(indexer._fs_event, kind, src, dest)

            def on_created(self, event):
                if not event.is_directory:
                    self._send("created", event.src_path)

            def on_modified(self, event):
                if not event.is_directory:
                    self._send("modified", event.src_path)

            def on_opened(self, event):
                if not event.is_directory:
                    self._send("opened", event.src_path)

            def on_closed(self, event):
                if not event.is_directory:
                    self._send("closed", event.src_path)

            def on_deleted(self, event):
                if not event.is_directory:
                    self._send("deleted", event.src_path)

            def on_moved(self, event):
                if not event.is_directory:
                    self._send("moved", event.src_path, event.dest_path)

        self._stopped = False
        self._polling = polling
        self._observer = PollingObserver(timeout=2) if polling else Observer()
        self._observer.schedule(Handler(), str(media), recursive=False)
        self._observer.daemon = True
        self._observer.start()
        return "polling" if polling else "inotify"

    async def async_stop(self) -> None:
        self._stopped = True
        if self._observer is not None:
            obs = self._observer
            self._observer = None
            obs.stop()
            await self.hass.async_add_executor_job(obs.join, 5)
        if self._flush_handle:
            self._flush_handle.cancel()
            self._flush_handle = None
        for h in self._timers:
            h.cancel()
        self._timers.clear()
        if self._stable_task:
            self._stable_task.cancel()
        jobs = [t for t in self._jobs if not t.done()]
        for t in jobs:
            t.cancel()
        if jobs:
            await asyncio.gather(*jobs, return_exceptions=True)
        self._jobs.clear()
        self._pending.clear()
        self._opened.clear()
        self._ready.clear()

    # Vigie's own trash/restore moves must not be seen as external changes. Entries are
    # deadlines (monotonic): "inf" while the move runs, then a few seconds for late events.
    def ignore_gone(self, names: set[str], for_s: float = float("inf")) -> None:
        until = time.monotonic() + for_s
        self._ignore_gone.update(dict.fromkeys(names, until))

    def ignore_new(self, names: set[str], for_s: float = float("inf")) -> None:
        until = time.monotonic() + for_s
        self._ignore_new.update(dict.fromkeys(names, until))

    def unignore_gone(self, names: set[str]) -> None:
        for n in names:
            self._ignore_gone.pop(n, None)

    def unignore_new(self, names: set[str]) -> None:
        for n in names:
            self._ignore_new.pop(n, None)

    @staticmethod
    def _ignored(table: dict[str, float], name: str) -> bool:
        until = table.get(name)
        if until is None:
            return False
        if until < time.monotonic():
            del table[name]
            return False
        return True

    async def async_refresh_stats(self) -> None:
        """Re-read counts (after a trash operation) and notify the sensor."""
        self.progress.stats = await self.store.call("stats")
        self._set()

    @property
    def lock(self) -> asyncio.Lock:
        """Held by scans; trash operations hold it too so a reconcile never sees half a move."""
        return self._scan_lock

    def _name_in_media(self, path: str | None) -> str | None:
        if not path:
            return None
        p = os.path.normpath(path)
        if os.path.dirname(p) != os.path.normpath(self.media_dir):
            return None
        return os.path.basename(p)

    @callback
    def _fs_event(self, kind: str, src: str, dest: str | None) -> None:
        if self._stopped:  # late events queued before the observer stopped
            return
        if kind == "moved":
            out_name = self._name_in_media(src)
            in_name = self._name_in_media(dest)
            if out_name:
                self._pending.pop(out_name, None)
                self._opened.discard(out_name)
                self._gone(out_name)
            if in_name:  # atomic rename into the folder: complete now
                self._pending.pop(in_name, None)
                self._mark_ready(in_name)
            return
        name = self._name_in_media(src)
        if not name:
            return
        if kind == "deleted":
            self._pending.pop(name, None)
            self._opened.discard(name)
            self._gone(name)
        elif kind == "closed":
            self._pending.pop(name, None)
            self._opened.discard(name)
            self._mark_ready(name)
        elif kind == "opened":
            self._opened.add(name)  # a writer: wait for "closed" (stability loop as fallback)
        elif kind == "created" and name not in self._ready:
            self._pending.setdefault(name, time.monotonic())
            if not self._polling:
                # A rename into the folder (how the pipeline delivers) shows up as "created"
                # with no "opened": the file is complete. Decide after a short grace period.
                # (Polling has no opened/closed events: it relies on size stability.)
                h = self.hass.loop.call_later(CREATED_GRACE, self._created_grace_over, name)
                self._timers.add(h)
            self._ensure_stability_loop()
        elif kind == "modified" and name not in self._ready:
            self._pending.setdefault(name, time.monotonic())
            self._ensure_stability_loop()

    @callback
    def _created_grace_over(self, name: str) -> None:
        self._timers = {
            h for h in self._timers if not h.cancelled() and h.when() > self.hass.loop.time()
        }
        if name in self._pending and name not in self._opened:
            self._pending.pop(name, None)
            self._mark_ready(name)

    def _ensure_stability_loop(self) -> None:
        if self._stable_task is None or self._stable_task.done():
            self._stable_task = self.hass.async_create_background_task(
                self._stability_loop(), "vigie stability check"
            )

    def _gone(self, name: str) -> None:
        if self._stopped or self._ignored(self._ignore_gone, name):
            return
        self._track(self.hass.async_create_task(self._async_gone(name), eager_start=True))

    def _track(self, task: asyncio.Task) -> None:
        if self._stopped:
            task.cancel()
            return
        self._jobs.add(task)
        task.add_done_callback(self._jobs.discard)

    async def _async_gone(self, name: str) -> None:
        self._emit(await self.store.call("mark_gone", [name]))

    def _mark_ready(self, name: str) -> None:
        if self._stopped or self._ignored(self._ignore_new, name):
            return
        self._ready.add(name)
        if self._flush_handle is None:
            self._flush_handle = self.hass.loop.call_later(DEBOUNCE, self._flush)

    @callback
    def _flush(self) -> None:
        self._flush_handle = None
        names, self._ready = self._ready, set()
        if self._stopped:
            return
        self._track(
            self.hass.async_create_background_task(
                self._index_names(names), "vigie index new files"
            )
        )

    async def _stability_loop(self) -> None:
        """Files without a close-write event are indexed once their size is stable."""
        last: dict[str, tuple[int, int] | None] = {}
        while self._pending:
            await asyncio.sleep(STABLE_POLL)
            now = time.monotonic()
            stats = await self.hass.async_add_executor_job(
                _stat_many, self.media_dir, list(self._pending)
            )
            for n, st in stats.items():
                if n not in self._pending:
                    continue
                if st is None:
                    self._pending.pop(n, None)
                    continue
                first = self._pending[n]
                if (
                    last.get(n) == st and now - first >= STABLE_SECONDS
                ) or now - first > STABLE_MAX:
                    self._pending.pop(n, None)
                    self._mark_ready(n)
                last[n] = st

    async def _index_names(self, names: set[str]) -> None:
        def prep():
            out, bad = [], []
            parsed, skipped = self._parse_many(sorted(names))
            bad.extend(skipped)
            for p in parsed:
                st = _stat(os.path.join(self.media_dir, p.name))
                if st is not None:
                    out.append((p, *st))
            return out, bad

        items, bad = await self.hass.async_add_executor_job(prep)
        if bad:
            await self.store.call("record_skipped", bad)
        if not items:
            return
        # Clips that have just been recorded are announced. Not those found by a scan: after a
        # restart or a big copy, that would be a burst of stale notifications.
        since = time.time() - NEW_CLIP_MAX_AGE
        news = [p.name for p, _, _ in items if p.kind == "clip" and p.ts >= since]
        if news:
            news = sorted(await self.store.call("unknown_names", news))
        self._emit(await self.store.call("add_files", items))
        if news:
            self._on_new_clips(await self.store.call("events_of_clips", news))
        # probe new clips right away so the event gets its duration
        clips = await self.store.call("pending_probe", PROBE_BATCH)
        wanted = {p.name for p, _, _ in items if p.kind == "clip"}
        batch = [(fid, n) for fid, n in clips if n in wanted]
        if batch:
            res = await self.hass.async_add_executor_job(_probe_batch, self.media_dir, batch)
            self._emit(await self.store.call("set_probe_results", res))


def _time_chunks(parsed: list[Parsed], size: int):
    """Chunks of ~size, extended so files within 120 s of a boundary stay together."""
    i, n = 0, len(parsed)
    while i < n:
        j = min(n, i + size)
        while j < n and j < i + 2 * size and parsed[j - 1].ts - parsed[j].ts <= 120:
            j += 1
        yield parsed[i:j]
        i = j
