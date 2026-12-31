"""SQLite index (SPEC §3.2-3.3, §4.4). Blocking: every method runs on the DB thread only.

The DB thread is a single-thread executor owned by the integration (see store.py), which
serializes all access: no locks, and SQLite never runs on the event loop.
"""

from __future__ import annotations

import hashlib
import json
import sqlite3
import time
from collections.abc import Iterable
from dataclasses import dataclass, field

from .names import FLAG_NO_TAGS, FLAG_PROBE_FAILED, MOTION_BIT, Parsed

SCHEMA_VERSION = 1
MATCH_MARGIN = 5  # seconds around a clip's [start, end] where a still still belongs to it

_SCHEMA = """
CREATE TABLE IF NOT EXISTS files(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, camera TEXT NOT NULL,
  location TEXT NOT NULL, ts INTEGER NOT NULL, day TEXT NOT NULL, types INTEGER NOT NULL,
  extra_tags TEXT, size INTEGER, mtime_ns INTEGER, duration REAL, width INTEGER, height INTEGER,
  codec TEXT, codec_tag TEXT, moov_first INTEGER, probed INTEGER NOT NULL DEFAULT 0,
  flags INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'active', trashed_at INTEGER,
  trash_name TEXT, event_id INTEGER, orig_name TEXT);
CREATE TABLE IF NOT EXISTS events(
  id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, clip_id INTEGER, camera TEXT NOT NULL,
  location TEXT NOT NULL, ts INTEGER NOT NULL, end_ts INTEGER NOT NULL, day TEXT NOT NULL,
  types INTEGER NOT NULL, still_count INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT 'active');
CREATE TABLE IF NOT EXISTS cache(
  file_id INTEGER NOT NULL, variant TEXT NOT NULL, path TEXT NOT NULL, bytes INTEGER NOT NULL,
  last_used INTEGER NOT NULL, PRIMARY KEY(file_id, variant));
CREATE TABLE IF NOT EXISTS skipped(name TEXT PRIMARY KEY, reason TEXT NOT NULL, seen_at INTEGER);
CREATE TABLE IF NOT EXISTS journal(
  id INTEGER PRIMARY KEY, at INTEGER NOT NULL, user_id TEXT, action TEXT NOT NULL, file TEXT,
  src TEXT, dst TEXT, ok INTEGER NOT NULL, error TEXT);
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS detections(
  file_id INTEGER PRIMARY KEY, model TEXT NOT NULL, at INTEGER NOT NULL, ms INTEGER,
  boxes TEXT, crop TEXT, error TEXT, w INTEGER, h INTEGER, crop_rev INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS alarms(
  id INTEGER PRIMARY KEY, entity_id TEXT NOT NULL, ts INTEGER NOT NULL, day TEXT NOT NULL,
  state TEXT NOT NULL, who TEXT);
CREATE TABLE IF NOT EXISTS descriptions(
  key TEXT PRIMARY KEY, at INTEGER NOT NULL, text TEXT, error TEXT);
CREATE INDEX IF NOT EXISTS al_ts ON alarms(ts);
CREATE INDEX IF NOT EXISTS de_at ON descriptions(at);
CREATE INDEX IF NOT EXISTS ev_feed ON events(state, ts DESC, id DESC);
CREATE INDEX IF NOT EXISTS ev_day ON events(state, day);
CREATE INDEX IF NOT EXISTS ev_loc ON events(state, location, ts DESC);
CREATE INDEX IF NOT EXISTS ev_cam ON events(camera, ts);
CREATE INDEX IF NOT EXISTS f_event ON files(event_id);
CREATE INDEX IF NOT EXISTS f_match ON files(camera, kind, ts);
CREATE INDEX IF NOT EXISTS f_probe ON files(kind, probed, ts DESC);
"""


@dataclass(frozen=True)
class Filters:
    locations: tuple[str, ...] = ()
    cameras: tuple[str, ...] = ()
    types: int = 0  # bitmask; any-of
    day_from: str | None = None
    day_to: str | None = None
    alarm: bool = False  # the "Alarme" filter is ticked

    @property
    def alarms(self) -> bool:
        """Alarm changes belong to the house, not to a camera or a detection: they show when
        nothing is filtered, or when asked for."""
        return self.alarm or not (self.types or self.locations or self.cameras)

    def matches(self, ev: dict) -> bool:
        if ev.get("state", "active") != "active":
            return False
        if self.locations and ev["location"] not in self.locations:
            return False
        if self.cameras and ev["camera"] not in self.cameras:
            return False
        if (self.types or self.alarm) and not ev["types"] & self.types:
            return False
        if self.day_from and ev["day"] < self.day_from:
            return False
        return not (self.day_to and ev["day"] > self.day_to)


def event_key(anchor_name: str) -> str:
    return hashlib.sha1(anchor_name.encode()).hexdigest()[:16]


@dataclass
class Changes:
    """Event ids touched by an operation, for subscriber pushes."""

    added: set[int] = field(default_factory=set)
    updated: set[int] = field(default_factory=set)
    removed: set[str] = field(default_factory=set)  # keys (rows are gone)

    def merge(self, other: Changes) -> None:
        self.added |= other.added
        self.updated |= other.updated - other.added
        self.removed |= other.removed

    def normalize(self) -> Changes:
        self.updated -= self.added
        return self

    def __bool__(self) -> bool:
        return bool(self.added or self.updated or self.removed)


