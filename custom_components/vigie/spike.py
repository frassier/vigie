"""SPIKE 1 (ROADMAP 0.3): signed-URL playback with seeking. Temporary; replaced in step 1.5.

- GET /api/vigie/spike/clip/{name}   authenticated (bearer or authSig), web.FileResponse
- GET /api/vigie/spike/remux/{name}  same, but serves a lossless hvc1+faststart copy from the cache
- WS  vigie/spike_sign {path, expires} -> {url}
"""

from __future__ import annotations

import asyncio
import os
from datetime import timedelta
from pathlib import Path

import voluptuous as vol
from aiohttp import web
from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.components.http.auth import async_sign_path
from homeassistant.core import HomeAssistant, callback

MEDIA = Path("/media/reolink/sorted")
CACHE = Path("/media/reolink/.cache/vigie/remux")


def _safe(name: str) -> Path:
    p = (MEDIA / name).resolve()
    if p.parent != MEDIA.resolve() or not p.is_file():
        raise web.HTTPNotFound
    return p


class SpikeClipView(HomeAssistantView):
    url = "/api/vigie/spike/clip/{name}"
    name = "api:vigie:spike:clip"
    requires_auth = True

    async def get(self, request: web.Request, name: str) -> web.StreamResponse:
        hass = request.app["hass"]
        path = await hass.async_add_executor_job(_safe, name)
        return web.FileResponse(path, headers={"Cache-Control": "private, no-store"})


class SpikeRemuxView(HomeAssistantView):
    url = "/api/vigie/spike/remux/{name}"
    name = "api:vigie:spike:remux"
    requires_auth = True

    async def get(self, request: web.Request, name: str) -> web.StreamResponse:
        hass = request.app["hass"]
        src = await hass.async_add_executor_job(_safe, name)
        out = CACHE / (src.stem + ".mp4")
        if not await hass.async_add_executor_job(out.is_file):
            await hass.async_add_executor_job(lambda: CACHE.mkdir(parents=True, exist_ok=True))
            tmp = out.with_suffix(".tmp.mp4")
            proc = await asyncio.create_subprocess_exec(
                "ffmpeg",
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-i",
                str(src),
                "-map",
                "0",
                "-c",
                "copy",
                "-movflags",
                "+faststart",
                "-tag:v",
                "hvc1",
                str(tmp),
                stdout=asyncio.subprocess.DEVNULL,
                stderr=asyncio.subprocess.PIPE,
            )
            _, err = await proc.communicate()
            if proc.returncode != 0:
                raise web.HTTPInternalServerError(text=err.decode()[:300])
            await hass.async_add_executor_job(os.replace, tmp, out)
        return web.FileResponse(out, headers={"Cache-Control": "private, no-store"})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "vigie/spike_sign",
        vol.Required("path"): str,
        vol.Optional("expires", default=3600): int,
    }
)
@callback
def ws_spike_sign(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict
) -> None:
    if not msg["path"].startswith("/api/vigie/spike/"):
        connection.send_error(msg["id"], "invalid_format", "path not allowed")
        return
    url = async_sign_path(hass, msg["path"], timedelta(seconds=msg["expires"]))
    connection.send_result(msg["id"], {"url": url})


def async_setup_spike(hass: HomeAssistant) -> None:
    hass.http.register_view(SpikeClipView())
    hass.http.register_view(SpikeRemuxView())
    websocket_api.async_register_command(hass, ws_spike_sign)
