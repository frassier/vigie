"""Every odd case from the generator's manifest parses as expected (SPEC §8)."""

from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from custom_components.vigie.names import (
    DEFAULT_CAMERA_MAP,
    FLAG_NAMES,
    SkipFile,
    parse_name,
)

MANIFEST = Path("/media/.vigie-testpool/manifest.json")
TZ = ZoneInfo("Europe/Paris")
cases = json.loads(MANIFEST.read_text())["odd_cases"] if MANIFEST.exists() else []


@pytest.mark.skipif(not cases, reason="needs the generated test data (devbox)")
@pytest.mark.parametrize("case", cases, ids=lambda c: c["name"][:60])
def test_odd_case(case):
    exp = case["expect"]
    now = int(datetime(2026, 12, 14, 12, 0, tzinfo=TZ).timestamp())
    if "skip" in exp:
        with pytest.raises(SkipFile) as err:
            parse_name(case["name"], TZ, DEFAULT_CAMERA_MAP, now_epoch=now)
        assert err.value.reason == exp["skip"]
        return
    p = parse_name(case["name"], TZ, DEFAULT_CAMERA_MAP, now_epoch=now)
    for key in ("camera", "location", "types", "kind", "day", "extra_tags"):
        if key in exp:
            got = p.type_list if key == "types" else getattr(p, key)
            assert got == exp[key], key
    if "flags" in exp and "probe_failed" not in exp["flags"]:
        assert sorted(FLAG_NAMES[f] for f in FLAG_NAMES if p.flags & f) == sorted(exp["flags"])
