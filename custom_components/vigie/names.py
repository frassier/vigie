"""File name parser (SPEC §3.1). Pure: no I/O, no Home Assistant imports.

<Camera name>_<NN>_<YYYYMMDDHHMMSS>[_<location>][_<type>...].(mp4|jpg|jpeg)
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from datetime import datetime, timedelta, tzinfo

TYPES: tuple[str, ...] = ("person", "car", "cat", "package", "visitor", "motion")
TYPE_BITS: dict[str, int] = {t: 1 << i for i, t in enumerate(TYPES)}
MOTION_BIT = TYPE_BITS["motion"]

# flags
FLAG_ODD_DATE = 1
FLAG_UNMAPPED_CAMERA = 2
FLAG_NO_TAGS = 4
FLAG_PROBE_FAILED = 8
FLAG_NAMES = {
    FLAG_ODD_DATE: "odd_date",
    FLAG_UNMAPPED_CAMERA: "unmapped_camera",
    FLAG_NO_TAGS: "no_tags",
    FLAG_PROBE_FAILED: "probe_failed",
}

MIN_YEAR = 2015
_RE = re.compile(
    r"^(?P<camera>.+?)_(?P<channel>\d{2})_(?P<ts>\d{14})(?:_(?P<tags>[A-Za-z0-9_]+))?"
    r"\.(?P<ext>mp4|jpe?g)$",
    re.IGNORECASE,
)

DEFAULT_CAMERA_MAP: dict[str, str] = {
    "Garage": "cour",
    "Abri de jardin": "abri",
    "Terrasse": "terrasse",
    "Reolink Video Doorbell": "sonnette",
}


class SkipFile(Exception):
    """The file is not indexed. `reason` is a stable key (bad_name, bad_timestamp)."""

    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


@dataclass(slots=True)
class Parsed:
    name: str
    kind: str  # "clip" | "still"
    camera: str
    location: str
    ts: int  # UTC epoch seconds
    day: str  # local YYYY-MM-DD
    types: int  # bitmask
    flags: int = 0
    extra_tags: list[str] = field(default_factory=list)

    @property
    def type_list(self) -> list[str]:
        return types_from_mask(self.types)


def types_from_mask(mask: int) -> list[str]:
    return [t for t in TYPES if mask & TYPE_BITS[t]]


def mask_from_types(types: list[str] | tuple[str, ...]) -> int:
    m = 0
    for t in types:
        m |= TYPE_BITS[t]
    return m


def slugify(text: str) -> str:
    s = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_") or "camera"


def local_to_epoch(local: datetime, tz: tzinfo) -> int:
    """Interpret a naive local time in tz. Ambiguous → fold=0 (first). Nonexistent → +1 h."""
    aware = local.replace(tzinfo=tz, fold=0)
    # Detect a nonexistent time (spring-forward gap): round-tripping changes the wall clock.
    back = datetime.fromtimestamp(aware.timestamp(), tz).replace(tzinfo=None)
    if back != local:
        aware = (local + timedelta(hours=1)).replace(tzinfo=tz, fold=0)
    return int(aware.timestamp())


def parse_name(
    name: str,
    tz: tzinfo,
    camera_map: dict[str, str],
    known_locations: set[str] | None = None,
    now_epoch: int | None = None,
) -> Parsed:
    """Parse a file name or raise SkipFile."""
    if name.startswith("."):
        raise SkipFile("bad_name")
    m = _RE.match(name)
    if not m:
        raise SkipFile("bad_name")
    camera = m["camera"].strip()
    if not camera:
        raise SkipFile("bad_name")
    try:
        local = datetime.strptime(m["ts"], "%Y%m%d%H%M%S")
    except ValueError as err:
        raise SkipFile("bad_timestamp") from err

    locations = set(known_locations or ()) | set(camera_map.values())
    flags = 0
    tokens = [t for t in (m["tags"] or "").lower().split("_") if t]
    location: str | None = None
    if tokens and tokens[0] in locations:
        location = tokens.pop(0)
    mask, extra = 0, []
    for tok in tokens:
        if tok in TYPE_BITS:
            mask |= TYPE_BITS[tok]
        elif tok in locations and location is None:
            location = tok
        else:
            extra.append(tok)
    if mask == 0:
        mask = MOTION_BIT
        flags |= FLAG_NO_TAGS
    if location is None:
        mapped = camera_map.get(camera)
        if mapped is None:
            location = slugify(camera)
            flags |= FLAG_UNMAPPED_CAMERA
        else:
            location = mapped
    elif camera not in camera_map:
        flags |= FLAG_UNMAPPED_CAMERA

    ts = local_to_epoch(local, tz)
    if local.year < MIN_YEAR or (now_epoch is not None and ts > now_epoch + 86_400):
        flags |= FLAG_ODD_DATE
    day = datetime.fromtimestamp(ts, tz).strftime("%Y-%m-%d")
    kind = "clip" if m["ext"].lower() == "mp4" else "still"
    return Parsed(
        name=name,
        kind=kind,
        camera=camera,
        location=location,
        ts=ts,
        day=day,
        types=mask,
        flags=flags,
        extra_tags=extra,
    )
