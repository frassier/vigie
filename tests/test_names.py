"""Parser tests (SPEC §3.1), table-driven. Pure: no hass fixture needed."""

from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from custom_components.vigie.names import (
    DEFAULT_CAMERA_MAP,
    FLAG_NO_TAGS,
    FLAG_ODD_DATE,
    FLAG_UNMAPPED_CAMERA,
    SkipFile,
    local_to_epoch,
    parse_name,
)

TZ = ZoneInfo("Europe/Paris")
NOW = int(datetime(2026, 12, 13, 23, 30, tzinfo=TZ).timestamp())


def p(name: str):
    return parse_name(name, TZ, DEFAULT_CAMERA_MAP, now_epoch=NOW)


@pytest.mark.parametrize(
    ("name", "camera", "location", "types", "kind", "flags"),
    [
        ("Garage_00_20261213230410_cour_person_car.mp4", "Garage", "cour", ["person", "car"], "clip", 0),
        ("Reolink Video Doorbell_00_20261213181348_sonnette_visitor_person.mp4",
         "Reolink Video Doorbell", "sonnette", ["person", "visitor"], "clip", 0),
        ("Abri de jardin_00_20261201080000_abri_cat.jpg", "Abri de jardin", "abri", ["cat"], "still", 0),
        ("Terrasse_00_20261201080000_terrasse_package_cat.jpeg", "Terrasse", "terrasse",
         ["cat", "package"], "still", 0),
        ("Garage_00_20261201080000.mp4", "Garage", "cour", ["motion"], "clip", FLAG_NO_TAGS),
        ("Terrasse_00_20261201080000_terrasse.mp4", "Terrasse", "terrasse", ["motion"], "clip",
         FLAG_NO_TAGS),
        ("Garage_00_20261201080000_person.mp4", "Garage", "cour", ["person"], "clip", 0),
        ("Portail_00_20261201080000_motion.mp4", "Portail", "portail", ["motion"], "clip",
         FLAG_UNMAPPED_CAMERA),
        ("Garage_00_20261201080000_cour_car.MP4", "Garage", "cour", ["car"], "clip", 0),
        # The real 2020 file (camera clock not set) is a plausible date: shown on its day, no flag.
        ("Garage_00_20200101000012_cour_motion.mp4", "Garage", "cour", ["motion"], "clip", 0),
        ("Garage_00_20000101000012_cour_motion.mp4", "Garage", "cour", ["motion"], "clip",
         FLAG_ODD_DATE),
        ("Garage_00_20310101120000_cour_person.mp4", "Garage", "cour", ["person"], "clip",
         FLAG_ODD_DATE),
    ],
)
def test_parse_ok(name, camera, location, types, kind, flags):
    r = p(name)
    assert (r.camera, r.location, r.type_list, r.kind, r.flags) == (camera, location, types, kind, flags)


def test_unknown_tag_kept_as_extra():
    r = p("Garage_00_20261201080000_cour_person_bird.mp4")
    assert r.type_list == ["person"]
    assert r.extra_tags == ["bird"]


def test_timestamp_is_local_paris_time():
    r = p("Garage_00_20261213230410_cour_person.mp4")
    assert r.ts == int(datetime(2026, 12, 13, 22, 4, 10, tzinfo=ZoneInfo("UTC")).timestamp())
    assert r.day == "2026-12-13"


def test_odd_2020_stays_on_its_day():
    assert p("Garage_00_20200101000012_cour_motion.mp4").day == "2020-01-01"


@pytest.mark.parametrize(
    ("name", "reason"),
    [
        ("Garage_00_20251345990000_cour_person.mp4", "bad_timestamp"),
        ("Garage_00_20261201080000_cour_car.mp4.part", "bad_name"),
        (".DS_Store", "bad_name"),
        ("Thumbs.db", "bad_name"),
        ("random.mp4", "bad_name"),
        ("Garage_0_20261201080000_cour.mp4", "bad_name"),
        ("_00_20261201080000_cour.mp4", "bad_name"),
        ("Garage_00_2026120108000_cour.mp4", "bad_name"),
    ],
)
def test_skip(name, reason):
    with pytest.raises(SkipFile) as err:
        p(name)
    assert err.value.reason == reason


def test_dst_nonexistent_time_moves_forward():
    # 2026-03-29 02:30 does not exist in Paris (02:00 -> 03:00)
    ts = local_to_epoch(datetime(2026, 3, 29, 2, 30), TZ)
    assert datetime.fromtimestamp(ts, TZ).strftime("%H:%M") == "03:30"


def test_dst_ambiguous_time_takes_first():
    # 2025-10-26 02:30 happens twice; fold=0 is the first (CEST, UTC+2)
    ts = local_to_epoch(datetime(2025, 10, 26, 2, 30), TZ)
    assert datetime.fromtimestamp(ts, ZoneInfo("UTC")).strftime("%H:%M") == "00:30"


def test_types_canonical_order():
    assert p("Garage_00_20261201080000_cour_motion_cat_person.mp4").type_list == [
        "person", "cat", "motion"]
