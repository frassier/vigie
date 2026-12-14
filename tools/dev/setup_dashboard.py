"""Create the dev dashboard like the user's: dashboard-cameras / view fil-actualite (panel) with the card.

Idempotent. Run inside devbox: uv run python tools/dev/setup_dashboard.py [extra card YAML as JSON]
"""

from __future__ import annotations

import asyncio
import json
import os
import sys
from pathlib import Path

import aiohttp

HA = os.environ.get("HA_URL", "http://ha:8123")
env = dict(line.split("=", 1) for line in (Path(os.environ.get("VIGIE_ENV_FILE") or Path(__file__).resolve().parents[2] / "dev/.env.test"))
           .read_text().splitlines() if "=" in line and not line.startswith("#"))


async def main(card_extra: dict) -> None:
    async with aiohttp.ClientSession() as s, s.ws_connect(f"{HA}/api/websocket") as ws:
        await ws.receive_json()
        await ws.send_json({"type": "auth", "access_token": env["HA_TOKEN"]})
        assert (await ws.receive_json())["type"] == "auth_ok"
        n = 0

        async def call(**msg):
            nonlocal n
            n += 1
            await ws.send_json({"id": n, **msg})
            while True:
                r = await ws.receive_json()
                if r.get("id") == n:
                    return r

        # the dev admin uses French, like the user's Home Assistant
        await call(type="frontend/set_user_data", key="language",
                   value={"language": "fr", "number_format": "language", "time_format": "24"})
        dashboards = (await call(type="lovelace/dashboards/list"))["result"]
        if not any(d["url_path"] == "dashboard-cameras" for d in dashboards):
            r = await call(type="lovelace/dashboards/create", url_path="dashboard-cameras",
                           title="Caméras", icon="mdi:cctv", mode="storage", require_admin=False,
                           show_in_sidebar=True)
            print("dashboard created:", r["success"])
        config = {"views": [{
            "title": "Fil d'actualité", "path": "fil-actualite", "type": "panel",  # as in INSTALL.md 5b
            "cards": [{"type": "custom:vigie-card", **card_extra}],
        }]}
        r = await call(type="lovelace/config/save", url_path="dashboard-cameras", config=config)
        print("view saved:", r["success"], json.dumps(config["views"][0]["cards"][0]))


asyncio.run(main(json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}))
