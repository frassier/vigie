"""Authenticated media views (SPEC §4.5). Ids, never paths; always web.FileResponse (206/416/ETag).

Access needs a bearer token or a signed link (authSig) from vigie/sign or vigie/events:
both are handled by HomeAssistantView with requires_auth=True.
"""

from __future__ import annotations

import logging
import os
from typing import TYPE_CHECKING
from urllib.parse import quote

from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from .const import DOMAIN

if TYPE_CHECKING:
    from . import VigieRuntime

_LOGGER = logging.getLogger(__name__)

NO_STORE = {"Cache-Control": "private, no-store"}
IMG_CACHE = {"Cache-Control": "private, max-age=3600"}


def _runtime(hass: HomeAssistant) -> VigieRuntime:
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED and entry.runtime_data.store.db is not None:
            return entry.runtime_data
    raise web.HTTPServiceUnavailable(text="Vigie is not loaded")


def safe_path(root: str, name: str) -> str | None:
    """root/name if it resolves inside root and is a regular file, else None (blocking)."""
    if not name or "/" in name or "\x00" in name or name in (".", ".."):
        return None
    root_r = os.path.realpath(root)
    path = os.path.realpath(os.path.join(root_r, name))
    if os.path.dirname(path) != root_r or not os.path.isfile(path):
        return None
    return path


def content_disposition(name: str) -> str:
    """attachment with an ASCII fallback and the exact name (RFC 6266 / 5987)."""
    ascii_name = name.encode("ascii", "replace").decode().replace('"', "_").replace("?", "_")
    return f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(name, safe='')}"


async def _lookup(
    hass: HomeAssistant, rt: VigieRuntime, file_id: str, kind: str
) -> tuple[dict, str]:
    if not file_id.isdigit():
        raise web.HTTPNotFound
    f = await rt.store.call("file_by_id", int(file_id))
    if f is None or f["kind"] != kind or f["state"] != "active":
        raise web.HTTPNotFound
    path = await hass.async_add_executor_job(safe_path, rt.settings.media_dir, f["name"])
    if path is None:
        raise web.HTTPNotFound
    return f, path


class ClipView(HomeAssistantView):
    url = "/api/vigie/clip/{file_id}"
    name = "api:vigie:clip"
    requires_auth = True

    async def get(self, request: web.Request, file_id: str) -> web.StreamResponse:
        hass: HomeAssistant = request.app["hass"]
        rt = _runtime(hass)
        f, path = await _lookup(hass, rt, file_id, "clip")
        if request.query.get("download") == "1":
            return web.FileResponse(
                path, headers={**NO_STORE, "Content-Disposition": content_disposition(f["name"])}
            )
        cache = getattr(rt, "cache", None)
        if cache is not None:  # streamable copy when the original needs one (SPEC §4.6)
            playable = await cache.async_playable(f, path, request.headers.get("User-Agent", ""))
            if playable:
                path = playable
        return web.FileResponse(path, headers={**NO_STORE, "Content-Type": "video/mp4"})


class StillView(HomeAssistantView):
    url = "/api/vigie/still/{file_id}"
    name = "api:vigie:still"
    requires_auth = True

    async def get(self, request: web.Request, file_id: str) -> web.StreamResponse:
        hass: HomeAssistant = request.app["hass"]
        rt = _runtime(hass)
        f, path = await _lookup(hass, rt, file_id, "still")
        width = request.query.get("width")
        cache = getattr(rt, "cache", None)
        if width and cache is not None:
            thumb = await cache.async_still_thumb(f, path, width)
            if thumb:
                return web.FileResponse(thumb, headers={**IMG_CACHE, "Content-Type": "image/jpeg"})
        return web.FileResponse(path, headers={**IMG_CACHE, "Content-Type": "image/jpeg"})


class PosterView(HomeAssistantView):
    url = "/api/vigie/poster/{key}"
    name = "api:vigie:poster"
    requires_auth = True

    async def get(self, request: web.Request, key: str) -> web.StreamResponse:
        hass: HomeAssistant = request.app["hass"]
        rt = _runtime(hass)
        cache = getattr(rt, "cache", None)
        if cache is None or not key.isalnum():
            raise web.HTTPNotFound
        ev = await rt.store.call("event_by_key", key)
        if ev is None or ev["clip_id"] is None:
            raise web.HTTPNotFound
        f, path = await _lookup(hass, rt, str(ev["clip_id"]), "clip")
        poster = await cache.async_poster(f, path, request.query.get("width"))
        if poster is None:
            raise web.HTTPNotFound
        return web.FileResponse(poster, headers={**IMG_CACHE, "Content-Type": "image/jpeg"})


def async_register_views(hass: HomeAssistant) -> None:
    for view in (ClipView(), StillView(), PosterView()):
        hass.http.register_view(view)
