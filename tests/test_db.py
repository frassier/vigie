"""Index + event matching (SPEC §3.3). Pure SQLite: no hass fixture."""

from __future__ import annotations

from zoneinfo import ZoneInfo

import pytest

from custom_components.vigie.db import VigieDB, event_key
from custom_components.vigie.names import DEFAULT_CAMERA_MAP, parse_name

TZ = ZoneInfo("Europe/Paris")


@pytest.fixture
def db(tmp_path):
    d = VigieDB(str(tmp_path / "index.db"))
    yield d
    d.close()


def add(db: VigieDB, *names: str):
    return db.add_files([(parse_name(n, TZ, DEFAULT_CAMERA_MAP), 100, 1) for n in names])


def events(db: VigieDB):
    rows = db.conn.execute("SELECT * FROM events WHERE state='active' ORDER BY ts").fetchall()
    out = []
    for r in rows:
        files = [f["name"] for f in db.conn.execute(
            "SELECT name FROM files WHERE event_id=? ORDER BY kind, ts, name", (r["id"],))]
        out.append({"key": r["key"], "clip": r["clip_id"] is not None, "types": r["types"],
                    "stills": r["still_count"], "files": files})
    return out


CLIP = "Garage_00_20261213100000_cour_person.mp4"
S1 = "Garage_00_20261213100002_cour_person.jpg"
S2 = "Garage_00_20261213100004_cour_cat.jpg"


def test_clip_then_stills(db):
    ch = add(db, CLIP)
    assert len(ch.added) == 1
    ch = add(db, S1, S2)
    assert not ch.added and len(ch.updated) == 1
    [ev] = events(db)
    assert ev["clip"] and ev["stills"] == 2
    assert ev["key"] == event_key(CLIP)
    assert ev["types"] == 0b101  # person | cat


def test_untagged_still_does_not_add_motion(db):
    """A raw camera JPEG (no tags) joins the clip without turning it into "…, Mouvement"."""
    add(db, CLIP, "Garage_00_20261213100003.jpg")
    [ev] = events(db)
    assert ev["stills"] == 1 and ev["types"] == 0b1  # person only
    # still-only, untagged: motion; once a tagged clip arrives, the clip's types win
    add(db, "Garage_00_20261213120001.jpg")
    assert events(db)[1]["types"] == 0b100000  # motion
    add(db, "Garage_00_20261213120000_cour_car.mp4")
    assert events(db)[1]["types"] == 0b10  # car


def test_stills_then_clip_merges(db):
    ch = add(db, S1, S2)
    assert len(ch.added) == 1  # one still-only event
    still_key = events(db)[0]["key"]
    ch = add(db, CLIP)
    assert still_key in ch.removed
    [ev] = events(db)
    assert ev["clip"] and ev["stills"] == 2 and ev["key"] == event_key(CLIP)


def test_same_batch_any_order(db):
    add(db, S2, CLIP, S1)
    [ev] = events(db)
    assert ev["clip"] and ev["stills"] == 2


def test_still_far_from_clip_is_its_own_event(db):
    add(db, CLIP, "Garage_00_20261213110000_cour_cat.jpg")
    evs = events(db)
    assert len(evs) == 2
    assert [e["clip"] for e in evs] == [True, False]


def test_other_camera_never_matches(db):
    add(db, CLIP, "Terrasse_00_20261213100002_terrasse_cat.jpg")
    assert len(events(db)) == 2


def test_duplicate_timestamps_two_events(db):
    add(db, "Garage_00_20261213100000_cour_person.mp4", "Garage_00_20261213100000_cour_car.mp4")
    assert len(events(db)) == 2


def test_latest_clip_start_wins(db):
    # two overlapping clips (default 60 s window); a still at +40 s belongs to the later one
    add(db, "Garage_00_20261213100000_cour_person.mp4", "Garage_00_20261213100030_cour_car.mp4",
        "Garage_00_20261213100040_cour_car.jpg")
    evs = events(db)
    assert evs[0]["stills"] == 0 and evs[1]["stills"] == 1


def test_probe_shrinks_window_and_releases_stills(db):
    add(db, CLIP, "Garage_00_20261213100050_cour_cat.jpg")  # inside default 60 s window
    assert events(db)[0]["stills"] == 1
    fid = db.conn.execute("SELECT id FROM files WHERE name=?", (CLIP,)).fetchone()[0]
    db.set_probe_results([(fid, {"duration": 3.0, "width": 320, "height": 180, "codec": "h264",
                                 "codec_tag": "avc1", "moov_first": True})])
    evs = events(db)
    assert len(evs) == 2 and evs[0]["stills"] == 0 and not evs[1]["clip"]


def test_gone_clip_releases_stills(db):
    add(db, CLIP, S1)
    ch = db.mark_gone([CLIP])
    assert event_key(CLIP) in ch.removed
    [ev] = events(db)
    assert not ev["clip"] and ev["stills"] == 1


def test_gone_last_file_removes_event(db):
    add(db, CLIP)
    ch = db.mark_gone([CLIP])
    assert ch.removed == {event_key(CLIP)} and events(db) == []


def test_reappearing_file_is_reindexed(db):
    add(db, CLIP)
    db.mark_gone([CLIP])
    ch = add(db, CLIP)
    assert len(ch.added) == 1 and len(events(db)) == 1


def test_known_files_and_stats(db):
    add(db, CLIP, S1)
    assert set(db.known_files()) == {CLIP, S1}
    st = db.stats()
    assert st["files"] == {"clip": 1, "still": 1} and st["events"] == 1 and st["pending_probe"] == 1
