"""Minimal MP4/ISO-BMFF header reader (SPEC §3.2). Pure Python, blocking: run in the executor.

Reads only box headers and the small leaf boxes it needs, seeking over everything else,
so a typical clip costs a few KB of reads, whether the moov box is at the start or the end.
"""

from __future__ import annotations

import struct
from dataclasses import dataclass
from typing import BinaryIO

_CONTAINERS = {b"moov", b"trak", b"mdia", b"minf", b"stbl"}
_CODECS = {b"avc1": "h264", b"avc3": "h264", b"hvc1": "hevc", b"hev1": "hevc"}
MAX_BOXES = 4096  # guards against garbage files


class ProbeError(Exception):
    """Not a readable MP4."""


@dataclass(slots=True)
class Mp4Info:
    duration: float | None
    width: int | None
    height: int | None
    codec: str | None  # h264 | hevc | other fourcc
    codec_tag: str | None  # avc1 | hvc1 | hev1 | ...
    moov_first: bool
    bytes_read: int


class _Reader:
    def __init__(self, f: BinaryIO, size: int) -> None:
        self.f, self.size, self.read_bytes, self.boxes = f, size, 0, 0

    def read(self, offset: int, n: int) -> bytes:
        self.f.seek(offset)
        data = self.f.read(n)
        self.read_bytes += len(data)
        return data

    def boxes_in(self, start: int, end: int):
        pos = start
        while pos + 8 <= end:
            self.boxes += 1
            if self.boxes > MAX_BOXES:
                raise ProbeError("too many boxes")
            hdr = self.read(pos, 16)
            if len(hdr) < 8:
                raise ProbeError("truncated box header")
            size, typ = struct.unpack(">I4s", hdr[:8])
            head = 8
            if size == 1:
                if len(hdr) < 16:
                    raise ProbeError("truncated largesize")
                size = struct.unpack(">Q", hdr[8:16])[0]
                head = 16
            elif size == 0:
                size = end - pos
            if size < head or pos + size > end + 8:  # tolerate tiny overrun at EOF
                raise ProbeError(f"bad box size for {typ!r}")
            yield typ, pos, head, min(pos + size, end)
            pos += size


def probe_mp4(path: str) -> Mp4Info:
    with open(path, "rb") as f:
        f.seek(0, 2)
        size = f.tell()
        if size < 16:
            raise ProbeError("file too small")
        r = _Reader(f, size)
        moov = mdat = None
        first_type = True
        for typ, pos, head, end in r.boxes_in(0, size):
            if first_type and typ not in (b"ftyp", b"styp", b"free", b"skip", b"wide"):
                raise ProbeError("not an ISO-BMFF file")
            first_type = False
            if typ == b"moov" and moov is None:
                moov = (pos, head, end)
            elif typ == b"mdat" and mdat is None:
                mdat = pos
            if moov and mdat is not None:
                break
        if moov is None:
            raise ProbeError("no moov box")
        moov_first = mdat is None or moov[0] < mdat

        info = {"duration": None, "width": None, "height": None, "codec": None, "tag": None}
        _walk(r, moov[0] + moov[1], moov[2], info, track={})
        return Mp4Info(
            duration=info["duration"],
            width=info["width"],
            height=info["height"],
            codec=info["codec"],
            codec_tag=info["tag"],
            moov_first=moov_first,
            bytes_read=r.read_bytes,
        )


def _walk(r: _Reader, start: int, end: int, info: dict, track: dict) -> None:
    for typ, pos, head, bend in r.boxes_in(start, end):
        body = pos + head
        if typ == b"mvhd":
            data = r.read(body, 32)
            ver = data[0]
            if ver == 1:
                timescale, duration = struct.unpack(">IQ", data[20:32])
            else:
                timescale, duration = struct.unpack(">II", data[12:20])
            if timescale:
                info["duration"] = round(duration / timescale, 3)
        elif typ == b"trak":
            t: dict = {}
            _walk(r, body, bend, info, t)
            if t.get("handler") == b"vide" and info["codec"] is None:
                info["codec"], info["tag"] = t.get("codec"), t.get("tag")
                info["width"] = t.get("sw") or t.get("tw")
                info["height"] = t.get("sh") or t.get("th")
        elif typ == b"tkhd":
            ver = r.read(body, 1)[0]
            off = body + (84 if ver == 0 else 96) - 8
            wh = r.read(off, 8)
            if len(wh) == 8:
                w, h = struct.unpack(">II", wh)
                track["tw"], track["th"] = w >> 16, h >> 16
        elif typ == b"hdlr":
            track["handler"] = r.read(body + 8, 4)
        elif typ == b"stsd":
            data = r.read(body, 8 + 8 + 32)
            if len(data) >= 16:
                fourcc = data[12:16]
                track["tag"] = fourcc.decode("latin-1")
                track["codec"] = _CODECS.get(fourcc, track["tag"])
                if len(data) >= 16 + 28:
                    track["sw"], track["sh"] = struct.unpack(">HH", data[16 + 24 : 16 + 28])
        elif typ in _CONTAINERS:
            _walk(r, body, bend, info, track)
