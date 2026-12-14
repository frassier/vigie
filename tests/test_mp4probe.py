"""MP4 reader (SPEC §3.2): agrees with ffprobe on every pool clip, reads little, never crashes."""

from __future__ import annotations

import json
import os
import shutil
import struct
import subprocess
from pathlib import Path

import pytest

from custom_components.vigie.mp4probe import ProbeError, probe_mp4

POOL = Path("/media/.vigie-testpool")
pool_clips = sorted(POOL.glob("*.mp4")) if POOL.is_dir() else []
needs_pool = pytest.mark.skipif(not pool_clips or not shutil.which("ffprobe"),
                                reason="needs the generated pool and ffprobe (devbox)")


def ffprobe(path: Path) -> tuple:
    out = json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-print_format", "json", "-show_entries",
         "stream=codec_tag_string,width,height:format=duration", str(path)],
        capture_output=True, text=True, check=True).stdout)
    s = out["streams"][0]
    trace = subprocess.run(["ffprobe", "-v", "trace", str(path)], capture_output=True, text=True).stderr
    moov_first = trace.find("type:'moov'") < trace.find("type:'mdat'")
    return s["codec_tag_string"], s["width"], s["height"], round(float(out["format"]["duration"])), moov_first


@needs_pool
@pytest.mark.parametrize("clip", pool_clips, ids=lambda p: p.name)
def test_matches_ffprobe(clip):
    info = probe_mp4(str(clip))
    got = (info.codec_tag, info.width, info.height, round(info.duration), info.moov_first)
    assert got == ffprobe(clip)
    assert info.codec == ("hevc" if info.codec_tag in ("hvc1", "hev1") else "h264")
    assert info.bytes_read < 64 * 1024


@pytest.mark.parametrize(
    "data",
    [b"", b"\x00" * 7, b"hello world, not an mp4 at all" * 10,
     struct.pack(">I4s", 8, b"ftyp") + struct.pack(">I4s", 0xFFFFFFF0, b"moov"),
     struct.pack(">I4s", 16, b"ftyp") + b"isom\x00\x00\x00\x00" + struct.pack(">I4s", 1, b"mdat"),
     struct.pack(">I4s", 16, b"ftyp") + b"isom\x00\x00\x00\x00" + struct.pack(">I4s", 8, b"mdat")],
    ids=["empty", "tiny", "text", "huge-box", "bad-largesize", "no-moov"],
)
def test_garbage_raises_probe_error_only(tmp_path, data):
    p = tmp_path / "x.mp4"
    p.write_bytes(data)
    with pytest.raises(ProbeError):
        probe_mp4(str(p))


@needs_pool
def test_truncated_clip_raises_probe_error(tmp_path):
    src = next(c for c in pool_clips if "-fs" not in c.name)  # moov at the end
    p = tmp_path / "cut.mp4"
    p.write_bytes(src.read_bytes()[: os.path.getsize(src) // 2])
    with pytest.raises(ProbeError):
        probe_mp4(str(p))
