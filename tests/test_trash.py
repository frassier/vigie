"""Trash: delete, restore, purge, and the safety rules (ROADMAP 1.7, SPEC §4.7, P16)."""

from __future__ import annotations

import builtins
import errno
import os
import shutil
import time
from pathlib import Path

import pytest
from homeassistant.helpers import issue_registry as ir

from custom_components.vigie import trash as trash_mod
from custom_components.vigie.const import CONF_TRASH_DIR
from custom_components.vigie.db import event_key

from .conftest import put, setup

CLIP = "Garage_00_20261213100000_cour_person.mp4"
S1 = "Garage_00_20261213100001_cour_person.jpg"
S2 = "Garage_00_20261213100002_cour_cat.jpg"
OTHER = "Terrasse_00_20261213110000_terrasse_cat.mp4"
KEY = event_key(CLIP)


async def call(ws, **msg):
    await ws.send_json_auto_id(msg)
    return await ws.receive_json()


@pytest.fixture
async def loaded(hass, entry, media):
    put(media, CLIP, S1, S2, OTHER)
    await setup(hass, entry)
    return entry


def ls(p: Path) -> set[str]:
    return set(os.listdir(p)) if p.exists() else set()


async def test_delete_restore_roundtrip(hass, loaded, media, hass_ws_client):
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/delete", key=KEY)
    assert r["success"] and r["result"] == {"trashed": 3}
    assert ls(media["sorted"]) == {OTHER}
    assert ls(media["trash"]) >= {CLIP, S1, S2}
    r = await call(ws, type="vigie/events", limit=10)
    assert [e["location"] for e in r["result"]["events"]] == ["terrasse"]
    r = await call(ws, type="vigie/trash")
    [t] = r["result"]["events"]
    assert t["key"] == KEY and t["types"] == ["person", "cat"]
    assert t["purge_at"] - t["trashed_at"] == 30 * 86400
    assert hass.states.get("sensor.vigie_index").attributes["trash_count"] == 1
    # undo
    r = await call(ws, type="vigie/restore", key=KEY)
    assert r["success"] and r["result"] == {"restored": 3}
    assert ls(media["sorted"]) == {CLIP, S1, S2, OTHER}
    assert not (ls(media["trash"]) & {CLIP, S1, S2})
    r = await call(ws, type="vigie/events", limit=10)
    keys = [e["key"] for e in r["result"]["events"]]
    assert KEY in keys and len(keys) == 2
    ev = next(e for e in r["result"]["events"] if e["key"] == KEY)
    assert len(ev["thumbs"]) == 2  # stills still attached
    journal = loaded.runtime_data.store.db.journal_last(10)
    assert [j["action"] for j in journal].count("delete") == 3
    assert all(j["ok"] for j in journal)


async def test_viewer_cannot_delete(hass, loaded, hass_ws_client, media):
    user = await hass.auth.async_create_user("Viewer", group_ids=["system-users"])
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/")
    ws = await hass_ws_client(hass, hass.auth.async_create_access_token(refresh))
    for t in ("vigie/delete", "vigie/restore", "vigie/purge"):
        r = await call(ws, type=t, key=KEY)
        assert r["error"]["code"] == "unauthorized", t
    r = await call(ws, type="vigie/trash")
    assert r["error"]["code"] == "unauthorized"
    assert ls(media["sorted"]) == {CLIP, S1, S2, OTHER}


async def test_restore_refuses_on_name_clash(hass, loaded, media, hass_ws_client):
    ws = await hass_ws_client(hass)
    await call(ws, type="vigie/delete", key=KEY)
    (media["sorted"] / CLIP).write_bytes(b"a new recording with the same name")
    await loaded.runtime_data.indexer.async_full_scan()
    # the new file took the old event's key; the trashed event stepped aside to a new one
    r = await call(ws, type="vigie/trash")
    [trashed] = r["result"]["events"]
    assert trashed["key"] != KEY and trashed["key"].startswith(KEY)
    r = await call(ws, type="vigie/restore", key=trashed["key"])
    assert not r["success"] and r["error"]["translation_key"] == "restore_conflict"
    assert (media["sorted"] / CLIP).read_bytes() == b"a new recording with the same name"
    assert ls(media["trash"]) >= {CLIP, S1, S2}  # nothing moved, nothing lost
    r = await call(ws, type="vigie/trash")
    assert [e["key"] for e in r["result"]["events"]] == [trashed["key"]]  # restorable later
    # once the clash is gone, the restore works
    (media["sorted"] / CLIP).unlink()
    await loaded.runtime_data.indexer.async_full_scan()
    r = await call(ws, type="vigie/restore", key=trashed["key"])
    assert r["success"] and ls(media["sorted"]) >= {CLIP, S1, S2}


