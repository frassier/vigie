"""Detection worker: a separate, low-priority process (ROADMAP 4.6).

    python3 worker.py <model base>     reads JSON lines {"id", "path"} on stdin,
                                       writes JSON lines {"id", "boxes", "w", "h", "ms"} or {"id", "error"}

Runs outside Home Assistant's process: the numpy work can't stall HA's event loop (no shared GIL),
a crash only ends this process, and its memory is returned when it exits. It only reads images.
"""

from __future__ import annotations

import contextlib
import json
import os
import sys
import time

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")  # one core: gentle on a small server
os.environ.setdefault("OMP_NUM_THREADS", "1")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np
from PIL import Image, ImageOps
from yolox import Detector

MAX_SIDE = 1280  # decode big JPEGs at reduced scale: the model sees 416 px anyway


def load_rgb(path: str) -> np.ndarray:
    with Image.open(path) as im:
        im.draft("RGB", (MAX_SIDE, MAX_SIDE))
        im = ImageOps.exif_transpose(im).convert("RGB")
        return np.asarray(im)


def main() -> int:
    with contextlib.suppress(OSError):
        os.nice(10)
    det = Detector(sys.argv[1])
    for line in sys.stdin:
        if not line.strip():
            continue
        job = json.loads(line)
        t = time.perf_counter()
        try:
            rgb = load_rgb(job["path"])
            boxes = det.detect(rgb)
            out = {
                "id": job["id"],
                "boxes": [b.as_list() for b in boxes],
                "w": int(rgb.shape[1]),
                "h": int(rgb.shape[0]),
                "ms": int((time.perf_counter() - t) * 1000),
            }
        except Exception as err:  # one bad image must not end the batch
            out = {"id": job["id"], "error": f"{type(err).__name__}: {err}"[:300]}
        sys.stdout.write(json.dumps(out) + "\n")
        sys.stdout.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main())
