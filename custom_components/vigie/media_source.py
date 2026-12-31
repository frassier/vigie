"""Lets Home Assistant's AI Task service read one Vigie picture by its id (describe.py).

There's nothing to browse here: the recordings are in the card.
"""

from __future__ import annotations

import os
from pathlib import Path

from homeassistant.components.media_player import MediaClass
from homeassistant.components.media_source import (
    BrowseMediaSource,
    MediaSource,
    MediaSourceItem,
    PlayMedia,
    Unresolvable,
)
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .db import event_key

WIDTH = 1280  # enough detail to describe a scene


async def async_get_media_source(hass: HomeAssistant) -> VigieMediaSource:
    return VigieMediaSource(hass)


class VigieMediaSource(MediaSource):
    name = "Vigie"

    def __init__(self, hass: HomeAssistant) -> None:
        super().__init__(DOMAIN)
        self.hass = hass

    async def async_resolve_media(self, item: MediaSourceItem) -> PlayMedia:
        rt = next(
            (
                e.runtime_data
                for e in self.hass.config_entries.async_entries(DOMAIN)
                if e.state is ConfigEntryState.LOADED
            ),
            None,
        )
        f = None
        if rt and item.identifier.isdecimal():
            f = await rt.store.call("file_by_id", int(item.identifier))
        if not f or f["state"] != "active":
            raise Unresolvable("unknown picture")
        path = os.path.join(rt.settings.media_dir, f["name"])
        if f["kind"] == "still":
            url = f"/api/vigie/still/{f['id']}"
            img = await rt.cache.async_still_thumb(f, path, WIDTH) or path
        else:
            url = f"/api/vigie/poster/{event_key(f['name'])}"
            img = await rt.cache.async_poster(f, path, WIDTH)
        if img is None:
            raise Unresolvable("no picture for this clip")
        return PlayMedia(url, "image/jpeg", path=Path(img))

    async def async_browse_media(self, item: MediaSourceItem) -> BrowseMediaSource:
        return BrowseMediaSource(
            domain=DOMAIN,
            identifier=None,
            media_class=MediaClass.APP,
            media_content_type="",
            title="Vigie",
            can_play=False,
            can_expand=True,
            children=[],
        )
