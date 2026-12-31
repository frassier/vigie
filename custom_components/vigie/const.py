"""Constants and defaults (SPEC §3.4, §4.8)."""

from __future__ import annotations

from typing import Final

DOMAIN: Final = "vigie"
VERSION: Final = "0.5.0"

# config entry data
CONF_MEDIA_DIR: Final = "media_dir"
CONF_TRASH_DIR: Final = "trash_dir"
CONF_CACHE_DIR: Final = "cache_dir"
CONF_CAMERAS: Final = "cameras"  # {camera name: location key}
CONF_LOCATIONS: Final = "locations"  # {location key: display name}

# options
OPT_RETENTION_DAYS: Final = "retention_days"
OPT_LINK_TTL_MIN: Final = "link_ttl_min"
OPT_CACHE_CAP_GB: Final = "cache_cap_gb"
OPT_BACKGROUND_JOBS: Final = "background_jobs"
OPT_RECONCILE_MIN: Final = "reconcile_min"
OPT_DEFAULT_CLIP_S: Final = "default_clip_s"
OPT_WATCH_MODE: Final = "watch_mode"  # inotify | polling
OPT_SMART_CROP: Final = "smart_crop"  # crop small thumbnails around the detected subject
OPT_ALARMS: Final = "alarm_entities"  # alarm panels whose changes are shown in the timeline
OPT_AI_ENTITY: Final = "ai_entity"  # AI Task entity that describes new events ("" = off)
OPT_AI_DAILY: Final = "ai_daily_limit"

DEFAULT_MEDIA_DIR: Final = "/media/reolink/sorted"
DEFAULT_TRASH_DIR: Final = "/media/reolink/trash"
DEFAULT_CACHE_DIR: Final = "/media/reolink/.cache/vigie"
DEFAULT_CAMERAS: Final = {
    "Garage": "cour",
    "Abri de jardin": "abri",
    "Terrasse": "terrasse",
    "Reolink Video Doorbell": "sonnette",
}
DEFAULT_LOCATIONS: Final = {
    "cour": "Cour",
    "abri": "Abri de jardin",
    "terrasse": "Terrasse",
    "sonnette": "Sonnette",
}
DEFAULT_OPTIONS: Final = {
    OPT_RETENTION_DAYS: 30,
    OPT_LINK_TTL_MIN: 60,
    OPT_CACHE_CAP_GB: 20,
    OPT_BACKGROUND_JOBS: True,
    OPT_RECONCILE_MIN: 10,
    OPT_DEFAULT_CLIP_S: 60,
    OPT_WATCH_MODE: "inotify",
    OPT_SMART_CROP: True,
    OPT_ALARMS: [],
    OPT_AI_ENTITY: "",
    OPT_AI_DAILY: 150,
}

LOCATION_ICONS: Final = {
    "cour": "mdi:gate",
    "abri": "mdi:home-roof",
    "terrasse": "mdi:table-chair",
    "sonnette": "mdi:doorbell-video",
}
DEFAULT_LOCATION_ICON: Final = "mdi:cctv"

TYPE_ICONS: Final = {
    "person": "mdi:walk",
    "car": "mdi:car",
    "cat": "mdi:paw",
    "package": "mdi:package-variant-closed",
    "visitor": "mdi:doorbell",
    "motion": "mdi:motion",  # not motion-sensor: its figure looked like "person"
}

SIGNAL_CHANGES: Final = "vigie_changes_{}"  # .format(entry_id)
SIGNAL_PROGRESS: Final = "vigie_progress_{}"
SIGNAL_ALARM: Final = "vigie_alarm_{}"

# Home Assistant event, one per clip that has just arrived: for notification automations
EVENT_NEW_CLIP: Final = "vigie_new_clip"


def parse_mapping(text: str) -> dict[str, str]:
    """'Garage = cour' lines -> {'Garage': 'cour'}. Raises ValueError with the bad line."""
    out: dict[str, str] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if "=" not in line:
            raise ValueError(line)
        k, v = (s.strip() for s in line.split("=", 1))
        if not k or not v:
            raise ValueError(line)
        out[k] = v
    return out


def format_mapping(mapping: dict[str, str]) -> str:
    return "\n".join(f"{k} = {v}" for k, v in mapping.items())
