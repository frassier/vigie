"""Diagnostics (SPEC §4.9). Camera names are redacted; no URLs, no tokens."""

from __future__ import annotations

import re
from typing import Any

from homeassistant.core import HomeAssistant

from . import VigieConfigEntry
from .const import CONF_CAMERAS, OPT_AI_ENTITY, OPT_ALARMS, VERSION

_UNKNOWN_RE = re.compile(r"(?<![\w-])[\w-]+(?=_\d{2}_\d{14})")


def redact_names(text: str, cameras: dict[str, str]) -> str:
    """'Garage_00_2026…_cour_person.mp4' -> 'cour_00_2026…_cour_person.mp4' (camera -> location).

    Known camera names (which may contain spaces) are replaced exactly, longest first;
    any other name in front of `_NN_<timestamp>` becomes 'camera'.
    """
    for cam in sorted(cameras, key=len, reverse=True):
        text = re.sub(re.escape(cam) + r"(?=_\d{2}_\d{14})", cameras[cam], text)
    known = set(cameras.values())
    return _UNKNOWN_RE.sub(lambda m: m[0] if m[0] in known else "camera", text)


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: VigieConfigEntry
) -> dict[str, Any]:
    rt = entry.runtime_data
    cams: dict[str, str] = entry.data[CONF_CAMERAS]
    p = rt.indexer.progress
    db = rt.store

    by_kind = await db.run(
        lambda: [
            dict(r)
            for r in db.db.conn.execute(
                "SELECT kind, location, COUNT(*) AS n FROM files WHERE state='active'"
                " GROUP BY kind, location ORDER BY kind, location"
            )
        ]
    )
    by_type = await db.run(
        lambda: [
            dict(r)
            for r in db.db.conn.execute(
                "SELECT types, COUNT(*) AS n FROM events WHERE state='active' GROUP BY types"
                " ORDER BY n DESC LIMIT 20"
            )
        ]
    )
    skipped = await db.run(
        lambda: [
            dict(r)
            for r in db.db.conn.execute(
                "SELECT name, reason FROM skipped ORDER BY seen_at DESC LIMIT 50"
            )
        ]
    )
    journal = await db.call("journal_last", 20)
    flags = await db.run(
        lambda: dict(
            db.db.conn.execute(
                "SELECT 'odd_date', COUNT(*) FROM files WHERE flags & 1 AND state='active' UNION ALL"
                " SELECT 'unmapped_camera', COUNT(*) FROM files WHERE flags & 2 AND state='active' UNION ALL"
                " SELECT 'no_tags', COUNT(*) FROM files WHERE flags & 4 AND state='active' UNION ALL"
                " SELECT 'probe_failed', COUNT(*) FROM files WHERE flags & 8 AND state='active'"
            ).fetchall()
        )
    )
    codecs = await db.run(
        lambda: [
            dict(r)
            for r in db.db.conn.execute(
                "SELECT codec, codec_tag, moov_first, COUNT(*) AS n FROM files WHERE kind='clip'"
                " AND state='active' GROUP BY codec, codec_tag, moov_first"
            )
        ]
    )

    return {
        "version": VERSION,
        "settings": {
            "media_dir": rt.settings.media_dir,
            "trash_dir": rt.settings.trash_dir,
            "cache_dir": rt.settings.cache_dir,
            "cameras": {f"camera_{i + 1}": loc for i, loc in enumerate(cams.values())},
            "locations": sorted(rt.settings.locations),
            "options": {
                **entry.options,  # entity ids can hold names: only how many
                OPT_ALARMS: len(rt.settings.alarm_entities),
                OPT_AI_ENTITY: bool(rt.settings.ai_entity),
            },
        },
        "time_zone": str(rt.tz),
        "watch_mode": rt.watch_mode,
        "index": {
            "phase": p.phase,
            "progress": p.progress,
            "files_seen": p.files_seen,
            "stats": p.stats,
            "last_full_scan": p.last_full_scan,
            "last_reconcile": p.last_reconcile,
            "last_error": redact_names(p.last_error or "", cams) or None,
            "timings": p.timings,
            "batches": {
                k: {"n": v[0], "total_s": round(v[1], 3), "max_ms": round(v[2] * 1000, 1)}
                for k, v in rt.indexer.batch_stats.items()
            },
            "files_by_kind_location": by_kind,
            "events_by_types_mask": by_type,
            "flags": flags,
            "codecs": codecs,
        },
        "skipped": [
            {"name": redact_names(s["name"], cams), "reason": s["reason"]} for s in skipped
        ],
        "cache": {
            "enabled": bool(rt.cache and rt.cache.enabled),
            **(rt.cache.stats if rt.cache else {}),
        },
        "descriptions": {
            "today": rt.describer.today if rt.describer else None,
            "last_error": rt.describer.last_error if rt.describer else None,
        },
        "trash": {
            "enabled": bool(rt.trash and rt.trash.enabled),
            "problem": rt.trash.problem if rt.trash else None,
            "retention_days": rt.settings.retention_days,
        },
        "journal": journal,
        "errors": [{**e, "message": redact_names(e["message"], cams)} for e in rt.errors],
    }
