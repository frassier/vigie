"""Sign a spike path with the admin test token and print the full URL (devbox)."""

import asyncio
import os
import sys
from pathlib import Path

import aiohttp

HA = os.environ.get("HA_URL", "http://ha:8123")
env = dict(
    line.split("=", 1)
    for line in (Path(__file__).resolve().parents[2] / "dev/.env.test").read_text().splitlines()
    if "=" in line and not line.startswith("#")
)


async def main(path: str, expires: int) -> None:
    async with aiohttp.ClientSession() as s, s.ws_connect(f"{HA}/api/websocket") as ws:
        await ws.receive_json()
        await ws.send_json({"type": "auth", "access_token": env["HA_TOKEN"]})
        await ws.receive_json()
        await ws.send_json({"id": 1, "type": "vigie/spike_sign", "path": path, "expires": expires})
        res = await ws.receive_json()
        print(HA + res["result"]["url"])


asyncio.run(main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 3600))
