"""Print an entity's state + attributes from the dev HA: uv run python tools/dev/state.py sensor.vigie_index"""

import asyncio
import json
import os
import sys
from pathlib import Path

import aiohttp

HA = os.environ.get("HA_URL", "http://ha:8123")
env = dict(line.split("=", 1) for line in (Path(os.environ.get("VIGIE_ENV_FILE") or Path(__file__).resolve().parents[2] / "dev/.env.test"))
           .read_text().splitlines() if "=" in line and not line.startswith("#"))


async def main(entity: str) -> None:
    async with aiohttp.ClientSession(headers={"Authorization": f"Bearer {env['HA_TOKEN']}"}) as s:
        async with s.get(f"{HA}/api/states/{entity}") as r:
            d = await r.json()
            print(d.get("state"), json.dumps(d.get("attributes"), indent=1, ensure_ascii=False))


asyncio.run(main(sys.argv[1]))
