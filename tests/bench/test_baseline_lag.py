"""Baseline loop lag with Vigie idle (VIGIE_BENCH=1): what the environment alone produces."""

from __future__ import annotations

import asyncio
import os

import pytest

from .test_spike2_index import LoopLag, save

pytestmark = pytest.mark.skipif(not os.environ.get("VIGIE_BENCH"), reason="set VIGIE_BENCH=1")


async def test_baseline(hass):
    lag = LoopLag()
    lag.start()
    await asyncio.sleep(30)
    res = await lag.stop()
    res["over_50ms"] = sum(1 for s in lag.samples if s > 0.05)
    save("baseline_idle", res)