async def test_trash_never_overwrites_and_purge_ignores_unknown(hass, loaded, media, hass_ws_client):
    media["trash"].mkdir(parents=True, exist_ok=True)
    (media["trash"] / CLIP).write_bytes(b"not ours")
    (media["trash"] / "notes.txt").write_text("user file")
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/delete", key=KEY)
    assert r["success"]
    assert (media["trash"] / CLIP).read_bytes() == b"not ours"
    assert (media["trash"] / "Garage_00_20261213100000_cour_person (2).mp4").exists()
    r = await call(ws, type="vigie/purge", all=True)
    assert r["success"] and r["result"] == {"deleted": 3}
    assert ls(media["trash"]) == {CLIP, "notes.txt"}  # only our files were deleted


async def test_cross_device_move_copies_then_removes(hass, loaded, media, hass_ws_client, monkeypatch):
    real_rename = os.rename

    def rename(src, dst, *a, **k):
        if str(media["sorted"]) in str(src) and str(media["trash"]) in str(dst):
            raise OSError(errno.EXDEV, "Invalid cross-device link")
        return real_rename(src, dst, *a, **k)

    monkeypatch.setattr(trash_mod.os, "rename", rename)
    data = (media["sorted"] / CLIP).read_bytes()
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/delete", key=KEY)
    assert r["success"]
    assert (media["trash"] / CLIP).read_bytes() == data
    assert not (media["sorted"] / CLIP).exists()
    assert not [n for n in ls(media["trash"]) if n.endswith(".vigie-tmp")]


async def test_failed_copy_keeps_the_source(hass, loaded, media, hass_ws_client, monkeypatch):
    monkeypatch.setattr(trash_mod.os, "rename",
                        lambda *a, **k: (_ for _ in ()).throw(OSError(errno.EXDEV, "xdev")))

    def broken_copy(src, dst, *a, **k):
        Path(dst).write_bytes(b"half")
        raise OSError(errno.ENOSPC, "No space left on device")

    monkeypatch.setattr(trash_mod.shutil, "copyfile", broken_copy)
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/delete", key=KEY)
    assert not r["success"] and r["error"]["translation_key"] == "move_failed"
    assert ls(media["sorted"]) == {CLIP, S1, S2, OTHER}
    assert not [n for n in ls(media["trash"]) if not n.startswith(".")]
    r = await call(ws, type="vigie/events", limit=10)
    assert KEY in [e["key"] for e in r["result"]["events"]]
    assert loaded.runtime_data.store.db.journal_last(1)[0]["ok"] == 0


async def test_partial_failure_rolls_back(hass, loaded, media, hass_ws_client, monkeypatch):
    real = trash_mod.move_file
    calls = {"n": 0}

    def flaky(src, dst):
        calls["n"] += 1
        if calls["n"] == 2:  # the second file of the event fails
            raise OSError(errno.EIO, "I/O error")
        return real(src, dst)

    monkeypatch.setattr(trash_mod, "move_file", flaky)
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/delete", key=KEY)
    assert not r["success"]
    assert ls(media["sorted"]) == {CLIP, S1, S2, OTHER}  # the first file came back


async def test_auto_purge_rules(hass, loaded, media):
    rt = loaded.runtime_data
    await rt.trash.async_delete(KEY, None)
    trashed_at = rt.store.db.newest_trashed_at()
    assert await rt.trash.async_auto_purge(now=trashed_at + 29 * 86400) == 0
    assert await rt.trash.async_auto_purge(now=trashed_at - 3600) == 0  # clock went backwards
    assert ls(media["trash"]) >= {CLIP, S1, S2}
    rt.trash.retention_days = 0  # "never"
    assert await rt.trash.async_auto_purge(now=trashed_at + 999 * 86400) == 0
    rt.trash.retention_days = 30
    assert await rt.trash.async_auto_purge(now=trashed_at + 31 * 86400) == 3
    assert not (ls(media["trash"]) & {CLIP, S1, S2})
    assert rt.store.db.trash_count() == 0


