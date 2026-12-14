"""WebSocket API (ROADMAP 1.4, SPEC §5.1)."""

from __future__ import annotations

import asyncio
import shutil
from urllib.parse import parse_qs, urlparse

import pytest

from custom_components.vigie.db import event_key

from .conftest import put, sample_clip, setup

# 3 days, 4 cameras; one clip with 2 stills; one still-only event
FILES = [
    "Garage_00_20261211080000_cour_person.mp4",
    "Garage_00_20261211090000_cour_car.mp4",
    "Terrasse_00_20261212100000_terrasse_cat.mp4",
    "Abri de jardin_00_20261212110000_abri_motion.mp4",
    "Reolink Video Doorbell_00_20261213120000_sonnette_visitor_person.mp4",
    "Reolink Video Doorbell_00_20261213120001_sonnette_person.jpg",
    "Reolink Video Doorbell_00_20261213120002_sonnette_package.jpg",
    "Terrasse_00_20261213150000_terrasse_cat.jpg",
    "Garage_00_20261213160000_cour_person_car.mp4",
]


@pytest.fixture
async def loaded(hass, entry, media):
    put(media, *FILES)
    await setup(hass, entry)
    return entry


async def viewer_token(hass) -> str:
    user = await hass.auth.async_create_user("Viewer", group_ids=["system-users"])
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/")
    return hass.auth.async_create_access_token(refresh)


async def call(ws, **msg):
    await ws.send_json_auto_id(msg)
    return await ws.receive_json()


async def test_config(hass, loaded, hass_ws_client):
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/config")
    assert r["success"]
    res = r["result"]
    assert [loc["key"] for loc in res["locations"]] == ["cour", "abri", "terrasse", "sonnette"]
    assert res["locations"][0] == {"key": "cour", "name": "Cour", "icon": "mdi:gate"}
    assert [t["key"] for t in res["types"]] == ["person", "car", "cat", "package", "visitor", "motion"]
    assert res["can_delete"] is True
    assert res["index"]["phase"] == "ready"
    assert res["time_zone"]


async def test_viewer_can_read_but_not_delete(hass, loaded, hass_ws_client):
    ws = await hass_ws_client(hass, await viewer_token(hass))
    r = await call(ws, type="vigie/config")
    assert r["success"] and r["result"]["can_delete"] is False
    r = await call(ws, type="vigie/events", limit=5)
    assert r["success"] and len(r["result"]["events"]) == 5


async def test_events_newest_first_and_shape(hass, loaded, hass_ws_client):
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/events", limit=50)
    evs = r["result"]["events"]
    assert len(evs) == 7  # 6 clips (one with 2 stills) + 1 still-only
    assert [e["ts"] for e in evs] == sorted((e["ts"] for e in evs), reverse=True)
    top = evs[0]
    assert top["key"] == event_key("Garage_00_20261213160000_cour_person_car.mp4")
    assert top["time"] == "16:00" and top["day"] == "2026-12-13"
    assert top["types"] == ["person", "car"] and top["location"] == "cour"
    assert top["has_clip"] and top["duration"] and top["codec"] == "h264"
    assert top["thumbs"][0]["kind"] == "poster" and "authSig=" in top["thumbs"][0]["src"]
    still_only = next(e for e in evs if not e["has_clip"])
    assert still_only["thumbs"][0]["kind"] == "still" and still_only["types"] == ["cat"]
    door = next(e for e in evs if e["location"] == "sonnette")
    assert door["types"] == ["person", "package", "visitor"]
    assert [t["kind"] for t in door["thumbs"]] == ["still", "still"]
    assert r["result"]["has_more"] is False


async def test_pagination_no_gaps_while_events_arrive(hass, loaded, hass_ws_client, media):
    ws = await hass_ws_client(hass)
    seen: list[str] = []
    r = await call(ws, type="vigie/events", limit=3)
    seen += [e["key"] for e in r["result"]["events"]]
    # a new event arrives at the top while the user scrolls down
    shutil.copyfile(sample_clip(), media["sorted"] / "Garage_00_20261213235900_cour_person.mp4")
    await asyncio.sleep(0.5)
    cursor = r["result"]["next_cursor"]
    while True:
        r = await call(ws, type="vigie/events", limit=3, before=cursor)
        seen += [e["key"] for e in r["result"]["events"]]
        if not r["result"]["has_more"]:
            break
        cursor = r["result"]["next_cursor"]
    assert len(seen) == len(set(seen)) == 7  # every older event exactly once
    # and the newer one is reachable with `after`
    first = await call(ws, type="vigie/events", limit=1)
    r = await call(ws, type="vigie/events", limit=5, after=first["result"]["prev_cursor"])
    assert r["result"]["events"] == []
    r2 = await call(ws, type="vigie/events", limit=40)
    assert r2["result"]["events"][0]["time"] == "23:59"


async def test_refresh_by_keys(hass, loaded, hass_ws_client):
    ws = await hass_ws_client(hass)
    first = (await call(ws, type="vigie/events", limit=3))["result"]["events"]
    keys = [e["key"] for e in first]
    r = await call(ws, type="vigie/events", keys=[*keys, "unknown"])
    assert [e["key"] for e in r["result"]["events"]] == keys
    assert all("authSig=" in t["src"] for e in r["result"]["events"] for t in e["thumbs"])