class VigieDB:
    def __init__(self, path: str, default_window: int = 60) -> None:
        self.path = path
        self.default_window = default_window
        self.conn = sqlite3.connect(path, isolation_level=None, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        c = self.conn
        c.execute("PRAGMA journal_mode=WAL")
        c.execute("PRAGMA synchronous=NORMAL")
        c.execute("PRAGMA temp_store=MEMORY")
        c.execute("PRAGMA cache_size=-16000")
        c.executescript(_SCHEMA)
        cols = {r[1] for r in c.execute("PRAGMA table_info(files)")}
        if "orig_name" not in cols:  # dev DBs created before the column existed
            c.execute("ALTER TABLE files ADD COLUMN orig_name TEXT")
        dcols = {r[1] for r in c.execute("PRAGMA table_info(detections)")}
        for col, decl in (
            ("w", "INTEGER"),
            ("h", "INTEGER"),
            ("crop_rev", "INTEGER NOT NULL DEFAULT 1"),
        ):
            if col not in dcols:  # 0.2.0 databases: crops made with rev 1, no image size
                c.execute(f"ALTER TABLE detections ADD COLUMN {col} {decl}")
        if self.meta("schema_version") is None:
            self.set_meta("schema_version", str(SCHEMA_VERSION))

    def close(self) -> None:
        self.conn.close()

    # ------------------------------------------------------------------ meta
    def meta(self, key: str) -> str | None:
        row = self.conn.execute("SELECT value FROM meta WHERE key=?", (key,)).fetchone()
        return row[0] if row else None

    def set_meta(self, key: str, value: str) -> None:
        self.conn.execute("INSERT OR REPLACE INTO meta(key, value) VALUES(?, ?)", (key, value))

    # ------------------------------------------------------------------ scan support
    def known_files(self) -> dict[str, tuple[int | None, int | None]]:
        """name -> (size, mtime_ns) for active files."""
        return {
            r[0]: (r[1], r[2])
            for r in self.conn.execute(
                "SELECT name, size, mtime_ns FROM files WHERE state='active'"
            )
        }

    def known_files_chunk(self, after_id: int, limit: int) -> list[tuple[int, str, int, int]]:
        """(id, name, size, mtime_ns) of active files with id > after_id, in id order."""
        return self.conn.execute(
            "SELECT id, name, size, mtime_ns FROM files WHERE state='active' AND id > ?"
            " ORDER BY id LIMIT ?",
            (after_id, limit),
        ).fetchall()

    def skipped_names(self) -> set[str]:
        return {r[0] for r in self.conn.execute("SELECT name FROM skipped")}

    def record_skipped(self, items: Iterable[tuple[str, str]]) -> None:
        now = int(time.time())
        self.conn.executemany(
            "INSERT OR REPLACE INTO skipped(name, reason, seen_at) VALUES(?, ?, ?)",
            [(n, r, now) for n, r in items],
        )

    def forget_skipped(self, names: Iterable[str]) -> None:
        self.conn.executemany("DELETE FROM skipped WHERE name=?", [(n,) for n in names])

    # ------------------------------------------------------------------ insert / update
    def add_files(self, items: list[tuple[Parsed, int, int]]) -> Changes:
        """Insert or refresh (parsed, size, mtime_ns) items in one transaction.

        Clips are placed before stills so a batch keeps clips and their stills together.
        """
        ch = Changes()
        items = sorted(items, key=lambda it: (it[0].kind != "clip", -it[0].ts))
        c = self.conn
        c.execute("BEGIN")
        try:
            for p, size, mtime_ns in items:
                row = c.execute(
                    "SELECT id, state, event_id FROM files WHERE name=?", (p.name,)
                ).fetchone()
                if row and row["state"] == "active":
                    c.execute(
                        "UPDATE files SET size=?, mtime_ns=?, probed=0 WHERE id=?",
                        (size, mtime_ns, row["id"]),
                    )
                    continue
                if row and row["state"] == "trashed":
                    # A new file took the name of one in the trash: keep the trashed record
                    # (purge/restore need it) under a side name; restore uses orig_name.
                    c.execute(
                        "UPDATE files SET name = name || ' [trashed ' || id || ']' WHERE id=?",
                        (row["id"],),
                    )
                    row = None
                if row:  # was gone: start fresh
                    self._detach_file(row["id"], ch)
                    c.execute("DELETE FROM files WHERE id=?", (row["id"],))
                cur = c.execute(
                    "INSERT INTO files(name, kind, camera, location, ts, day, types, extra_tags,"
                    " size, mtime_ns, flags) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                    (
                        p.name,
                        p.kind,
                        p.camera,
                        p.location,
                        p.ts,
                        p.day,
                        p.types,
                        json.dumps(p.extra_tags) if p.extra_tags else None,
                        size,
                        mtime_ns,
                        p.flags,
                    ),
                )
                fid = cur.lastrowid
                if p.kind == "clip":
                    self._place_clip(fid, ch)
                else:
                    self._place_still(fid, ch)
            c.execute("COMMIT")
        except BaseException:
            c.execute("ROLLBACK")
            raise
        return ch.normalize()

    def mark_gone(self, names: Iterable[str]) -> Changes:
        ch = Changes()
        c = self.conn
        c.execute("BEGIN")
        try:
            for name in names:
                row = c.execute(
                    "SELECT id FROM files WHERE name=? AND state='active'", (name,)
                ).fetchone()
                if row:
                    self._detach_file(row["id"], ch)
                    c.execute(
                        "UPDATE files SET state='gone', event_id=NULL WHERE id=?", (row["id"],)
                    )
            c.execute("COMMIT")
        except BaseException:
            c.execute("ROLLBACK")
            raise
        return ch.normalize()

    # ------------------------------------------------------------------ probe pass
    def pending_probe(self, limit: int) -> list[tuple[int, str]]:
        return [
            (r[0], r[1])
            for r in self.conn.execute(
                "SELECT id, name FROM files WHERE kind='clip' AND state='active' AND probed=0"
                " ORDER BY ts DESC LIMIT ?",
                (limit,),
            )
        ]

    def count_pending_probe(self) -> int:
        return self.conn.execute(
            "SELECT COUNT(*) FROM files WHERE kind='clip' AND state='active' AND probed=0"
        ).fetchone()[0]

    def set_probe_results(self, results: list[tuple[int, dict | None]]) -> Changes:
        """results: (file_id, info dict or None if the probe failed)."""
        ch = Changes()
        c = self.conn
        c.execute("BEGIN")
        try:
            for fid, info in results:
                if info is None:
                    c.execute(
                        "UPDATE files SET probed=1, flags=flags|? WHERE id=?",
                        (FLAG_PROBE_FAILED, fid),
                    )
                    continue
                c.execute(
                    "UPDATE files SET probed=1, duration=?, width=?, height=?, codec=?, codec_tag=?,"
                    " moov_first=? WHERE id=?",
                    (
                        info["duration"],
                        info["width"],
                        info["height"],
                        info["codec"],
                        info["codec_tag"],
                        int(info["moov_first"]),
                        fid,
                    ),
                )
                ev = c.execute(
                    "SELECT e.id, e.end_ts, e.ts, e.camera FROM events e JOIN files f ON f.event_id=e.id"
                    " WHERE f.id=? AND e.clip_id=f.id",
                    (fid,),
                ).fetchone()
                if ev and info["duration"]:
                    new_end = ev["ts"] + max(1, round(info["duration"]))
                    if new_end != ev["end_ts"]:
                        c.execute("UPDATE events SET end_ts=? WHERE id=?", (new_end, ev["id"]))
                        # re-match only if a still of this camera is anywhere near the old/new window
                        near = c.execute(
                            "SELECT 1 FROM files WHERE camera=? AND kind='still' AND state='active'"
                            " AND ts BETWEEN ? AND ? LIMIT 1",
                            (
                                ev["camera"],
                                ev["ts"] - MATCH_MARGIN,
                                max(new_end, ev["end_ts"]) + MATCH_MARGIN,
                            ),
                        ).fetchone()
                        if near:
                            self._rebalance_clip_window(ev["id"], fid, ch)
                    ch.updated.add(ev["id"])
            c.execute("COMMIT")
        except BaseException:
            c.execute("ROLLBACK")
            raise
        return ch.normalize()

    # ------------------------------------------------------------------ matching internals
    def _file(self, fid: int) -> sqlite3.Row:
        return self.conn.execute("SELECT * FROM files WHERE id=?", (fid,)).fetchone()

    def _best_clip_event(self, camera: str, ts: int) -> int | None:
        """Event of the clip of `camera` whose window covers ts; latest start <= ts wins."""
        m = MATCH_MARGIN
        rows = self.conn.execute(
            "SELECT e.id, e.ts FROM events e WHERE e.state='active' AND e.clip_id IS NOT NULL"
            " AND e.camera=? AND e.ts BETWEEN ? AND ? AND e.end_ts + ? >= ?",
            (camera, ts - 86_400, ts + m, m, ts),
        ).fetchall()
        if not rows:
            return None
        before = [r for r in rows if r["ts"] <= ts]
        if before:
            return max(before, key=lambda r: (r["ts"], r["id"]))["id"]
        return min(rows, key=lambda r: (r["ts"] - ts, r["id"]))["id"]

    def _free_key(self, key: str) -> str:
        """A trashed event holding this key (its name was reused) steps aside."""
        row = self.conn.execute("SELECT id, state FROM events WHERE key=?", (key,)).fetchone()
        if row and row["state"] == "trashed":
            self.conn.execute(
                "UPDATE events SET key=? WHERE id=?", (f"{key}t{row['id']:x}", row["id"])
            )
        return key

    def _place_clip(self, fid: int, ch: Changes) -> None:
        f = self._file(fid)
        end = f["ts"] + (round(f["duration"]) if f["duration"] else self.default_window)
        cur = self.conn.execute(
            "INSERT INTO events(key, clip_id, camera, location, ts, end_ts, day, types)"
            " VALUES(?,?,?,?,?,?,?,?)",
            (
                self._free_key(event_key(f["name"])),
                fid,
                f["camera"],
                f["location"],
                f["ts"],
                end,
                f["day"],
                f["types"],
            ),
        )
        eid = cur.lastrowid
        self.conn.execute("UPDATE files SET event_id=? WHERE id=?", (eid, fid))
        ch.added.add(eid)
        self._capture_stills(eid, ch)

    def _capture_stills(self, eid: int, ch: Changes) -> None:
        """Pull in stills inside this clip's window for which this clip is now the best match."""
        ev = self.conn.execute("SELECT * FROM events WHERE id=?", (eid,)).fetchone()
        m = MATCH_MARGIN
        stills = self.conn.execute(
            "SELECT id, ts, event_id FROM files WHERE camera=? AND kind='still' AND state='active'"
            " AND ts BETWEEN ? AND ?",
            (ev["camera"], ev["ts"] - m, ev["end_ts"] + m),
        ).fetchall()
        for s in stills:
            if s["event_id"] == eid:
                continue
            if self._best_clip_event(ev["camera"], s["ts"]) == eid:
                self._move_file(s["id"], s["event_id"], eid, ch)

    def _rebalance_clip_window(self, eid: int, clip_fid: int, ch: Changes) -> None:
        ev = self.conn.execute("SELECT * FROM events WHERE id=?", (eid,)).fetchone()
        for s in self.conn.execute(
            "SELECT id, ts FROM files WHERE event_id=? AND kind='still'", (eid,)
        ).fetchall():
            best = self._best_clip_event(ev["camera"], s["ts"])
            if best != eid:
                self._move_file(s["id"], eid, None, ch)
                self._place_still(s["id"], ch)
        self._capture_stills(eid, ch)

    def _place_still(self, fid: int, ch: Changes) -> None:
        f = self._file(fid)
        target = self._best_clip_event(f["camera"], f["ts"])
        if target is None:
            # join a nearby still-only event of the same camera, else start one
            m = MATCH_MARGIN
            row = self.conn.execute(
                "SELECT id FROM events WHERE state='active' AND clip_id IS NULL AND camera=?"
                " AND ts - ? <= ? AND end_ts + ? >= ? ORDER BY ts DESC LIMIT 1",
                (f["camera"], m, f["ts"], m, f["ts"]),
            ).fetchone()
            if row:
                target = row["id"]
            else:
                cur = self.conn.execute(
                    "INSERT INTO events(key, clip_id, camera, location, ts, end_ts, day, types)"
                    " VALUES(?,?,?,?,?,?,?,?)",
                    (
                        self._free_key(event_key(f["name"])),
                        None,
                        f["camera"],
                        f["location"],
                        f["ts"],
                        f["ts"] + self.default_window,
                        f["day"],
                        f["types"],
                    ),
                )
                target = cur.lastrowid
                ch.added.add(target)
        self._move_file(fid, f["event_id"], target, ch)

    def _move_file(self, fid: int, old: int | None, new: int | None, ch: Changes) -> None:
        self.conn.execute("UPDATE files SET event_id=? WHERE id=?", (new, fid))
        if new is not None:
            self._recompute(new, ch)
        if old is not None and old != new:
            self._recompute(old, ch)

    def _detach_file(self, fid: int, ch: Changes) -> None:
        f = self._file(fid)
        eid = f["event_id"]
        if eid is None:
            return
        self.conn.execute("UPDATE files SET event_id=NULL WHERE id=?", (fid,))
        ev = self.conn.execute("SELECT clip_id FROM events WHERE id=?", (eid,)).fetchone()
        if ev and ev["clip_id"] == fid:
            # the clip left: its stills go back to matching (another clip or still-only)
            self.conn.execute("UPDATE events SET clip_id=NULL WHERE id=?", (eid,))
            stills = self.conn.execute(
                "SELECT id FROM files WHERE event_id=? AND kind='still'", (eid,)
            ).fetchall()
            self._delete_event(eid, ch)
            for s in stills:
                self.conn.execute("UPDATE files SET event_id=NULL WHERE id=?", (s["id"],))
                self._place_still(s["id"], ch)
        else:
            self._recompute(eid, ch)

    def _delete_event(self, eid: int, ch: Changes) -> None:
        row = self.conn.execute("SELECT key FROM events WHERE id=?", (eid,)).fetchone()
        self.conn.execute("DELETE FROM events WHERE id=?", (eid,))
        ch.added.discard(eid)
        ch.updated.discard(eid)
        if row:
            ch.removed.add(row["key"])

    def _recompute(self, eid: int, ch: Changes) -> None:
        ev = self.conn.execute("SELECT * FROM events WHERE id=?", (eid,)).fetchone()
        if ev is None:
            return
        rows = self.conn.execute(
            "SELECT kind, types, flags, ts FROM files WHERE event_id=? AND state='active'", (eid,)
        ).fetchall()
        if not rows:
            self._delete_event(eid, ch)
            return
        # A file with no type tags only means "motion" when nothing in the event says more:
        # a raw camera JPEG (Garage_00_<ts>.jpg) must not turn "Personne" into "Personne, Mouvement".
        types = 0
        for r in rows:
            if not r["flags"] & FLAG_NO_TAGS:
                types |= r["types"]
        if types == 0:
            types = MOTION_BIT
        stills = sum(1 for r in rows if r["kind"] == "still")
        if ev["clip_id"] is None:  # still-only: span its stills
            ts = min(r["ts"] for r in rows)
            end = max(max(r["ts"] for r in rows), ts + self.default_window)
            self.conn.execute(
                "UPDATE events SET types=?, still_count=?, ts=?, end_ts=? WHERE id=?",
                (types, stills, ts, end, eid),
            )
        else:
            self.conn.execute(
                "UPDATE events SET types=?, still_count=? WHERE id=?", (types, stills, eid)
            )
        if eid not in ch.added:
            ch.updated.add(eid)

    # ------------------------------------------------------------------ queries (SPEC §5.1)
    @staticmethod
    def _filters(f: Filters, alias: str = "") -> tuple[str, list]:
        a = f"{alias}." if alias else ""
        where, args = [f"{a}state='active'"], []
        if f.locations:
            where.append(f"{a}location IN ({','.join('?' * len(f.locations))})")
            args += list(f.locations)
        if f.cameras:
            where.append(f"{a}camera IN ({','.join('?' * len(f.cameras))})")
            args += list(f.cameras)
        if f.types:
            where.append(f"({a}types & ?) != 0")
            args.append(f.types)
        elif f.alarm:  # only the alarm
            where.append("0")
        if f.day_from:
            where.append(f"{a}day >= ?")
            args.append(f.day_from)
        if f.day_to:
            where.append(f"{a}day <= ?")
            args.append(f.day_to)
        return " AND ".join(where), args

    def list_events(
        self,
        f: Filters,
        limit: int,
        before: tuple[int, int] | None = None,
        after: tuple[int, int] | None = None,
    ) -> tuple[list[dict], bool]:
        """Newest first. `before`/`after` are (ts, id) keyset cursors. Returns (rows, has_more).

        Without a day range, events dated more than a day ahead (a camera clock problem) are left
        out of the feed; the calendar still counts them and a day filter shows them.
        """
        where, args = self._filters(f)
        if not f.day_from and not f.day_to:
            where += " AND ts <= ?"
            args.append(int(time.time()) + 86_400)
        order = "DESC"
        if before:
            where += " AND (ts < ? OR (ts = ? AND id < ?))"
            args += [before[0], before[0], before[1]]
        elif after:
            where += " AND (ts > ? OR (ts = ? AND id > ?))"
            args += [after[0], after[0], after[1]]
            order = "ASC"
        rows = self.conn.execute(
            f"SELECT * FROM events WHERE {where} ORDER BY ts {order}, id {order} LIMIT ?",
            (*args, limit + 1),
        ).fetchall()
        more = len(rows) > limit
        rows = [dict(r) for r in rows[:limit]]
        if order == "ASC":
            rows.reverse()
        return rows, more

    def events_by_ids(self, ids: list[int], f: Filters | None = None) -> list[dict]:
        if not ids:
            return []
        where, args = self._filters(f or Filters())
        q = ",".join("?" * len(ids))
        return [
            dict(r)
            for r in self.conn.execute(
                f"SELECT * FROM events WHERE id IN ({q}) AND {where} ORDER BY ts DESC, id DESC",
                (*ids, *args),
            )
        ]

    def events_by_keys(self, keys: list[str]) -> list[dict]:
        if not keys:
            return []
        q = ",".join("?" * len(keys))
        return [
            dict(r)
            for r in self.conn.execute(
                f"SELECT * FROM events WHERE key IN ({q}) AND state='active' ORDER BY ts DESC, id DESC",
                keys,
            )
        ]

    def event_by_key(self, key: str) -> dict | None:
        r = self.conn.execute(
            "SELECT * FROM events WHERE key=? AND state='active'", (key,)
        ).fetchone()
        return dict(r) if r else None

    def unknown_names(self, names: list[str]) -> set[str]:
        """Those never indexed before, in any state."""
        q = ",".join("?" * len(names))
        known = {
            r[0] for r in self.conn.execute(f"SELECT name FROM files WHERE name IN ({q})", names)
        }
        return set(names) - known

    def events_of_clips(self, names: list[str]) -> list[dict]:
        q = ",".join("?" * len(names))
        return [
            dict(r)
            for r in self.conn.execute(
                f"SELECT e.* FROM events e JOIN files f ON f.id = e.clip_id"
                f" WHERE f.name IN ({q}) AND e.state='active' ORDER BY e.ts, e.id",
                names,
            )
        ]

    def files_for_events(self, ids: list[int]) -> dict[int, list[dict]]:
        """event id -> its active files (clip first, then stills by time)."""
        out: dict[int, list[dict]] = {i: [] for i in ids}
        if not ids:
            return out
        q = ",".join("?" * len(ids))
        for r in self.conn.execute(
            f"SELECT id, name, kind, ts, types, size, duration, width, height, codec, codec_tag,"
            f" moov_first, flags, event_id,"
            # smart crop state per file: NULL = not analysed yet
            f" (SELECT CASE WHEN d.error IS NOT NULL THEN 'error'"
            f"  WHEN d.crop IS NOT NULL THEN 'crop' ELSE 'none' END"
            f"  FROM detections d WHERE d.file_id = files.id) AS detect"
            f" FROM files WHERE event_id IN ({q}) AND state='active'"
            f" ORDER BY kind, ts, id",
            ids,
        ):
            out[r["event_id"]].append(dict(r))
        return out

    def file_by_id(self, fid: int) -> dict | None:
        r = self.conn.execute("SELECT * FROM files WHERE id=?", (fid,)).fetchone()
        return dict(r) if r else None

    def day_counts(self, f: Filters) -> dict:
        where, args = self._filters(f)
        days = {
            r[0]: r[1]
            for r in self.conn.execute(
                f"SELECT day, COUNT(*) FROM events WHERE {where} GROUP BY day", args
            )
        }
        lo, hi = self.conn.execute(
            "SELECT MIN(day), MAX(day) FROM events WHERE state='active'"
        ).fetchone()
        return {"days": days, "first_day": lo, "last_day": hi}

    # ------------------------------------------------------------------ trash (SPEC §4.7)
    def event_any_state(self, key: str) -> dict | None:
        r = self.conn.execute("SELECT * FROM events WHERE key=?", (key,)).fetchone()
        return dict(r) if r else None

    def event_files_any(self, eid: int, state: str) -> list[dict]:
        return [
            dict(r)
            for r in self.conn.execute(
                "SELECT id, name, orig_name, kind, trash_name, trashed_at FROM files"
                " WHERE event_id=? AND state=? ORDER BY kind, ts, id",
                (eid, state),
            )
        ]

    def mark_trashed(self, eid: int, moves: list[tuple[int, str]], now: int) -> Changes:
        """Files moved to the trash: keep their rows (state 'trashed') for restore/purge."""
        ch = Changes()
        c = self.conn
        c.execute("BEGIN")
        try:
            for fid, trash_name in moves:
                c.execute(
                    "UPDATE files SET state='trashed', trashed_at=?, trash_name=?, orig_name=name"
                    " WHERE id=?",
                    (now, trash_name, fid),
                )
            key = c.execute("SELECT key FROM events WHERE id=?", (eid,)).fetchone()[0]
            c.execute("UPDATE events SET state='trashed' WHERE id=?", (eid,))
            ch.removed.add(key)
            c.execute("COMMIT")
        except BaseException:
            c.execute("ROLLBACK")
            raise
        return ch

    def mark_restored(self, eid: int) -> Changes:
        ch = Changes()
        c = self.conn
        c.execute("BEGIN")
        try:
            # a stale 'gone' row may still hold the name being restored
            c.execute(
                "DELETE FROM files WHERE state='gone' AND name IN"
                " (SELECT orig_name FROM files WHERE event_id=? AND state='trashed')",
                (eid,),
            )
            c.execute(
                "UPDATE files SET state='active', name=orig_name, trashed_at=NULL,"
                " trash_name=NULL, orig_name=NULL, probed=0 WHERE event_id=? AND state='trashed'",
                (eid,),
            )
            c.execute("UPDATE events SET state='active' WHERE id=?", (eid,))
            ch.added.add(eid)
            c.execute("COMMIT")
        except BaseException:
            c.execute("ROLLBACK")
            raise
        return ch

    def forget_trashed(self, eid: int, fids: list[int]) -> None:
        """Rows of permanently deleted files (and their event once empty)."""
        c = self.conn
        c.execute("BEGIN")
        try:
            c.executemany("DELETE FROM files WHERE id=? AND state='trashed'", [(f,) for f in fids])
            left = c.execute("SELECT COUNT(*) FROM files WHERE event_id=?", (eid,)).fetchone()[0]
            if not left:
                c.execute("DELETE FROM events WHERE id=? AND state='trashed'", (eid,))
            c.execute("COMMIT")
        except BaseException:
            c.execute("ROLLBACK")
            raise

    def trashed_events(self, limit: int, before: tuple[int, int] | None = None) -> list[dict]:
        """Trashed events, most recently deleted first; cursor = (trashed_at, id)."""
        q = (
            "SELECT e.*, MAX(f.trashed_at) AS trashed_at FROM events e"
            " JOIN files f ON f.event_id = e.id AND f.state='trashed'"
            " WHERE e.state='trashed' GROUP BY e.id"
        )
        args: list = []
        if before:
            q = f"SELECT * FROM ({q}) WHERE trashed_at < ? OR (trashed_at = ? AND id < ?)"
            args = [before[0], before[0], before[1]]
        else:
            q = f"SELECT * FROM ({q})"
        q += " ORDER BY trashed_at DESC, id DESC LIMIT ?"
        return [dict(r) for r in self.conn.execute(q, (*args, limit))]

    def trashed_files_of_events(self, ids: list[int]) -> dict[int, list[dict]]:
        out: dict[int, list[dict]] = {i: [] for i in ids}
        if not ids:
            return out
        q = ",".join("?" * len(ids))
        for r in self.conn.execute(
            f"SELECT id, name, kind, ts, types, size, duration, width, height, codec, codec_tag,"
            f" moov_first, flags, event_id, trash_name FROM files"
            f" WHERE event_id IN ({q}) AND state='trashed' ORDER BY kind, ts, id",
            ids,
        ):
            out[r["event_id"]].append(dict(r))
        return out

    def due_for_purge(self, cutoff: int, limit: int) -> list[dict]:
        """Trashed events whose newest trashed file is older than cutoff."""
        return [
            dict(r)
            for r in self.conn.execute(
                "SELECT e.id, e.key, MAX(f.trashed_at) AS trashed_at FROM events e"
                " JOIN files f ON f.event_id=e.id AND f.state='trashed'"
                " WHERE e.state='trashed' GROUP BY e.id HAVING MAX(f.trashed_at) < ?"
                " ORDER BY trashed_at LIMIT ?",
                (cutoff, limit),
            )
        ]

    def newest_trashed_at(self) -> int | None:
        return self.conn.execute(
            "SELECT MAX(trashed_at) FROM files WHERE state='trashed'"
        ).fetchone()[0]

    def trash_count(self) -> int:
        return self.conn.execute("SELECT COUNT(*) FROM events WHERE state='trashed'").fetchone()[0]

    def journal_add(self, rows: list[tuple]) -> None:
        """rows: (user_id, action, file, src, dst, ok, error)."""
        now = int(time.time())
        self.conn.executemany(
            "INSERT INTO journal(at, user_id, action, file, src, dst, ok, error)"
            " VALUES(?,?,?,?,?,?,?,?)",
            [(now, *r) for r in rows],
        )

    def journal_last(self, limit: int) -> list[dict]:
        return [
            dict(r)
            for r in self.conn.execute(
                "SELECT at, action, ok, error FROM journal ORDER BY id DESC LIMIT ?", (limit,)
            )
        ]

    # ------------------------------------------------------------------ cache table (SPEC §4.6)
    def cache_get(self, fid: int, variant: str) -> dict | None:
        r = self.conn.execute(
            "SELECT * FROM cache WHERE file_id=? AND variant=?", (fid, variant)
        ).fetchone()
        return dict(r) if r else None

    def cache_put(self, fid: int, variant: str, path: str, size: int) -> None:
        self.conn.execute(
            "INSERT OR REPLACE INTO cache(file_id, variant, path, bytes, last_used)"
            " VALUES(?,?,?,?,?)",
            (fid, variant, path, size, int(time.time())),
        )

    def cache_touch(self, items: list[tuple[int, str, int]]) -> None:
        self.conn.executemany(
            "UPDATE cache SET last_used=? WHERE file_id=? AND variant=?",
            [(t, fid, v) for fid, v, t in items],
        )

    def cache_drop(self, items: list[tuple[int, str]]) -> None:
        self.conn.executemany("DELETE FROM cache WHERE file_id=? AND variant=?", items)

    def cache_total(self) -> int:
        return self.conn.execute("SELECT COALESCE(SUM(bytes), 0) FROM cache").fetchone()[0]

    def cache_oldest(self, limit: int) -> list[dict]:
        return [
            dict(r)
            for r in self.conn.execute(
                "SELECT file_id, variant, path, bytes FROM cache ORDER BY last_used, file_id LIMIT ?",
                (limit,),
            )
        ]

    def cache_rows_for_files(self, fids: list[int]) -> list[dict]:
        if not fids:
            return []
        q = ",".join("?" * len(fids))
        return [
            dict(r)
            for r in self.conn.execute(
                f"SELECT file_id, variant, path FROM cache WHERE file_id IN ({q})", fids
            )
        ]

    def pending_posters(self, variant: str, limit: int, before_ts: int | None = None) -> list[dict]:
        """Clips of events without stills that have no poster yet, newest first, older than
        `before_ts` (a cursor: each backfill round continues where the last stopped instead of
        re-scanning past every done poster, which made the backfill quadratic)."""
        return [
            dict(r)
            for r in self.conn.execute(
                "SELECT f.id, f.name, f.duration, e.ts FROM events e JOIN files f ON f.id = e.clip_id"
                " WHERE e.state='active' AND e.ts < ? AND e.still_count=0 AND f.state='active'"
                " AND f.probed=1"
                " AND NOT EXISTS (SELECT 1 FROM cache c WHERE c.file_id=f.id AND c.variant=?)"
                " ORDER BY e.ts DESC LIMIT ?",
                (before_ts if before_ts is not None else 1 << 62, variant, limit),
            )
        ]

    def count_pending_posters(self, variant: str) -> int:
        return self.conn.execute(
            "SELECT COUNT(*) FROM events e JOIN files f ON f.id = e.clip_id"
            " WHERE e.state='active' AND e.still_count=0 AND f.state='active'"
            " AND NOT EXISTS (SELECT 1 FROM cache c WHERE c.file_id=f.id AND c.variant=?)",
            (variant,),
        ).fetchone()[0]

    # ------------------------------------------------------------------ detections (smart crops)
    _DETECT_PENDING = (
        # camera stills, and the posters of events that have no still
        "SELECT * FROM ("
        " SELECT f.id, f.name, f.ts, e.id AS event_id, e.types, 'still' AS src, NULL AS path"
        " FROM files f JOIN events e ON e.id = f.event_id"
        " WHERE f.kind='still' AND f.state='active' AND e.state='active'"
        " AND NOT EXISTS (SELECT 1 FROM detections d WHERE d.file_id=f.id AND d.model=:model)"
        " UNION ALL"
        " SELECT f.id, f.name, e.ts, e.id AS event_id, e.types, 'poster' AS src, c.path"
        " FROM events e JOIN files f ON f.id = e.clip_id"
        " JOIN cache c ON c.file_id = f.id AND c.variant = :poster"
        " WHERE e.state='active' AND e.still_count=0 AND f.state='active'"
        " AND NOT EXISTS (SELECT 1 FROM detections d WHERE d.file_id=f.id AND d.model=:model)"
        ") WHERE ts < :before"
    )

    def pending_detect(
        self, model: str, poster_variant: str, limit: int, before_ts: int | None = None
    ) -> list[dict]:
        """Images without a detection by `model`, newest first, older than the `before_ts` cursor."""
        return [
            dict(r)
            for r in self.conn.execute(
                self._DETECT_PENDING + " ORDER BY ts DESC LIMIT :limit",
                {
                    "model": model,
                    "poster": poster_variant,
                    "limit": limit,
                    "before": before_ts if before_ts is not None else 1 << 62,
                },
            )
        ]

    def count_pending_detect(self, model: str, poster_variant: str) -> int:
        return self.conn.execute(
            "SELECT COUNT(*) FROM (" + self._DETECT_PENDING + ")",
            {"model": model, "poster": poster_variant, "before": 1 << 62},
        ).fetchone()[0]

    def detect_put(self, rows: list[tuple]) -> None:
        """rows: (file_id, model, at, ms, boxes_json, crop_text, error, w, h, crop_rev)."""
        with self.conn:
            self.conn.executemany(
                "INSERT OR REPLACE INTO detections"
                "(file_id, model, at, ms, boxes, crop, error, w, h, crop_rev)"
                " VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                rows,
            )

    def recrop_candidates(self, rev: int, limit: int) -> list[dict]:
        """Detections whose crop was made with older crop rules (boxes kept: no re-detection)."""
        return [
            dict(r)
            for r in self.conn.execute(
                "SELECT d.file_id, d.boxes, d.crop, d.w, d.h, f.kind, f.name, f.event_id,"
                " f.width AS fw, f.height AS fh, e.types"
                " FROM detections d JOIN files f ON f.id = d.file_id"
                " JOIN events e ON e.id = f.event_id"
                " WHERE d.crop_rev < ? AND d.error IS NULL AND f.state='active' LIMIT ?",
                (rev, limit),
            )
        ]

    def recrop_put(self, rows: list[tuple]) -> None:
        """rows: (crop_text, w, h, rev, file_id)."""
        with self.conn:
            self.conn.executemany(
                "UPDATE detections SET crop=?, w=?, h=?, crop_rev=? WHERE file_id=?", rows
            )

    def cache_crop_rows(self, fids: list[int]) -> list[dict]:
        """Cached cropped thumbnails (variants ending in 'c') of these files."""
        if not fids:
            return []
        q = ",".join("?" * len(fids))
        return [
            dict(r)
            for r in self.conn.execute(
                f"SELECT file_id, variant, path FROM cache WHERE file_id IN ({q})"
                " AND variant LIKE '%c'",
                fids,
            )
        ]

    def detect_crop(self, file_id: int) -> tuple[float, float, float, float] | None:
        row = self.conn.execute(
            "SELECT crop FROM detections WHERE file_id=?", (file_id,)
        ).fetchone()
        if not row or not row[0]:
            return None
        try:
            x0, y0, x1, y1 = (float(v) for v in row[0].split(","))
        except ValueError:
            return None
        return (x0, y0, x1, y1)

    def detect_stats(self) -> dict:
        r = self.conn.execute(
            "SELECT COUNT(*), SUM(crop IS NOT NULL), SUM(error IS NOT NULL),"
            " AVG(CASE WHEN error IS NULL THEN ms END) FROM detections"
        ).fetchone()
        return {
            "detected": r[0] or 0,
            "cropped": r[1] or 0,
            "detect_errors": r[2] or 0,
            "detect_ms_avg": round(r[3]) if r[3] is not None else None,
        }

    def detect_prune(self) -> int:
        """Drop detections of files that are no longer active (deleted, trashed or gone)."""
        with self.conn:
            cur = self.conn.execute(
                "DELETE FROM detections WHERE file_id NOT IN"
                " (SELECT id FROM files WHERE state='active')"
            )
        return cur.rowcount

    def pending_remux(self, since_ts: int, limit: int, before_ts: int | None = None) -> list[dict]:
        """Recent clips that need a streamable copy (hev1 tag or moov at the end) and lack one,
        newest first, older than the `before_ts` cursor."""
        return [
            dict(r)
            for r in self.conn.execute(
                "SELECT id, name, codec_tag, moov_first, ts FROM files WHERE kind='clip'"
                " AND state='active' AND probed=1 AND ts >= ? AND ts < ?"
                " AND (codec_tag='hev1' OR moov_first=0)"
                " AND NOT EXISTS (SELECT 1 FROM cache c WHERE c.file_id=files.id AND c.variant='remux')"
                " ORDER BY ts DESC LIMIT ?",
                (since_ts, before_ts if before_ts is not None else 1 << 62, limit),
            )
        ]

    def count_pending_remux(self, since_ts: int) -> int:
        return self.conn.execute(
            "SELECT COUNT(*) FROM files WHERE kind='clip' AND state='active' AND probed=1"
            " AND ts >= ? AND (codec_tag='hev1' OR moov_first=0)"
            " AND NOT EXISTS (SELECT 1 FROM cache c WHERE c.file_id=files.id AND c.variant='remux')",
            (since_ts,),
        ).fetchone()[0]

    # ------------------------------------------------------------------ alarm changes
    def alarm_add(self, entity_id: str, ts: int, day: str, state: str, who: str | None) -> dict:
        with self.conn:
            cur = self.conn.execute(
                "INSERT INTO alarms(entity_id, ts, day, state, who) VALUES(?, ?, ?, ?, ?)",
                (entity_id, ts, day, state, who),
            )
        r = self.conn.execute("SELECT * FROM alarms WHERE id=?", (cur.lastrowid,)).fetchone()
        return dict(r)

    @staticmethod
    def _alarm_where(entities: list[str], f: Filters) -> tuple[str, list]:
        where, args = f"entity_id IN ({','.join('?' * len(entities))})", list(entities)
        if f.day_from:
            where += " AND day >= ?"
            args.append(f.day_from)
        if f.day_to:
            where += " AND day <= ?"
            args.append(f.day_to)
        return where, args

    def list_alarms(
        self, entities: list[str], f: Filters, from_ts: int | None, below_ts: int | None, limit: int
    ) -> list[dict]:
        """Newest first, from_ts <= ts < below_ts (None: no bound)."""
        where, args = self._alarm_where(entities, f)
        if from_ts is not None:
            where += " AND ts >= ?"
            args.append(from_ts)
        if below_ts is not None:
            where += " AND ts < ?"
            args.append(below_ts)
        return [
            dict(r)
            for r in self.conn.execute(
                f"SELECT * FROM alarms WHERE {where} ORDER BY ts DESC, id DESC LIMIT ?",
                (*args, limit),
            )
        ]

    def alarm_day_counts(self, entities: list[str], f: Filters) -> dict[str, int]:
        where, args = self._alarm_where(entities, f)
        return dict(
            self.conn.execute(
                f"SELECT day, COUNT(*) FROM alarms WHERE {where} GROUP BY day", args
            ).fetchall()
        )

    # ------------------------------------------------------------------ AI descriptions
    def describe_since(self) -> int:
        """When descriptions were turned on: nothing recorded before is ever sent."""
        at = self.meta("describe_since")
        if at is None:
            at = str(int(time.time()))
            self.set_meta("describe_since", at)
        return int(at)

    def describe_off(self) -> None:
        self.conn.execute("DELETE FROM meta WHERE key='describe_since'")

    def pending_describe(self, since_ts: int, limit: int) -> list[dict]:
        return [
            dict(r)
            for r in self.conn.execute(
                "SELECT * FROM events e WHERE state='active' AND ts >= ? AND ts <= ?"
                " AND NOT EXISTS (SELECT 1 FROM descriptions d WHERE d.key = e.key)"
                " ORDER BY ts DESC, id DESC LIMIT ?",
                (since_ts, int(time.time()) + 86_400, limit),
            )
        ]

    def description_put(self, key: str, at: int, text: str | None, error: str | None) -> None:
        self.conn.execute(
            "INSERT OR REPLACE INTO descriptions(key, at, text, error) VALUES(?, ?, ?, ?)",
            (key, at, text, error),
        )

    def descriptions_since(self, at: int) -> int:
        return self.conn.execute(
            "SELECT COUNT(*) FROM descriptions WHERE at >= ?", (at,)
        ).fetchone()[0]

    def descriptions_for(self, keys: list[str]) -> dict[str, str]:
        if not keys:
            return {}
        q = ",".join("?" * len(keys))
        return dict(
            self.conn.execute(
                f"SELECT key, text FROM descriptions WHERE key IN ({q}) AND text IS NOT NULL", keys
            ).fetchall()
        )

    def descriptions_prune(self) -> None:
        self.conn.execute("DELETE FROM descriptions WHERE key NOT IN (SELECT key FROM events)")

    # ------------------------------------------------------------------ stats
    def stats(self) -> dict:
        c = self.conn
        files = c.execute(
            "SELECT kind, COUNT(*) FROM files WHERE state='active' GROUP BY kind"
        ).fetchall()
        return {
            "files": {r[0]: r[1] for r in files},
            "events": c.execute("SELECT COUNT(*) FROM events WHERE state='active'").fetchone()[0],
            "skipped": c.execute("SELECT COUNT(*) FROM skipped").fetchone()[0],
            "pending_probe": self.count_pending_probe(),
            "trash_count": self.trash_count(),
        }