async def test_trash_inside_media_disables_delete(hass, entry, media, hass_ws_client):
    hass.config_entries.async_update_entry(
        entry, data={**entry.data, CONF_TRASH_DIR: str(media["sorted"] / "trash")})
    put(media, CLIP)
    await setup(hass, entry)
    assert ir.async_get(hass).async_get_issue("vigie", "trash_unavailable")
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/config")
    assert r["result"]["can_delete"] is False
    assert r["result"]["trash_problem"] == "trash_inside_media"
    r = await call(ws, type="vigie/delete", key=KEY)
    assert r["error"]["translation_key"] == "trash_unavailable"
    assert ls(media["sorted"]) == {CLIP}


async def test_no_writes_into_recordings_except_trash_moves(hass, entry, media, hass_ws_client,
                                                            hass_client, monkeypatch):
    """P16: a file-system spy over scan, thumbnails, posters, delete, restore and purge."""
    sorted_dir = os.path.realpath(media["sorted"])
    trash_dir = os.path.realpath(media["trash"])
    ops: list[tuple[str, str, str | None]] = []

    def inside(p, root):
        return os.path.realpath(os.fspath(p)).startswith(root + os.sep)

    def spy(name, fn, two=False):
        def wrapper(*a, **k):
            ops.append((name, os.fspath(a[0]), os.fspath(a[1]) if two and len(a) > 1 else None))
            return fn(*a, **k)
        return wrapper

    for mod in (os,):
        for n in ("remove", "unlink", "rmdir"):
            monkeypatch.setattr(mod, n, spy(n, getattr(mod, n)))
        for n in ("rename", "replace"):
            monkeypatch.setattr(mod, n, spy(n, getattr(mod, n), two=True))
    for n in ("copyfile", "copy", "copy2", "move"):
        monkeypatch.setattr(shutil, n, spy(n, getattr(shutil, n), two=True))
    real_open = builtins.open

    def open_spy(file, mode="r", *a, **k):
        if isinstance(file, (str, os.PathLike)) and any(c in mode for c in "wax+"):
            ops.append(("open-" + mode, os.fspath(file), None))
        return real_open(file, mode, *a, **k)

    monkeypatch.setattr(builtins, "open", open_spy)

    put(media, CLIP, S1, S2, OTHER)
    ops.clear()  # the test's own setup copies don't count
    await setup(hass, entry)
    rt = entry.runtime_data
    c = await hass_client()
    sid = rt.store.db.conn.execute("SELECT id FROM files WHERE kind='still'").fetchone()[0]
    await (await c.get(f"/api/vigie/still/{sid}?width=320")).read()
    other_key = event_key(OTHER)
    await (await c.get(f"/api/vigie/poster/{other_key}?width=320")).read()
    ws = await hass_ws_client(hass)
    assert (await call(ws, type="vigie/delete", key=KEY))["success"]
    assert (await call(ws, type="vigie/restore", key=KEY))["success"]
    assert (await call(ws, type="vigie/delete", key=KEY))["success"]
    assert (await call(ws, type="vigie/purge", key=KEY))["success"]
    await rt.indexer.async_full_scan()

    touching = [o for o in ops if inside(o[1], sorted_dir) or (o[2] and inside(o[2], sorted_dir))]
    assert touching, "the spy saw nothing: test is broken"
    for op, src, dst in touching:
        allowed = op == "rename" and dst and (
            (inside(src, sorted_dir) and inside(dst, trash_dir))     # delete
            or (inside(src, trash_dir) and inside(dst, sorted_dir))  # restore
        )
        assert allowed, f"forbidden write into the recordings folder: {op} {src} -> {dst}"
    assert ls(media["sorted"]) == {OTHER}  # the purged event is gone, the other untouched
    assert time.time()  # keep `time` used
