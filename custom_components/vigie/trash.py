"""Trash: delete (move), restore, purge (SPEC Â§4.7). The only code that touches recordings.

Rules, all tested (P16):
- A delete moves the event's files from the media folder into the trash folder: rename on the
  same device, otherwise copy + fsync + size check, and only then remove the source.
  If any file fails, the files already moved are moved back. The trash never overwrites.
- A restore moves them back under their original names, and refuses (moving nothing) if any
  of those names exists in the media folder.
- A purge deletes only files Vigie itself trashed and recorded, inside the trash folder.
"""

from __future__ import annotations

import asyncio
import contextlib
import errno
import logging
import os
import shutil
import time
from collections.abc import Callable
from typing import TYPE_CHECKING

from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN
from .db import Changes

if TYPE_CHECKING:
    from .cache import MediaCache
    from .indexer import Indexer
    from .store import Store

_LOGGER = logging.getLogger(__name__)
PURGE_MAX_FILES = 2000
UNIGNORE_DELAY = 3.0  # file events from our own moves arrive asynchronously


class TrashError(Exception):
    """A trash operation was refused or failed; `key` is a translation key."""

    def __init__(self, key: str, detail: str = "") -> None:
        super().__init__(f"{key}: {detail}" if detail else key)
        self.key = key
        self.detail = detail


# --------------------------------------------------------------------------- blocking helpers
def _unique_target(folder: str, name: str) -> str:
    """name, or 'stem (2).ext', 'stem (3).ext'â€¦ so nothing is ever overwritten."""
    if not os.path.lexists(os.path.join(folder, name)):
        return name
    stem, ext = os.path.splitext(name)
    i = 2
    while os.path.lexists(os.path.join(folder, f"{stem} ({i}){ext}")):
        i += 1
    return f"{stem} ({i}){ext}"


def _fsync_dir(path: str) -> None:
    with contextlib.suppress(OSError):
        fd = os.open(path, os.O_RDONLY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)


def move_file(src: str, dst: str) -> None:
    """Move without ever losing data: rename, or verified copy then remove (blocking)."""
    if os.path.lexists(dst):
        raise FileExistsError(dst)
    try:
        os.rename(src, dst)
        return
    except OSError as err:
        if err.errno != errno.EXDEV:
            raise
    tmp = dst + ".vigie-tmp"
    try:
        shutil.copyfile(src, tmp)
        with open(tmp, "rb+") as fh:
            os.fsync(fh.fileno())
        if os.path.getsize(tmp) != os.path.getsize(src):
            raise OSError(errno.EIO, "copy size mismatch")
        os.rename(tmp, dst)
        _fsync_dir(os.path.dirname(dst))
    except BaseException:
        with contextlib.suppress(OSError):
            os.remove(tmp)
        raise
    os.remove(src)  # only after a verified copy


def _real_inside(root: str, path: str) -> bool:
    r = os.path.realpath(root)
    return os.path.realpath(path).startswith(r + os.sep)


def _move_many(pairs: list[tuple[str, str]]) -> list[tuple[str, str]]:
    """Move (src, dst) pairs all-or-nothing: on failure, undo the moves already done."""
    done: list[tuple[str, str]] = []
    try:
        for src, dst in pairs:
            move_file(src, dst)
            done.append((src, dst))
    except BaseException:
        for src, dst in reversed(done):
            try:
                move_file(dst, src)
            except OSError:  # leave it in the trash rather than risk anything
                _LOGGER.exception("rollback failed; the file stays at %s", dst)
        raise
    return done