async def test_filters(hass, loaded, hass_ws_client):
    ws = await hass_ws_client(hass)

    async def keys(**f):
        r = await call(ws, type="vigie/events", limit=50, **f)
        assert r["success"], r
        return r["result"]["events"]

    assert {e["location"] for e in await keys(locations=["cour"])} == {"cour"}
    assert len(await keys(locations=["cour"])) == 3
    assert len(await keys(types=["car"])) == 2
    assert len(await keys(types=["cat", "package"])) == 3  # any-of
    assert len(await keys(cameras=["Terrasse"])) == 2
    assert len(await keys(day_from="2026-12-12", day_to="2026-12-12")) == 2
    assert len(await keys(locations=["cour"], types=["person"], day_from="2026-12-13")) == 1


async def test_far_future_event_not_in_feed_but_counted(hass, loaded, hass_ws_client, media, entry):
    put(media, "Garage_00_20310101120000_cour_person.mp4")  # camera clock problem
    await entry.runtime_data.indexer.async_full_scan()
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/events", limit=50)
    assert all(e["day"] < "2030" for e in r["result"]["events"])
    r = await call(ws, type="vigie/events", limit=5, day_from="2031-01-01", day_to="2031-01-01")
    assert len(r["result"]["events"]) == 1
    r = await call(ws, type="vigie/days", **{"from": "2030-12-01", "to": "2031-01-31"})
    assert r["result"]["days"] == {"2031-01-01": 1}


async def test_days(hass, loaded, hass_ws_client):
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/days", **{"from": "2026-12-01", "to": "2026-12-31"})
    assert r["result"]["days"] == {"2026-12-11": 2, "2026-12-12": 2, "2026-12-13": 3}
    assert r["result"]["first_day"] == "2026-12-11" and r["result"]["last_day"] == "2026-12-13"
    r = await call(ws, type="vigie/days", locations=["sonnette"],
                   **{"from": "2026-12-01", "to": "2026-12-31"})
    assert r["result"]["days"] == {"2026-12-13": 1}
    r = await call(ws, type="vigie/days", **{"from": "2025-01-01", "to": "2026-12-31"})
    assert not r["success"] and r["error"]["code"] == "invalid_format"


async def test_event_detail_and_sign(hass, loaded, hass_ws_client):
    ws = await hass_ws_client(hass)
    key = event_key("Reolink Video Doorbell_00_20261213120000_sonnette_visitor_person.mp4")
    r = await call(ws, type="vigie/event", key=key)
    ev = r["result"]
    assert ev["clip"]["codec"] == "h264" and ev["clip"]["width"] == 320
    assert ev["clip"]["moov_first"] is True
    r = await call(ws, type="vigie/sign", key=key, what="clip")
    url = urlparse(r["result"]["url"])
    assert url.path == f"/api/vigie/clip/{ev['clip']['id']}" and "authSig" in parse_qs(url.query)
    assert r["result"]["expires_at"] > 0
    r = await call(ws, type="vigie/sign", key=key, what="download")
    assert parse_qs(urlparse(r["result"]["url"]).query)["download"] == ["1"]
    r = await call(ws, type="vigie/event", key="nope")
    assert r["error"]["code"] == "not_found"
    still_only = event_key("Terrasse_00_20261213150000_terrasse_cat.jpg")
    r = await call(ws, type="vigie/sign", key=still_only, what="clip")
    assert r["error"]["code"] == "not_found"


async def test_schema_limits(hass, loaded, hass_ws_client):
    ws = await hass_ws_client(hass)
    for bad in ({"limit": 500}, {"types": ["dragon"]}, {"day_from": "13/12/2026"},
                {"before": "!!!"}):
        r = await call(ws, type="vigie/events", **bad)
        assert not r["success"] and r["error"]["code"] == "invalid_format", bad


async def test_subscribe_pushes_new_events(hass, loaded, hass_ws_client, media, tmp_path):
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/subscribe", locations=["cour"])
    assert r["success"]
    sub_id = r["id"]
    staging = tmp_path / "st"
    staging.mkdir()
    for name in ("Terrasse_00_20261213235800_terrasse_cat.mp4",  # filtered out
                 "Garage_00_20261213235900_cour_person.mp4"):
        shutil.copyfile(sample_clip(), staging / name)
        (staging / name).rename(media["sorted"] / name)
    msgs = []
    async with asyncio.timeout(5):
        while not any(m["event"].get("kind") == "added" for m in msgs):
            m = await ws.receive_json()
            if m.get("id") == sub_id and m["type"] == "event":
                msgs.append(m)
    added = [m["event"]["event"] for m in msgs if m["event"]["kind"] == "added"]
    assert [e["location"] for e in added] == ["cour"]
    assert added[0]["time"] == "23:59"


async def test_not_ready_without_entry(hass, hass_ws_client):
    from homeassistant.setup import async_setup_component

    assert await async_setup_component(hass, "vigie", {})
    ws = await hass_ws_client(hass)
    r = await call(ws, type="vigie/events")
    assert not r["success"] and r["error"]["code"] == "not_ready"
