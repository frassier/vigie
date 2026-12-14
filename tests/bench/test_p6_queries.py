"""P6: query speed at 50,000 files through the real WebSocket API (VIGIE_BENCH=1)."""

from __future__ import annotations

import os
import time
from pathlib import Path

import pytest
from pytest_homeassistant.common import MockConfigEntry

from custom_components.vigie.const import (
    CONF_CACHE_DIR,
    CONF_CAMERAS,
    CONF_LOCATIONS,
    CONF_MEDIA_DIR,
    CONF_TRASH_DIR,
    DEFAULT_CAMERAS,
    DEFAULT_LOCATIONS,
    DEFAULT_OPTIONS,
    DOMAIN,
    OPT_WATCH_MODE,
)

from .test_spike2_index import save

pytestmark = pytest.mark.skipif(not os.environ.get("VIGIE_BENCH"), reason="set VIGIE_BENCH=1")
MEDIA = Path("/media/reolink")


def pct(samples: list[float], p: float) -> float:
    s = sorted(samples)
    return round(s[min(len(s) - 1, int(len(s) * p))] * 1000, 1)


async def test_query_speed(hass, hass_ws_client, tmp_path):
    (tmp_path / "config").mkdir()
    hass.config.config_dir = str(tmp_path / "config")
    hass.config.allowlist_external_dirs = {str(MEDIA)}
    hass.loop.set_debug(False)
    entry = MockConfigEntry(domain=DOMAIN, data={
        CONF_MEDIA_DIR: str(MEDIA / "sorted"), CONF_TRASH_DIR: str(tmp_path / "trash"),
        CONF_CACHE_DIR: str(tmp_path / "cache"), CONF_CAMERAS: dict(DEFAULT_CAMERAS),
        CONF_LOCATIONS: dict(DEFAULT_LOCATIONS)},
        options={**DEFAULT_OPTIONS, OPT_WATCH_MODE: "polling"})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert entry.runtime_data.stats["events"] > 40_000

    ws = await hass_ws_client(hass)

    async def timed(n: int, **msg) -> tuple[list[float], dict]:
        out, last = [], None
        for _ in range(n):
            t = time.perf_counter()
            await ws.send_json_auto_id(msg)
            last = await ws.receive_json()
            out.append(time.perf_counter() - t)
            assert last["success"], last
        return out, last["result"]

    first, res = await timed(50, type="vigie/events", limit=40)
    filtered, _ = await timed(50, type="vigie/events", limit=40, locations=["sonnette"],
                              types=["visitor"])
    # deep page: start from a cursor ~ 6 months back
    cursor = res["next_cursor"]
    for _ in range(100):
        await ws.send_json_auto_id({"type": "vigie/events", "limit": 200, "before": cursor})
        cursor = (await ws.receive_json())["result"]["next_cursor"]
    deep, _ = await timed(50, type="vigie/events", limit=40, before=cursor)
    days, dres = await timed(30, type="vigie/days", **{"from": "2025-11-14", "to": "2026-12-14"})
    data = {
        "events_first_page_p95_ms": pct(first, 0.95),
        "events_filtered_p95_ms": pct(filtered, 0.95),
        "events_deep_page_p95_ms": pct(deep, 0.95),
        "days_13_months_p95_ms": pct(days, 0.95),
        "days_returned": len(dres["days"]),
        "page_bytes": len(str(res)),
    }
    save("p6_queries", data)
    await hass.config_entries.async_unload(entry.entry_id)
    assert data["events_first_page_p95_ms"] < 30
    assert data["events_filtered_p95_ms"] < 30
    assert data["events_deep_page_p95_ms"] < 30
    assert data["days_13_months_p95_ms"] < 50
