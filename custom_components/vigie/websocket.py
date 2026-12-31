"""WebSocket API (SPEC §5.1). Small JSON only; media links are signed per connection."""

from __future__ import annotations

import base64
import time
from datetime import datetime, timedelta
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.http.auth import async_sign_path
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from .const import (
    DEFAULT_LOCATION_ICON,
    DOMAIN,
    LOCATION_ICONS,
    SIGNAL_ALARM,
    SIGNAL_CHANGES,
    SIGNAL_PROGRESS,
    TYPE_ICONS,
    VERSION,
)
from .db import Changes, Filters
from .names import FLAG_NAMES, TYPES, mask_from_types, types_from_mask
from .trash import TrashError

CLIP_URL = "/api/vigie/clip/{}"
STILL_URL = "/api/vigie/still/{}"
POSTER_URL = "/api/vigie/poster/{}"
MAX_LIMIT = 200
BULK_THRESHOLD = 50  # more changes than this in one batch -> one "bulk" hint instead
THUMB_WIDTH = 320
ALARM = "alarm"  # a filter next to the detection types, not a type of event
MAX_ALARMS = 500  # alarm changes per page of events

_DAY = vol.Match(r"^\d{4}-\d{2}-\d{2}$")
_FILTER_SCHEMA = {
    vol.Optional("locations"): vol.All([str], vol.Length(max=50)),
    vol.Optional("cameras"): vol.All([str], vol.Length(max=50)),
    vol.Optional("types"): vol.All([vol.In((*TYPES, ALARM))], vol.Length(max=len(TYPES) + 1)),
    vol.Optional("day_from"): _DAY,
    vol.Optional("day_to"): _DAY,
}


class NotReady(Exception):
    pass


def _loaded_entry(hass: HomeAssistant):
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return entry
    raise NotReady


def _runtime(hass: HomeAssistant):
    rt = _loaded_entry(hass).runtime_data
    if rt.store.db is None:
        raise NotReady
    return rt


def _filters(msg: dict) -> Filters:
    types = msg.get("types") or ()
    return Filters(
        locations=tuple(msg.get("locations") or ()),
        cameras=tuple(msg.get("cameras") or ()),
        types=mask_from_types([t for t in types if t != ALARM]),
        alarm=ALARM in types,
        day_from=msg.get("day_from"),
        day_to=msg.get("day_to"),
    )


def encode_cursor(ts: int, eid: int) -> str:
    return base64.urlsafe_b64encode(f"{ts}:{eid}".encode()).decode().rstrip("=")


def decode_cursor(c: str) -> tuple[int, int]:
    try:
        raw = base64.urlsafe_b64decode(c + "=" * (-len(c) % 4)).decode()
        ts, eid = raw.split(":")
        return int(ts), int(eid)
    except (ValueError, UnicodeDecodeError) as err:
        raise vol.Invalid("bad cursor") from err


class Presenter:
    """Turns DB rows into the Event JSON of SPEC §5.1, signing links for one connection."""

    def __init__(self, hass: HomeAssistant, rt, connection: websocket_api.ActiveConnection) -> None:
        self.hass, self.rt, self.connection = hass, rt, connection
        self.ttl = timedelta(minutes=rt.settings.link_ttl_min)
        self.exp = int(time.time() + self.ttl.total_seconds())

    def sign(self, path: str) -> str:
        return async_sign_path(
            self.hass, path, self.ttl, refresh_token_id=self.connection.refresh_token_id
        )

    def _crop_state(self, f: dict) -> dict[str, str]:
        """Smart-crop status for the card's per-thumbnail indicator: pending | crop | none | error.
        Nothing when smart crops are off."""
        cache = self.rt.cache
        if not (cache and cache.smart):
            return {}
        return {"crop": f.get("detect") or "pending"}

    def event(self, ev: dict, files: list[dict], *, detail: bool = False) -> dict[str, Any]:
        clip = next((f for f in files if f["kind"] == "clip"), None)
        stills = [f for f in files if f["kind"] == "still"]
        flags = 0
        for f in files:
            flags |= f["flags"]
        if stills:
            thumbs = [
                {
                    "id": s["id"],
                    "kind": "still",
                    "src": self.sign(STILL_URL.format(s["id"])),
                    **self._crop_state(s),
                }
                for s in stills
            ]
        elif clip:
            thumbs = [
                {
                    "id": clip["id"],
                    "kind": "poster",
                    "src": self.sign(POSTER_URL.format(ev["key"])),
                    **self._crop_state(clip),
                }
            ]
        else:
            thumbs = []
        out: dict[str, Any] = {
            "key": ev["key"],
            "ts": ev["ts"],
            "day": ev["day"],
            "time": datetime.fromtimestamp(ev["ts"], self.rt.tz).strftime("%H:%M"),
            "camera": ev["camera"],
            "location": ev["location"],
            "types": types_from_mask(ev["types"]),
            "has_clip": clip is not None,
            "duration": clip["duration"] if clip else None,
            "square": bool(clip and clip["width"] and clip["width"] == clip["height"]),
            "codec": clip["codec"] if clip else None,
            "thumbs": thumbs,
            "thumbs_exp": self.exp,
            "flags": [n for b, n in FLAG_NAMES.items() if flags & b],
        }
        if detail and clip:
            out["clip"] = {
                k: clip[k]
                for k in ("id", "duration", "width", "height", "codec", "codec_tag", "size")
            }
            out["clip"]["moov_first"] = (
                bool(clip["moov_first"]) if clip["moov_first"] is not None else None
            )
        return out

    async def events(self, rows: list[dict], *, detail: bool = False) -> list[dict]:
        files = await self.rt.store.call("files_for_events", [r["id"] for r in rows])
        texts = await self.rt.store.call("descriptions_for", [r["key"] for r in rows])
        out = [self.event(r, files[r["id"]], detail=detail) for r in rows]
        for ev in out:
            if text := texts.get(ev["key"]):
                ev["description"] = text
        return out


