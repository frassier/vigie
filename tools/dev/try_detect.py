"""Run the detector on images and print boxes + timing; optionally save crops (dev tool).

    uv run python tools/dev/try_detect.py <model base> <image>... [--crops DIR]
"""

import os
import sys
import time

sys.path.insert(0, "/work/custom_components/vigie/detect")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import numpy as np
from crop import choose, square_crop
from PIL import Image
from yolox import Detector

args = sys.argv[1:]
crops = None
if "--crops" in args:
    i = args.index("--crops")
    crops = args[i + 1]
    del args[i : i + 2]
    os.makedirs(crops, exist_ok=True)
det = Detector(args[0])
for path in args[1:]:
    rgb = np.asarray(Image.open(path).convert("RGB"))
    t = time.perf_counter()
    boxes = det.detect(rgb)
    ms = (time.perf_counter() - t) * 1000
    h, w = rgb.shape[:2]
    print(f"{os.path.basename(path)} {w}x{h} {ms:.0f} ms: " +
          ", ".join(f"{b.kind} {b.score:.2f} [{b.x0:.2f},{b.y0:.2f},{b.x1:.2f},{b.y1:.2f}]" for b in boxes))
    if crops:
        best = choose(boxes, ["person"]) or choose(boxes, ["motion"])
        if best:
            x0, y0, x1, y1 = square_crop(best, w, h)
            Image.fromarray(rgb).crop((x0, y0, x1, y1)).resize((320, 320)).save(
                os.path.join(crops, os.path.basename(path)))
