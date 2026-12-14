"""Compare mp4probe with ffprobe on every pool clip (devbox). Prints mismatches and stats."""

import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, "/work")
from custom_components.vigie.mp4probe import probe_mp4  # noqa: E402

pool = Path(sys.argv[1] if len(sys.argv) > 1 else "/media/.vigie-testpool")
bad = 0
max_read = 0
clips = sorted(pool.glob("*.mp4"))
for p in clips:
    out = json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", "-show_entries",
         "stream=codec_name,codec_tag_string,width,height:format=duration", str(p)],
        capture_output=True, text=True, check=True).stdout)
    s = out["streams"][0]
    trace = subprocess.run(["ffprobe", "-v", "trace", str(p)], capture_output=True, text=True).stderr
    i_moov, i_mdat = trace.find("type:'moov'"), trace.find("type:'mdat'")
    ff_moov_first = i_moov < i_mdat
    mine = probe_mp4(str(p))
    max_read = max(max_read, mine.bytes_read)
    exp = (s["codec_tag_string"], s["width"], s["height"], round(float(out["format"]["duration"])), ff_moov_first)
    got = (mine.codec_tag, mine.width, mine.height, round(mine.duration or 0), mine.moov_first)
    if exp != got:
        bad += 1
        print("MISMATCH", p.name, "ffprobe", exp, "mp4probe", got)
print(f"{len(clips)} clips checked, {bad} mismatches, max bytes read {max_read}")
tags = {}
for p in clips:
    m = probe_mp4(str(p))
    k = f"{m.codec_tag}/{'moov-first' if m.moov_first else 'moov-last'}"
    tags[k] = tags.get(k, 0) + 1
print(tags)