async def _alarms(rt, f: Filters, rows: list[dict], more: bool, before) -> list[dict]:
    """The alarm changes that belong on this page of events: from its oldest event (or from the
    beginning, on the last page) up to where the previous page stopped."""
    if rt.alarm is None or not f.alarms:
        return []
    found = await rt.store.call(
        "list_alarms",
        rt.alarm.entities,
        f,
        rows[-1]["ts"] if more and rows else None,
        before[0] if before else None,
        MAX_ALARMS,
    )
    return [rt.alarm.present(a) for a in found]


def _not_ready(connection, msg) -> None:
    connection.send_error(
        msg["id"],
        "not_ready",
        "Vigie is not set up or not loaded",
        translation_key="not_ready",
        translation_domain=DOMAIN,
    )


# --------------------------------------------------------------------------- commands
@websocket_api.websocket_command({vol.Required("type"): "vigie/config"})
@websocket_api.async_response
async def ws_config(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
    except NotReady:
        _not_ready(connection, msg)
        return
    s = rt.settings
    p = rt.indexer.progress
    cams = sorted(set(s.cameras))
    connection.send_result(
        msg["id"],
        {
            "version": VERSION,
            # HA's storage may sort dict keys: the known locations first, then the others
            "locations": [
                {
                    "key": k,
                    "name": s.locations[k],
                    "icon": LOCATION_ICONS.get(k, DEFAULT_LOCATION_ICON),
                }
                for k in sorted(
                    s.locations,
                    key=lambda k: (list(LOCATION_ICONS).index(k) if k in LOCATION_ICONS else 99, k),
                )
            ],
            "types": [{"key": t, "icon": TYPE_ICONS[t]} for t in TYPES],
            "alarm": rt.alarm is not None,
            "cameras": cams,
            "can_delete": connection.user.is_admin and rt.trash is not None and rt.trash.enabled,
            "trash_problem": rt.trash.problem if rt.trash else None,
            "retention_days": s.retention_days,
            "link_ttl_s": s.link_ttl_min * 60,
            "time_zone": str(rt.tz),
            "index": {"phase": p.phase, "progress": p.progress},
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "vigie/events",
        vol.Optional("limit", default=40): vol.All(int, vol.Range(min=1, max=MAX_LIMIT)),
        vol.Exclusive("before", "cursor"): str,
        vol.Exclusive("after", "cursor"): str,
        # re-sign the thumbnails of specific events (the card refreshes expiring links)
        vol.Exclusive("keys", "cursor"): vol.All([str], vol.Length(min=1, max=MAX_LIMIT)),
        **_FILTER_SCHEMA,
    }
)
@websocket_api.async_response
async def ws_events(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
    except NotReady:
        _not_ready(connection, msg)
        return
    try:
        before = decode_cursor(msg["before"]) if "before" in msg else None
        after = decode_cursor(msg["after"]) if "after" in msg else None
    except vol.Invalid:
        connection.send_error(msg["id"], "invalid_format", "bad cursor")
        return
    alarms: list[dict] = []
    if "keys" in msg:
        rows, more = await rt.store.call("events_by_keys", msg["keys"]), False
    else:
        f = _filters(msg)
        rows, more = await rt.store.call("list_events", f, msg["limit"], before, after)
        if after is None:
            alarms = await _alarms(rt, f, rows, more, before)
    events = await Presenter(hass, rt, connection).events(rows)
    connection.send_result(
        msg["id"],
        {
            "events": events,
            "alarms": alarms,
            "next_cursor": encode_cursor(rows[-1]["ts"], rows[-1]["id"]) if rows else None,
            "prev_cursor": encode_cursor(rows[0]["ts"], rows[0]["id"]) if rows else None,
            "has_more": more,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "vigie/days",
        vol.Required("from"): _DAY,
        vol.Required("to"): _DAY,
        **{k: v for k, v in _FILTER_SCHEMA.items() if k not in ("day_from", "day_to")},
    }
)
@websocket_api.async_response
async def ws_days(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
    except NotReady:
        _not_ready(connection, msg)
        return
    d0 = datetime.strptime(msg["from"], "%Y-%m-%d")
    d1 = datetime.strptime(msg["to"], "%Y-%m-%d")
    if d1 < d0 or (d1 - d0).days > 400:
        connection.send_error(msg["id"], "invalid_format", "range must be 0-400 days")
        return
    f = _filters({**msg, "day_from": msg["from"], "day_to": msg["to"]})
    res = await rt.store.call("day_counts", f)
    if rt.alarm and f.alarms:
        extra = await rt.store.call("alarm_day_counts", rt.alarm.entities, f)
        for day, n in extra.items():
            res["days"][day] = res["days"].get(day, 0) + n
    connection.send_result(msg["id"], res)


@websocket_api.websocket_command({vol.Required("type"): "vigie/event", vol.Required("key"): str})
@websocket_api.async_response
async def ws_event(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
    except NotReady:
        _not_ready(connection, msg)
        return
    ev = await rt.store.call("event_by_key", msg["key"])
    if ev is None:
        connection.send_error(
            msg["id"],
            "not_found",
            "event not found",
            translation_key="event_not_found",
            translation_domain=DOMAIN,
        )
        return
    [out] = await Presenter(hass, rt, connection).events([ev], detail=True)
    connection.send_result(msg["id"], out)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "vigie/sign",
        vol.Required("key"): str,
        vol.Required("what"): vol.In(["clip", "download"]),
    }
)
@websocket_api.async_response
async def ws_sign(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
    except NotReady:
        _not_ready(connection, msg)
        return
    ev = await rt.store.call("event_by_key", msg["key"])
    if ev is None or ev["clip_id"] is None:
        connection.send_error(
            msg["id"],
            "not_found",
            "no clip for this event",
            translation_key="clip_not_found",
            translation_domain=DOMAIN,
        )
        return
    path = CLIP_URL.format(ev["clip_id"])
    if msg["what"] == "download":
        path += "?download=1"
    p = Presenter(hass, rt, connection)
    connection.send_result(msg["id"], {"url": p.sign(path), "expires_at": p.exp})


@websocket_api.websocket_command({vol.Required("type"): "vigie/status"})
@websocket_api.async_response
async def ws_status(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
    except NotReady:
        _not_ready(connection, msg)
        return
    p = rt.indexer.progress
    connection.send_result(
        msg["id"],
        {
            "version": VERSION,
            "watch_mode": rt.watch_mode,
            "index": {k: v for k, v in p.as_dict().items() if k != "stats"},
            "stats": p.stats,
            "batches": {
                k: {
                    "n": v[0],
                    "avg_ms": round(v[1] / v[0] * 1000, 1),
                    "max_ms": round(v[2] * 1000, 1),
                }
                for k, v in rt.indexer.batch_stats.items()
                if v[0]
            },
            "errors": rt.errors[-10:],
        },
    )


@websocket_api.websocket_command({vol.Required("type"): "vigie/subscribe", **_FILTER_SCHEMA})
@websocket_api.async_response
async def ws_subscribe(hass: HomeAssistant, connection, msg) -> None:
    try:
        _runtime(hass)  # fail fast if not loaded
    except NotReady:
        _not_ready(connection, msg)
        return
    f = _filters(msg)
    entry_id = _loaded_entry(hass).entry_id
    msg_id = msg["id"]  # runtime is re-resolved on every push: an options change reloads the entry

    async def _push(ch: Changes) -> None:
        if len(ch.added) + len(ch.updated) + len(ch.removed) > BULK_THRESHOLD:
            connection.send_message(websocket_api.event_message(msg_id, {"kind": "bulk"}))
            return
        try:
            rt = _runtime(hass)
        except NotReady:
            return
        ids = list(ch.added | ch.updated)
        rows = await rt.store.call("events_by_ids", ids, f) if ids else []
        events = await Presenter(hass, rt, connection).events(rows)
        for row, ev in zip(rows, events, strict=True):
            kind = "added" if row["id"] in ch.added else "updated"
            connection.send_message(
                websocket_api.event_message(msg_id, {"kind": kind, "event": ev})
            )
        for key in ch.removed:
            connection.send_message(
                websocket_api.event_message(msg_id, {"kind": "removed", "key": key})
            )

    @callback
    def on_changes(ch: Changes) -> None:
        hass.async_create_task(_push(ch), eager_start=True)

    @callback
    def on_alarm(entry: dict) -> None:
        if f.alarms:
            connection.send_message(
                websocket_api.event_message(msg_id, {"kind": "alarm", "alarm": entry})
            )

    @callback
    def on_progress(p) -> None:
        connection.send_message(
            websocket_api.event_message(
                msg_id, {"kind": "index", "phase": p.phase, "progress": p.progress}
            )
        )

    unsubs = [
        async_dispatcher_connect(hass, SIGNAL_CHANGES.format(entry_id), on_changes),
        async_dispatcher_connect(hass, SIGNAL_PROGRESS.format(entry_id), on_progress),
        async_dispatcher_connect(hass, SIGNAL_ALARM.format(entry_id), on_alarm),
    ]

    @callback
    def unsubscribe() -> None:
        for u in unsubs:
            u()

    connection.subscriptions[msg_id] = unsubscribe
    connection.send_result(msg_id)


# --------------------------------------------------------------------------- trash (admin)
def _trash_error(connection, msg, err: TrashError) -> None:
    code = "not_found" if err.key == "event_not_found" else "home_assistant_error"
    connection.send_error(
        msg["id"], code, str(err), translation_key=err.key, translation_domain=DOMAIN
    )


@websocket_api.websocket_command({vol.Required("type"): "vigie/delete", vol.Required("key"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_delete(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
        n = await rt.trash.async_delete(msg["key"], connection.user.id)
    except NotReady:
        _not_ready(connection, msg)
    except TrashError as err:
        _trash_error(connection, msg, err)
    else:
        connection.send_result(msg["id"], {"trashed": n})


@websocket_api.websocket_command({vol.Required("type"): "vigie/restore", vol.Required("key"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_restore(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
        n = await rt.trash.async_restore(msg["key"], connection.user.id)
    except NotReady:
        _not_ready(connection, msg)
    except TrashError as err:
        _trash_error(connection, msg, err)
    else:
        connection.send_result(msg["id"], {"restored": n})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "vigie/trash",
        vol.Optional("limit", default=40): vol.All(int, vol.Range(min=1, max=MAX_LIMIT)),
        vol.Optional("before"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_trash(hass: HomeAssistant, connection, msg) -> None:
    try:
        rt = _runtime(hass)
    except NotReady:
        _not_ready(connection, msg)
        return
    try:
        before = decode_cursor(msg["before"]) if "before" in msg else None
    except vol.Invalid:
        connection.send_error(msg["id"], "invalid_format", "bad cursor")
        return
    rows = await rt.store.call("trashed_events", msg["limit"] + 1, before)
    more = len(rows) > msg["limit"]
    rows = rows[: msg["limit"]]
    files = await rt.store.call("trashed_files_of_events", [r["id"] for r in rows])
    p = Presenter(hass, rt, connection)
    days = rt.settings.retention_days
    events = []
    for r in rows:
        ev = p.event(r, files[r["id"]])
        ev["thumbs"] = []  # trashed files aren't served; the list shows badges + time only
        ev["trashed_at"] = r["trashed_at"]
        ev["purge_at"] = r["trashed_at"] + days * 86400 if days > 0 else None
        events.append(ev)
    connection.send_result(
        msg["id"],
        {
            "events": events,
            "next_cursor": encode_cursor(rows[-1]["trashed_at"], rows[-1]["id"]) if rows else None,
            "has_more": more,
            "retention_days": days,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "vigie/purge",
        vol.Exclusive("key", "what"): str,
        vol.Exclusive("all", "what"): True,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_purge(hass: HomeAssistant, connection, msg) -> None:
    if "key" not in msg and not msg.get("all"):
        connection.send_error(msg["id"], "invalid_format", "give key or all")
        return
    try:
        rt = _runtime(hass)
        n = await rt.trash.async_purge(
            msg.get("key"), connection.user.id, everything=bool(msg.get("all"))
        )
    except NotReady:
        _not_ready(connection, msg)
    except TrashError as err:
        _trash_error(connection, msg, err)
    else:
        connection.send_result(msg["id"], {"deleted": n})


@callback
def async_register(hass: HomeAssistant) -> None:
    for cmd in (
        ws_config,
        ws_events,
        ws_days,
        ws_event,
        ws_sign,
        ws_status,
        ws_subscribe,
        ws_delete,
        ws_restore,
        ws_trash,
        ws_purge,
    ):
        websocket_api.async_register_command(hass, cmd)
