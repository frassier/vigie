"""Generate deterministic Reolink-like test media (clips + stills) for Vigie.

Never uses real recordings. Names follow the pipeline format exactly:
    <Camera name>_00_<YYYYMMDDHHMMSS>_<location>_<types...>.(mp4|jpg)

How it works
  1. A small *pool* of distinct media is rendered once with ffmpeg (per location, day/night,
     H.264 with and without faststart, HEVC hev1/hvc1 for the doorbell, a few 30 s clips with
     a running clock for seek tests, and stills at realistic sizes).
  2. Events are generated backwards from --anchor (default: now) at 60-150 per day, and each
     file is a *hardlink* to a pool file (fast, no disk cost).
  3. Odd cases from SPEC §8 are added as real copies, and a manifest (expected parse
     results) is written next to the pool for the tests.

Run inside devbox:
    uv run python tools/gen_testdata.py --count 50000           # full set
    uv run python tools/gen_testdata.py --small                 # 2,000 clips, quick
"""

from __future__ import annotations

import argparse
import json
import os
import random
import shutil
import subprocess
import sys
import time
from collections.abc import Iterable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Europe/Paris")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
TYPES = ["person", "car", "cat", "package", "visitor", "motion"]


@dataclass(frozen=True)
class Cam:
    name: str
    loc: str
    weight: float
    day_rgb: str  # base colour of the scene by day
    hevc: bool = False


CAMERAS = [
    Cam("Garage", "cour", 0.35, "0xB9A47E"),
    Cam("Terrasse", "terrasse", 0.25, "0x9C6B43"),
    Cam("Abri de jardin", "abri", 0.15, "0x5E8C4A"),
    Cam("Reolink Video Doorbell", "sonnette", 0.25, "0x6F7F95", hevc=True),
]


@dataclass
class Pool:
    clips: dict[tuple[str, str], list[Path]] = field(default_factory=dict)  # (loc, day|night)
    stills: dict[tuple[str, str], list[Path]] = field(default_factory=dict)
    long_clips: list[Path] = field(default_factory=list)


# --------------------------------------------------------------------------- ffmpeg
def ff(*args: str) -> None:
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {' '.join(cmd)}\n{res.stderr}")


def shade(hex_rgb: str, f: float) -> str:
    v = int(hex_rgb[2:], 16)
    r, g, b = (v >> 16) & 255, (v >> 8) & 255, v & 255
    r, g, b = (min(255, int(c * f)) for c in (r, g, b))
    return f"0x{r:02X}{g:02X}{b:02X}"