class Trash:
    def __init__(
        self,
        hass: HomeAssistant,
        store: Store,
        indexer: Indexer,
        cache: MediaCache | None,
        media_dir: str,
        trash_dir: str,
        retention_days: int,
        on_changes: Callable[[Changes], None],
    ) -> None:
        self.hass = hass
        self.store = store
        self.indexer = indexer
        self.cache = cache
        self.media_dir = media_dir
        self.trash_dir = trash_dir
        self.retention_days = retention_days
        self._emit = on_changes
        self.enabled = False
        self.problem: str | None = None

    # ------------------------------------------------------------------ startup check
    async def async_check(self) -> bool:
        def check() -> None:
            media = os.path.realpath(self.media_dir)
            trash = os.path.realpath(self.trash_dir)
            if trash == media or trash.startswith(media + os.sep):
                raise TrashError("trash_inside_media")
            os.makedirs(trash, exist_ok=True)
            probe = os.path.join(trash, ".vigie-write-test")
            with open(probe, "w") as fh:
                fh.write("ok")
            os.remove(probe)
            if not os.access(media, os.W_OK):  # moving out needs write access to the folder
                raise TrashError("media_not_writable")

        try:
            await self.hass.async_add_executor_job(check)
        except (OSError, TrashError) as err:
            self.enabled = False
            self.problem = err.key if isinstance(err, TrashError) else "trash_not_writable"
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                "trash_unavailable",
                is_fixable=False,
                is_persistent=False,
                severity=ir.IssueSeverity.ERROR,
                translation_key="trash_unavailable",
                translation_placeholders={
                    "trash": self.trash_dir,
                    "media": self.media_dir,
                    "reason": self.problem,
                },
            )
            _LOGGER.warning("Vigie delete disabled: %s", self.problem)
            return False
        ir.async_delete_issue(self.hass, DOMAIN, "trash_unavailable")
        self.enabled = True
        self.problem = None
        return True

    def _need_enabled(self) -> None:
        if not self.enabled:
            raise TrashError("trash_unavailable", self.problem or "")

    def _unignore_later(self, names: set[str], *, gone: bool) -> None:
        """Keep ignoring our own moves for a few seconds (late file events), then expire."""
        fn = self.indexer.ignore_gone if gone else self.indexer.ignore_new
        fn(names, UNIGNORE_DELAY)

    # ------------------------------------------------------------------ delete
    async def async_delete(self, key: str, user_id: str | None) -> int:
        self._need_enabled()
        async with self.indexer.lock:
            ev = await self.store.call("event_any_state", key)
            if ev is None or ev["state"] != "active":
                raise TrashError("event_not_found")
            files = await self.store.call("event_files_any", ev["id"], "active")
            if not files:
                raise TrashError("event_not_found")
            names = {f["name"] for f in files}

            def plan() -> list[tuple[str, str]]:
                pairs, taken = [], set()
                for f in files:
                    src = os.path.join(self.media_dir, f["name"])
                    if not os.path.isfile(src) or not _real_inside(self.media_dir, src):
                        raise TrashError("file_missing", f["name"])
                    target = _unique_target(self.trash_dir, f["name"])
                    while target in taken:  # two files of one event with the same base name
                        target = _unique_target(self.trash_dir, "x" + target)
                    taken.add(target)
                    pairs.append((src, os.path.join(self.trash_dir, target)))
                return pairs

            self.indexer.ignore_gone(names)
            try:
                pairs = await self.hass.async_add_executor_job(plan)
                await self.hass.async_add_executor_job(_move_many, pairs)
            except (OSError, TrashError) as err:
                self.indexer.unignore_gone(names)
                await self.store.call(
                    "journal_add",
                    [(user_id, "delete", f["name"], None, None, 0, str(err)) for f in files],
                )
                if isinstance(err, TrashError):
                    raise
                raise TrashError("move_failed", err.strerror or str(err)) from err
            self._unignore_later(names, gone=True)
            moves = [
                (f["id"], os.path.basename(dst)) for f, (_, dst) in zip(files, pairs, strict=True)
            ]
            ch = await self.store.call("mark_trashed", ev["id"], moves, int(time.time()))
            await self.store.call(
                "journal_add",
                [
                    (user_id, "delete", f["name"], src, dst, 1, None)
                    for f, (src, dst) in zip(files, pairs, strict=True)
                ],
            )
        _LOGGER.info("event %s moved to the trash (%d files)", key, len(files))
        await self.indexer.async_refresh_stats()
        if self.cache:
            await self.cache.async_forget_files([f["id"] for f in files])
        self._emit(ch)
        return len(files)

    # ------------------------------------------------------------------ restore
    async def async_restore(self, key: str, user_id: str | None) -> int:
        self._need_enabled()
        async with self.indexer.lock:
            ev = await self.store.call("event_any_state", key)
            if ev is None or ev["state"] != "trashed":
                raise TrashError("event_not_found")
            files = await self.store.call("event_files_any", ev["id"], "trashed")

            def plan() -> list[tuple[str, str]]:
                pairs = []
                for f in files:
                    src = os.path.join(self.trash_dir, f["trash_name"])
                    if not os.path.isfile(src) or not _real_inside(self.trash_dir, src):
                        raise TrashError("file_missing", f["trash_name"])
                    dst = os.path.join(self.media_dir, f["orig_name"] or f["name"])
                    if os.path.lexists(dst):
                        raise TrashError("restore_conflict", os.path.basename(dst))
                    pairs.append((src, dst))
                return pairs

            names = {f["orig_name"] or f["name"] for f in files}
            self.indexer.ignore_new(names)
            try:
                pairs = await self.hass.async_add_executor_job(plan)
                await self.hass.async_add_executor_job(_move_many, pairs)
            except (OSError, TrashError) as err:
                self.indexer.unignore_new(names)
                await self.store.call(
                    "journal_add",
                    [(user_id, "restore", f["trash_name"], None, None, 0, str(err)) for f in files],
                )
                if isinstance(err, TrashError):
                    raise
                raise TrashError("move_failed", err.strerror or str(err)) from err
            self._unignore_later(names, gone=False)
            ch = await self.store.call("mark_restored", ev["id"])
            await self.store.call(
                "journal_add",
                [
                    (user_id, "restore", f["orig_name"] or f["name"], src, dst, 1, None)
                    for f, (src, dst) in zip(files, pairs, strict=True)
                ],
            )
        _LOGGER.info("event %s restored (%d files)", key, len(files))
        await self.indexer.async_refresh_stats()
        self._emit(ch)
        return len(files)

    # ------------------------------------------------------------------ purge
    async def _purge_event(self, eid: int, user_id: str | None, action: str) -> int:
        files = await self.store.call("event_files_any", eid, "trashed")

        def delete() -> tuple[list[int], list[tuple]]:
            gone, journal = [], []
            for f in files:
                path = os.path.join(self.trash_dir, f["trash_name"] or "")
                if not f["trash_name"] or not _real_inside(self.trash_dir, path):
                    journal.append((user_id, action, f["name"], path, None, 0, "outside trash"))
                    continue
                try:
                    if os.path.isfile(path) and not os.path.islink(path):
                        os.remove(path)
                    gone.append(f["id"])
                    journal.append(
                        (user_id, action, f["orig_name"] or f["name"], path, None, 1, None)
                    )
                except OSError as err:
                    journal.append((user_id, action, f["name"], path, None, 0, err.strerror))
            return gone, journal

        gone, journal = await self.hass.async_add_executor_job(delete)
        await self.store.call("journal_add", journal)
        await self.store.call("forget_trashed", eid, gone)
        if self.cache:
            await self.cache.async_forget_files(gone)
        await self.indexer.async_refresh_stats()
        return len(gone)

    async def async_purge(
        self, key: str | None, user_id: str | None, *, everything: bool = False
    ) -> int:
        self._need_enabled()
        async with self.indexer.lock:
            if everything:
                total, seen = 0, set()
                while rows := [
                    r
                    for r in await self.store.call("trashed_events", 10_000)
                    if r["id"] not in seen
                ]:
                    for r in rows:
                        seen.add(r["id"])  # an undeletable file can't make this loop forever
                        total += await self._purge_event(r["id"], user_id, "purge")
                return total
            ev = await self.store.call("event_any_state", key)
            if ev is None or ev["state"] != "trashed":
                raise TrashError("event_not_found")
            return await self._purge_event(ev["id"], user_id, "purge")

    async def async_auto_purge(self, now: float | None = None) -> int:
        """Daily: purge events trashed more than `retention_days` ago (SPEC Â§4.7)."""
        if not self.enabled or self.retention_days <= 0:
            return 0
        now = now if now is not None else time.time()
        newest = await self.store.call("newest_trashed_at")
        if newest and now < newest:
            _LOGGER.warning("clock looks wrong (now is before the newest deletion): purge skipped")
            return 0
        cutoff = int(now - self.retention_days * 86400)
        total = 0
        async with self.indexer.lock:
            while total < PURGE_MAX_FILES:
                rows = await self.store.call("due_for_purge", cutoff, 100)
                if not rows:
                    break
                for r in rows:
                    total += await self._purge_event(r["id"], None, "auto_purge")
                    if total >= PURGE_MAX_FILES:
                        break
                await asyncio.sleep(0)
        if total:
            _LOGGER.info("trash: %d files older than %d days deleted", total, self.retention_days)
        return total
