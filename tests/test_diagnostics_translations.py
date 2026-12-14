"""Diagnostics redaction + translation completeness (ROADMAP 1.8, P10)."""

from __future__ import annotations

import json
import re
from pathlib import Path

from pytest_homeassistant.components.diagnostics import get_diagnostics_for_config_entry

from custom_components.vigie.diagnostics import redact_names

from .conftest import put, setup

TR = Path(__file__).parents[1] / "custom_components" / "vigie" / "translations"


def keys(d, prefix=""):
    out = set()
    for k, v in d.items():
        p = f"{prefix}.{k}" if prefix else k
        out |= keys(v, p) if isinstance(v, dict) else {p}
    return out


def test_fr_and_en_have_the_same_keys():
    en = json.loads((TR / "en.json").read_text())
    fr = json.loads((TR / "fr.json").read_text())
    assert keys(en) == keys(fr)


def test_every_error_key_used_in_code_is_translated():
    src = (Path(__file__).parents[1] / "custom_components" / "vigie")
    code = "\n".join(p.read_text() for p in src.glob("*.py"))
    en = json.loads((TR / "en.json").read_text())
    used_flow = set(re.findall(r'"(folder_\w+|parent_missing|bad_mapping|empty_mapping|bad_location_key)"', code))
    assert used_flow <= set(en["config"]["error"]) and used_flow <= set(en["options"]["error"])
    # websocket errors: send_error(..., translation_key="x", translation_domain=DOMAIN)
    used_ws = set(re.findall(r'translation_key="(\w+)",\s*translation_domain', code))
    used_trash = set(re.findall(r'TrashError\("(\w+)"', code))
    used_problem = {"trash_not_writable"}  # set as Trash.problem
    assert used_ws | used_trash | used_problem <= set(en["exceptions"])
    assert "trash_unavailable" in en["issues"]
    assert set(en["selector"]["watch_mode"]["options"]) == {"inotify", "polling"}


def test_redact_names():
    cams = {"Garage": "cour", "Reolink Video Doorbell": "sonnette"}
    assert redact_names("Garage_00_20261213100000_cour_person.mp4", cams) == \
        "cour_00_20261213100000_cour_person.mp4"
    assert redact_names("Reolink Video Doorbell_00_20261213100000.mp4", cams) == \
        "sonnette_00_20261213100000.mp4"
    assert redact_names("failed: /media/x/Portail_00_20261213100000.mp4", cams) == \
        "failed: /media/x/camera_00_20261213100000.mp4"


async def test_diagnostics(hass, entry, media, hass_client):
    put(media, "Garage_00_20261213100000_cour_person.mp4",
        "Reolink Video Doorbell_00_20261213120000_sonnette_visitor_person.mp4",
        "Reolink Video Doorbell_00_20251345990000_sonnette.mp4", "Thumbs.db")
    await setup(hass, entry)
    entry.runtime_data.record_error("cache", "poster: Garage_00_20261213100000_cour_person.mp4 broken")
    diag = await get_diagnostics_for_config_entry(hass, hass_client, entry)
    text = json.dumps(diag)
    assert "Garage" not in text and "Reolink Video Doorbell" not in text
    assert "authSig" not in text and "token" not in text.lower()
    assert diag["index"]["stats"]["files"] == {"clip": 2}
    assert {s["reason"] for s in diag["skipped"]} == {"bad_timestamp", "bad_name"}
    assert any(s["name"].startswith("sonnette_00_") for s in diag["skipped"])
    assert diag["errors"][0]["message"] == "poster: cour_00_20261213100000_cour_person.mp4 broken"
    assert diag["trash"]["enabled"] is True and diag["cache"]["enabled"] is True
    assert diag["settings"]["cameras"] == {"camera_1": "cour", "camera_2": "abri",
                                           "camera_3": "terrasse", "camera_4": "sonnette"}
