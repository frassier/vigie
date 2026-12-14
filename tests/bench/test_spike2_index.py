"""SPIKE 2 (ROADMAP 0.4) / P4-P5: index 50,000 files in the background + incremental updates.

Runs against the generated test media in the devbox volume (/media/reolink/sorted).
Opt-in: VIGIE_BENCH=1 uv run pytest tests/bench -s
Results are printed and written to test-data/perf/spike2.json.
"""

from __future__ import annotations

import asyncio
import json
import os
import shutil
import statistics
import time
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from custom_components.vigie.db import Changes
from custom_components.vigie.indexer import Indexer
from custom_components.vigie.names import DEFAULT_CAMERA_MAP
from custom_components.vigie.store import Store

MEDIA = Path("/media/reolink/sorted")
POOL = Path("/media/.vigie-testpool")
OUT = Path("/work/test-data/perf")
TZ = ZoneInfo("Europe/Paris")

pytestmark = pytest.mark.skipif(not os.environ.get("VIGIE_BENCH"), reason="set VIGIE_BENCH=1")


class LoopLag:
    """Measures how late a 10 ms sleep wakes up: a proxy for event-loop blocking."""

    def __init__(self) -> None:
        self.samples: list[float] = []
        self._task: asyncio.Task | None = None

    async def _run(self) -> None:
        while True:
            t = time.perf_counter()
            await asyncio.sleep(0.01)
            self.samples.append(time.perf_counter() - t - 0.01)

    def start(self) -> None:
        self._task = asyncio.get_running_loop().create_task(self._run())

    async def stop(self) -> dict:
        assert self._task
        self._task.cancel()
        try:
            await self._task
        except asyncio.CancelledError:
            pass
        s = sorted(self.samples)
        return {"max_ms": round(s[-1] * 1000, 1), "p99_ms": round(s[int(len(s) * 0.99)] * 1000, 1),
                "samples": len(s)}


def save(name: str, data: dict) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / "spike2.json"
    all_ = json.loads(path.read_text()) if path.exists() else {}
    all_[name] = data
    path.write_text(json.dumps(all_, indent=1))
    print(f"\n{name}: {json.dumps(data)}")


async def test_full_index_50k(hass, tmp_path):
    n_files = sum(1 for _ in os.scandir(MEDIA))
    assert n_files > 40_000, "generate the 50k set first (tools/gen_testdata.py)"
    store = Store(str(tmp_path / "index.db"))
    await store.async_open()
    changes = {"added": 0}

    def on_changes(ch: Changes) -> None:
        changes["added"] += len(ch.added)

    idx = Indexer(hass, store, str(MEDIA), TZ, DEFAULT_CAMERA_MAP, on_changes)
    hass.loop.set_debug(False)  # production HA does not run asyncio in debug mode
    lag = LoopLag()
    lag.start()
    await asyncio.sleep(10)
    lag_idle = await lag.stop()

    lag = LoopLag()
    lag.start()
    t0 = time.monotonic()
    await idx.async_full_scan(initial=True)
    t_names = time.monotonic() - t0
    lag_names = await lag.stop()

    lag = LoopLag()
    lag.start()
    t1 = time.monotonic()
    await idx.async_probe_pass()
    t_probe = time.monotonic() - t1
    lag_probe = await lag.stop()

    stats = await store.call("stats")
    # reconcile with nothing changed must be cheap
    t2 = time.monotonic()
    await idx.async_full_scan()
    t_reconcile = time.monotonic() - t2
    await store.async_close()

    data = {
        "files_on_disk": n_files, "stats": stats, "events_added": changes["added"],
        "name_pass_s": round(t_names, 2), "probe_pass_s": round(t_probe, 2),
        "reconcile_noop_s": round(t_reconcile, 2), "loop_lag_idle": lag_idle,
        "loop_lag_name_pass": lag_names,
        "loop_lag_probe_pass": lag_probe, "timings": idx.progress.timings,
        "db_bytes": os.path.getsize(tmp_path / "index.db"),
        "batches": {k: {"n": v[0], "avg_ms": round(v[1] / v[0] * 1000, 1),
                        "max_ms": round(v[2] * 1000, 1)} for k, v in idx.batch_stats.items()},
    }
    save("full_index", data)
    assert t_names < 60
    assert t_probe < 300
    # P4: the build must not block HA. Max stall under 50 ms, and the typical (p99) stall Vigie
    # adds on top of the environment's own idle jitter under 10 ms.
    for lagw in (lag_names, lag_probe):
        assert lagw["max_ms"] < 50
        assert lagw["p99_ms"] - lag_idle["p99_ms"] < 10


async def test_incremental_under_1s(hass, tmp_path):
    """Drop 100 files one by one (pipeline-style atomic rename, and plain writes) and time the push."""
    watch = Path("/media/reolink/bench-incoming")
    staging = Path("/media/reolink/bench-staging")
    for d in (watch, staging):
        shutil.rmtree(d, ignore_errors=True)
        d.mkdir(parents=True)
    store = Store(str(tmp_path / "index.db"))
    await store.async_open()
    got = asyncio.Event()

    def on_changes(ch: Changes) -> None:
        if ch.added:
            got.set()

    idx = Indexer(hass, store, str(watch), TZ, DEFAULT_CAMERA_MAP, on_changes)
    await idx.async_full_scan(initial=True)
    mode = idx.start_watcher()
    assert mode == "inotify"
    src = next(POOL.glob("cour-day-*-h264*.mp4"))
    lat_rename, lat_write = [], []
    try:
        for i in range(100):
            name = f"Garage_00_2026120110{i // 60:02d}{i % 60:02d}_cour_person.mp4"
            got.clear()
            if i % 2 == 0:  # pipeline: copy elsewhere, then atomic move into the folder
                tmp = staging / name
                await hass.async_add_executor_job(shutil.copyfile, src, tmp)
                t = time.monotonic()
                await hass.async_add_executor_job(os.rename, tmp, watch / name)
                await asyncio.wait_for(got.wait(), 5)
                lat_rename.append(time.monotonic() - t)
            else:  # direct write: indexed on close-write
                t = time.monotonic()
                await hass.async_add_executor_job(shutil.copyfile, src, watch / name)
                await asyncio.wait_for(got.wait(), 5)
                lat_write.append(time.monotonic() - t)

        # reconcile catches a file added while the watcher is stopped
        await idx.async_stop()
        missed = "Garage_00_20261201120000_cour_car.mp4"
        await hass.async_add_executor_job(shutil.copyfile, src, watch / missed)
        got.clear()
        await idx.async_full_scan()
        assert got.is_set()
        known = await store.call("known_files")
        assert missed in known and len(known) == 101
    finally:
        await idx.async_stop()
        await store.async_close()
        for d in (watch, staging):
            shutil.rmtree(d, ignore_errors=True)

    allv = sorted(lat_rename + lat_write)
    data = {
        "files": len(allv),
        "p50_ms": round(statistics.median(allv) * 1000),
        "p95_ms": round(allv[int(len(allv) * 0.95) - 1] * 1000),
        "max_ms": round(allv[-1] * 1000),
        "rename_p95_ms": round(sorted(lat_rename)[int(len(lat_rename) * 0.95) - 1] * 1000),
        "write_p95_ms": round(sorted(lat_write)[int(len(lat_write) * 0.95) - 1] * 1000),
    }
    save("incremental", data)
    assert data["p95_ms"] < 1000