def scene_filter(cam: Cam, night: bool, idx: int, w: int, h: int, dur: float, clock: bool) -> str:
    """A flat scene with a moving 'subject' and a label, IR-gray at night."""
    rnd = random.Random(f"{cam.loc}{night}{idx}")
    base = "0x6A6E72" if night else cam.day_rgb
    subj = "0xE6E6E6" if night else "0x23262B"  # IR: bright subject at night
    sx, sy = rnd.randint(0, w // 2), rnd.randint(h // 5, h // 2)
    sw, sh = max(10, w // 9), max(18, h // 3)  # a tall "person-like" block
    label = f"{cam.loc.upper()} {'NUIT' if night else 'JOUR'} {idx:02d}"
    gy = int(h * rnd.uniform(0.55, 0.7))  # ground line
    wx, ww = rnd.randint(0, w // 2), int(w * rnd.uniform(0.25, 0.45))
    dx = rnd.randint(0, w - w // 8)
    boxes = ",".join([
        f"drawbox=x=0:y={gy}:w={w}:h={h - gy}:color={shade(base, 0.72)}:t=fill",
        f"drawbox=x={wx}:y=0:w={ww}:h={gy}:color={shade(base, 1.18)}:t=fill",
        f"drawbox=x={dx}:y={int(gy * 0.45)}:w={w // 9}:h={gy - int(gy * 0.45)}"
        f":color={shade(base, 0.5)}:t=fill",
        f"drawbox=x=0:y={gy}:w={w}:h={max(1, h // 90)}:color={shade(base, 0.45)}:t=fill",
    ])
    parts = [
        f"color=c={base}:s={w}x{h}:d={dur}:r=10,format=yuv420p,{boxes},noise=alls=5:allf=t[bg]",
        f"color=c={subj}:s={sw}x{sh}:d={dur}:r=10[subj]",
        f"[bg][subj]overlay=x='{sx}+t*{w // 10}':y='{sy}+sin(t*2)*{h // 14}'[v0]",
        f"[v0]drawtext=fontfile={FONT}:text='{label}':x=8:y=8:fontsize={max(9, h // 18)}"
        f":fontcolor=white@0.8:shadowx=1:shadowy=1[v1]",
    ]
    last = "v1"
    if clock:
        parts.append(
            f"[v1]drawtext=fontfile={FONT}:text='%{{pts\\:hms}}':x=w-tw-8:y=h-th-8"
            f":fontsize={max(12, h // 8)}:fontcolor=yellow[v2]"
        )
        last = "v2"
    if night:
        parts.append(f"[{last}]format=gray,format=yuv420p[out]")
    else:
        parts.append(f"[{last}]format=yuv420p[out]")
    return ";".join(parts)


def render_clip(out: Path, cam: Cam, night: bool, idx: int, dur: float, *, hevc: bool,
                faststart: bool, tag: str | None, clock: bool = False) -> None:
    w, h = (512, 512) if hevc else (320, 180)
    graph = scene_filter(cam, night, idx, w, h, dur, clock)
    args = ["-filter_complex", graph, "-map", "[out]", "-t", str(dur)]
    if hevc:
        args += ["-c:v", "libx265", "-preset", "ultrafast", "-x265-params", "log-level=error"]
    else:
        args += ["-c:v", "libx264", "-preset", "veryfast", "-profile:v", "main"]
    if tag:
        args += ["-tag:v", tag]
    if faststart:
        args += ["-movflags", "+faststart"]
    ff(*args, str(out))


def render_still(out: Path, cam: Cam, night: bool, idx: int) -> None:
    w, h = (1024, 1024) if cam.hevc else (1280, 720)
    graph = scene_filter(cam, night, idx, w, h, 1, False)
    ff("-filter_complex", graph, "-map", "[out]", "-frames:v", "1", "-q:v", "4", str(out))


def build_pool(pool_dir: Path, scenes: int) -> Pool:
    pool = Pool()
    pool_dir.mkdir(parents=True, exist_ok=True)
    jobs = []
    for cam in CAMERAS:
        for tod in ("day", "night"):
            night = tod == "night"
            clips, stills = [], []
            for i in range(scenes):
                if cam.hevc:
                    tag = "hev1" if i % 3 else "hvc1"  # mostly hev1, like many cameras
                    faststart = i % 2 == 0
                    p = pool_dir / f"{cam.loc}-{tod}-{i:02d}-hevc-{tag}{'-fs' if faststart else ''}.mp4"
                    jobs.append((render_clip, p, cam, night, i, 3.0,
                                 {"hevc": True, "faststart": faststart, "tag": tag}))
                else:
                    faststart = i % 2 == 0  # half have moov at the end
                    p = pool_dir / f"{cam.loc}-{tod}-{i:02d}-h264{'-fs' if faststart else ''}.mp4"
                    jobs.append((render_clip, p, cam, night, i, 3.0,
                                 {"hevc": False, "faststart": faststart, "tag": None}))
                clips.append(p)
                for k in range(2):
                    sp = pool_dir / f"{cam.loc}-{tod}-{i:02d}-still{k}.jpg"
                    jobs.append((render_still, sp, cam, night, i * 10 + k, None, None))
                    stills.append(sp)
            pool.clips[(cam.loc, tod)] = clips
            pool.stills[(cam.loc, tod)] = stills
    # long clips with a running clock (seek tests)
    for cam in CAMERAS[:1] + CAMERAS[3:]:
        p = pool_dir / f"{cam.loc}-long-30s{'-hevc' if cam.hevc else ''}.mp4"
        jobs.append((render_clip, p, cam, False, 99, 30.0,
                     {"hevc": cam.hevc, "faststart": False, "tag": "hev1" if cam.hevc else None,
                      "clock": True}))
        pool.long_clips.append(p)

    todo = [j for j in jobs if not j[1].exists()]
    print(f"pool: {len(jobs)} files, {len(todo)} to render", flush=True)

    def run(job):
        fn, path, cam, night, idx, dur, kw = job
        tmp = path.with_suffix(".tmp" + path.suffix)
        if fn is render_clip:
            fn(tmp, cam, night, idx, dur, **kw)
        else:
            fn(tmp, cam, night, idx)
        tmp.replace(path)

    with ThreadPoolExecutor(max_workers=os.cpu_count() or 4) as ex:
        list(ex.map(run, todo))
    return pool


# --------------------------------------------------------------------------- events
def pick_types(rnd: random.Random, loc: str) -> list[str]:
    t = set()
    if rnd.random() < 0.42:
        t.add("person")
    if loc == "cour" and rnd.random() < 0.30:
        t.add("car")
    if rnd.random() < 0.18:
        t.add("cat")
    if loc == "sonnette":
        if rnd.random() < 0.06:
            t.add("package")
        if rnd.random() < 0.10:
            t |= {"visitor", "person"}
    if not t:
        t.add("motion")
    return [x for x in TYPES if x in t]


def hour_weights() -> list[float]:
    # quiet nights, busy mornings/evenings
    return [1, 0.6, 0.4, 0.3, 0.3, 0.6, 1.5, 3, 4, 3, 2.5, 2.5, 3, 3, 2.5, 2.5, 3, 4, 4.5, 4, 3, 2.5, 2, 1.5]


def fmt_ts(dt: datetime) -> str:
    return dt.strftime("%Y%m%d%H%M%S")


def link(src: Path, dst: Path) -> None:
    try:
        os.link(src, dst)
    except FileExistsError:
        pass
    except OSError:
        shutil.copyfile(src, dst)


def generate(out: Path, pool: Pool, count: int, anchor: datetime, seed: int,
             stills_days: int, manifest: dict) -> int:
    rnd = random.Random(seed)
    hw = hour_weights()
    made = 0
    day = anchor.date()
    used: set[str] = set()
    per_cam_stats: dict[str, int] = {}
    while made < count:
        n = rnd.randint(60, 150)
        if day == anchor.date():  # today: only up to the anchor time
            n = max(5, int(n * (anchor.hour + anchor.minute / 60) / 24))
        for _ in range(n):
            if made >= count:
                break
            cam = rnd.choices(CAMERAS, weights=[c.weight for c in CAMERAS])[0]
            hour = rnd.choices(range(24), weights=hw)[0]
            dt = datetime(day.year, day.month, day.day, hour, rnd.randint(0, 59),
                          rnd.randint(0, 59), tzinfo=TZ)
            if dt > anchor:
                continue
            types = pick_types(rnd, cam.loc)
            tod = "night" if hour < 7 or hour >= 19 else "day"
            name = f"{cam.name}_00_{fmt_ts(dt)}_{cam.loc}_{'_'.join(types)}.mp4"
            if name in used:
                continue
            used.add(name)
            src = rnd.choice(pool.clips[(cam.loc, tod)])
            link(src, out / name)
            made += 1
            per_cam_stats[cam.loc] = per_cam_stats.get(cam.loc, 0) + 1
            # stills: frequent on recent days, rarer before (the feature is "coming soon")
            recent = (anchor.date() - day).days < stills_days
            if rnd.random() < (0.7 if recent else 0.08):
                k = rnd.choices([1, 2, 3, 4, 6], weights=[40, 25, 15, 12, 8])[0]
                offsets = sorted(rnd.sample(range(0, 4), min(k, 4)))
                if k > 4:  # more stills than seconds: allow same-second via later window
                    offsets += [3] * (k - 4)
                for j, off in enumerate(offsets):
                    sdt = dt + timedelta(seconds=off)
                    stypes = types if j == 0 else rnd.sample(types, 1)
                    sname = f"{cam.name}_00_{fmt_ts(sdt)}_{cam.loc}_{'_'.join(stypes)}.jpg"
                    if sname in used:
                        continue
                    used.add(sname)
                    link(rnd.choice(pool.stills[(cam.loc, tod)]), out / sname)
        day -= timedelta(days=1)
    manifest["per_location"] = per_cam_stats
    manifest["oldest_day"] = day.isoformat()
    return made


def odd_cases(out: Path, pool: Pool, anchor: datetime) -> list[dict]:
    """Explicit edge cases (SPEC §8). Each entry: name + expected parse result."""
    cases: list[dict] = []
    g = pool.clips[("cour", "day")][0]
    gs = pool.stills[("cour", "day")][0]
    t = pool.stills[("terrasse", "day")][0]
    d = pool.clips[("sonnette", "day")][0]
    base = (anchor - timedelta(days=3)).replace(hour=10, minute=0, second=0)

    def add(name: str, src: Path | None, expect: dict, *, empty: bool = False) -> None:
        p = out / name
        if empty:
            p.write_bytes(b"")
        else:
            shutil.copyfile(src, p)
        cases.append({"name": name, "expect": expect})

    ts = fmt_ts(base)
    add(f"Garage_00_{ts}.mp4", g, {"camera": "Garage", "location": "cour", "types": ["motion"],
                                   "flags": ["no_tags"]})
    ts2 = fmt_ts(base + timedelta(minutes=1))
    add(f"Terrasse_00_{ts2}_terrasse.mp4", pool.clips[("terrasse", "day")][0],
        {"camera": "Terrasse", "location": "terrasse", "types": ["motion"], "flags": ["no_tags"]})
    add("Garage_00_20200101000012_cour_motion.mp4", g,
        {"camera": "Garage", "location": "cour", "types": ["motion"], "flags": [],
         "day": "2020-01-01"})
    add("Garage_00_20000101000012_cour_motion.mp4", g,
        {"camera": "Garage", "location": "cour", "types": ["motion"], "flags": ["odd_date"],
         "day": "2000-01-01"})
    add("Garage_00_20310101120000_cour_person.mp4", g,
        {"camera": "Garage", "location": "cour", "types": ["person"], "flags": ["odd_date"]})
    add("Garage_00_20251345990000_cour_person.mp4", g, {"skip": "bad_timestamp"})
    ts3 = fmt_ts(base + timedelta(minutes=2))
    add(f"Portail_00_{ts3}_motion.mp4", g,
        {"camera": "Portail", "location": "portail", "types": ["motion"],
         "flags": ["unmapped_camera"]})
    ts4 = fmt_ts(base + timedelta(minutes=3))
    add(f"Garage_00_{ts4}_cour_person_bird.mp4", g,
        {"camera": "Garage", "location": "cour", "types": ["person"], "extra_tags": ["bird"]})
    # still without clip
    ts5 = fmt_ts(base + timedelta(minutes=30))
    add(f"Terrasse_00_{ts5}_terrasse_cat.jpg", t,
        {"camera": "Terrasse", "location": "terrasse", "types": ["cat"], "kind": "still",
         "event": "still_only"})
    # duplicate timestamps, same camera
    ts6 = fmt_ts(base + timedelta(minutes=40))
    add(f"Garage_00_{ts6}_cour_person.mp4", g, {"camera": "Garage", "types": ["person"],
                                                "event": "duplicate_ts"})
    add(f"Garage_00_{ts6}_cour_car.mp4", g, {"camera": "Garage", "types": ["car"],
                                             "event": "duplicate_ts"})
    # clip with several stills, one arriving at the exact start second
    ts7dt = base + timedelta(minutes=50)
    add(f"Garage_00_{fmt_ts(ts7dt)}_cour_person_cat.mp4", g,
        {"camera": "Garage", "types": ["person", "cat"], "event": "with_stills"})
    for k in range(3):
        add(f"Garage_00_{fmt_ts(ts7dt + timedelta(seconds=k))}_cour_person.jpg", gs,
            {"kind": "still", "event": "with_stills"})
    # broken / ignored files
    ts8 = fmt_ts(base + timedelta(minutes=55))
    add(f"Garage_00_{ts8}_cour_person.mp4", None, {"camera": "Garage", "types": ["person"],
                                                   "flags": ["probe_failed"]}, empty=True)
    add(f"Garage_00_{ts8}_cour_car.mp4.part", g, {"skip": "bad_name"})
    add(".DS_Store", None, {"skip": "bad_name"}, empty=True)
    add("Thumbs.db", None, {"skip": "bad_name"}, empty=True)
    # DST: 2026-03-29 02:30 does not exist; 2025-10-26 02:30 happens twice in Paris
    add("Garage_00_20260329023000_cour_person.mp4", g,
        {"camera": "Garage", "types": ["person"], "dst": "nonexistent", "day": "2026-03-29"})
    add("Garage_00_20251026023000_cour_person.mp4", g,
        {"camera": "Garage", "types": ["person"], "dst": "ambiguous", "day": "2025-10-26"})
    # uppercase extension, doorbell (spaces in camera name) HEVC
    ts9 = fmt_ts(base + timedelta(minutes=58))
    add(f"Garage_00_{ts9}_cour_car.MP4", g, {"camera": "Garage", "types": ["car"]})
    ts10 = fmt_ts(base + timedelta(minutes=59))
    add(f"Reolink Video Doorbell_00_{ts10}_sonnette_visitor_person.mp4", d,
        {"camera": "Reolink Video Doorbell", "location": "sonnette",
         "types": ["person", "visitor"]})
    # long clips with running clock (seek tests), recent so they're easy to find
    for i, lc in enumerate(pool.long_clips):
        cam = CAMERAS[0] if "cour" in lc.name else CAMERAS[3]
        ldt = (anchor - timedelta(minutes=20 + i * 5)).replace(microsecond=0)
        add(f"{cam.name}_00_{fmt_ts(ldt)}_{cam.loc}_person.mp4", lc,
            {"camera": cam.name, "types": ["person"], "long": True, "duration": 30})
    return cases


def chown_tree(paths: Iterable[Path], uid: int, gid: int) -> None:
    for root in paths:
        for dirpath, dirnames, filenames in os.walk(root):
            os.chown(dirpath, uid, gid)
            for n in filenames:
                try:
                    os.chown(os.path.join(dirpath, n), uid, gid)
                except FileNotFoundError:
                    pass


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", default="/media/reolink", type=Path)
    ap.add_argument("--pool", default="/media/.vigie-testpool", type=Path)
    ap.add_argument("--count", type=int, default=50_000, help="number of clips")
    ap.add_argument("--small", action="store_true", help="2,000 clips")
    ap.add_argument("--scenes", type=int, default=12, help="pool scenes per location and day/night")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--anchor", help="newest event time, ISO local (default: now)")
    ap.add_argument("--stills-days", type=int, default=60, help="recent days where most events have stills")
    ap.add_argument("--clean", action="store_true", help="empty sorted/ trash/ .cache/ first")
    ap.add_argument("--uid", type=int, default=1000)
    args = ap.parse_args(argv)
    if args.small:
        args.count = 2_000

    anchor = (datetime.fromisoformat(args.anchor).replace(tzinfo=TZ) if args.anchor
              else datetime.now(TZ).replace(microsecond=0) - timedelta(minutes=5))
    sorted_dir, trash, cache = args.root / "sorted", args.root / "trash", args.root / ".cache"
    if args.clean:
        for d in (sorted_dir, trash, cache):
            shutil.rmtree(d, ignore_errors=True)
    for d in (sorted_dir, trash, cache):
        d.mkdir(parents=True, exist_ok=True)

    t0 = time.monotonic()
    pool = build_pool(args.pool, args.scenes)
    t1 = time.monotonic()
    manifest: dict = {"anchor": anchor.isoformat(), "seed": args.seed, "count": args.count}
    made = generate(sorted_dir, pool, args.count, anchor, args.seed, args.stills_days, manifest)
    cases = odd_cases(sorted_dir, pool, anchor)
    t2 = time.monotonic()
    chown_tree([args.root], args.uid, args.uid)

    names = os.listdir(sorted_dir)
    manifest.update({
        "clips_generated": made,
        "files_total": len(names),
        "clips_total": sum(n.lower().endswith(".mp4") for n in names),
        "stills_total": sum(n.lower().endswith(".jpg") for n in names),
        "odd_cases": cases,
        "timing_s": {"pool": round(t1 - t0, 1), "files": round(t2 - t1, 1)},
    })
    (args.pool / "manifest.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False))
    print(json.dumps({k: v for k, v in manifest.items() if k != "odd_cases"}, indent=1, ensure_ascii=False))
    print(f"odd cases: {len(cases)}; manifest: {args.pool / 'manifest.json'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
