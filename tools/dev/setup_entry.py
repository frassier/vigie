"""Create the Vigie config entry in the dev HA through the real config flow (idempotent).

Run inside devbox after onboarding: uv run python tools/dev/setup_entry.py
"""

from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path

import aiohttp

HA = os.environ.get("HA_URL", "http://ha:8123")
env = dict(
    line.split("=", 1)
    for line in (Path(os.environ.get("VIGIE_ENV_FILE") or Path(__file__).resolve().parents[2] / "dev/.env.test")).read_text().splitlines()
    if "=" in line and not line.startswith("#")
)
HDR = {"Authorization": f"Bearer {env['HA_TOKEN']}"}


async def main() -> int:
    async with aiohttp.ClientSession(headers=HDR) as s:
        async with s.get(f"{HA}/api/config/config_entries/entry", params={"domain": "vigie"}) as r:
            entries = await r.json()
        if entries:
            print("vigie already set up:", entries[0]["entry_id"], entries[0]["state"])
            return 0
        async with s.post(f"{HA}/api/config/config_entries/flow", json={"handler": "vigie"}) as r:
            step = await r.json()
        print("step:", step.get("step_id"))
        for payload in (
            {"media_dir": "/media/reolink/sorted", "trash_dir": "/media/reolink/trash",
             "cache_dir": "/media/reolink/.cache/vigie"},
            None,  # cameras: accept the prefilled default
            None,  # locations: accept the prefilled default
        ):
            if payload is None:
                payload = {f["name"]: f.get("default") for f in step["data_schema"]}
            async with s.post(f"{HA}/api/config/config_entries/flow/{step['flow_id']}",
                              json=payload) as r:
                step = await r.json()
            if step.get("errors"):
                print("errors:", step["errors"])
                return 1
            print("->", step.get("type"), step.get("step_id") or step.get("title"))
        return 0 if step.get("type") == "create_entry" else 1


sys.exit(asyncio.run(main()))
