"""YOLOX pre/post-processing and the crop choice (ROADMAP 4.6). Pure numpy + Pillow, no HA imports:
this module runs inside the detection worker process.

Model: YOLOX (Megvii, Apache-2.0), see LICENSE-YOLOX. Input: BGR, letterboxed to 416 with grey 114,
no normalization. Output rows: [dx, dy, log w, log h, objectness, 80 class scores] per anchor point.
"""

from __future__ import annotations

import numpy as np

try:
    from .crop import Box
    from .runtime import Graph
except ImportError:  # loaded by worker.py as a top-level module (no HA package import)
    from crop import Box  # type: ignore[no-redef]
    from runtime import Graph  # type: ignore[no-redef]

PAD_VALUE = 114
STRIDES = (8, 16, 32)

# COCO class ids -> Vigie type keys (badges). Others are ignored.
COCO_TO_TYPE = {
    0: "person",
    1: "car",
    2: "car",
    3: "car",
    5: "car",
    7: "car",  # bicycle, car, motorcycle, bus, truck
    14: "cat",
    15: "cat",
    16: "cat",
    17: "cat",
    18: "cat",
    19: "cat",  # bird, cat, dog, horse, sheep, cow
}
SCORE_MIN = 0.35
NMS_IOU = 0.45


def _grids(size: int) -> tuple[np.ndarray, np.ndarray]:
    grids, strides = [], []
    for s in STRIDES:
        n = size // s
        yv, xv = np.meshgrid(np.arange(n), np.arange(n), indexing="ij")
        grids.append(np.stack((xv, yv), 2).reshape(-1, 2))
        strides.append(np.full((n * n, 1), s))
    return np.concatenate(grids).astype(np.float32), np.concatenate(strides).astype(np.float32)


def letterbox(rgb: np.ndarray, size: int) -> tuple[np.ndarray, float]:
    """HxWx3 uint8 RGB -> (1, 3, size, size) float32 BGR padded with 114, and the scale used."""
    from PIL import Image

    h, w = rgb.shape[:2]
    r = min(size / h, size / w)
    nw, nh = max(1, int(w * r)), max(1, int(h * r))
    resized = np.asarray(Image.fromarray(rgb).resize((nw, nh), Image.Resampling.BILINEAR))
    canvas = np.full((size, size, 3), PAD_VALUE, np.float32)
    canvas[:nh, :nw] = resized[:, :, ::-1]  # RGB -> BGR
    return np.ascontiguousarray(canvas.transpose(2, 0, 1))[None], r


def _nms(boxes: np.ndarray, scores: np.ndarray, iou: float) -> list[int]:
    order = scores.argsort()[::-1]
    keep: list[int] = []
    area = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    while order.size:
        i = int(order[0])
        keep.append(i)
        rest = order[1:]
        xx0 = np.maximum(boxes[i, 0], boxes[rest, 0])
        yy0 = np.maximum(boxes[i, 1], boxes[rest, 1])
        xx1 = np.minimum(boxes[i, 2], boxes[rest, 2])
        yy1 = np.minimum(boxes[i, 3], boxes[rest, 3])
        inter = np.clip(xx1 - xx0, 0, None) * np.clip(yy1 - yy0, 0, None)
        ov = inter / (area[i] + area[rest] - inter + 1e-9)
        order = rest[ov <= iou]
    return keep


class Detector:
    def __init__(self, model_base: str) -> None:
        self.graph = Graph.load(model_base)
        self.size = int(self.graph.input_shape[2])
        self.grids, self.strides = _grids(self.size)

    def detect(self, rgb: np.ndarray) -> list[Box]:
        h, w = rgb.shape[:2]
        x, r = letterbox(rgb, self.size)
        out = self.graph.run(x)[0]  # (N, 85)
        return self.decode(out, r, w, h)

    def decode(self, out: np.ndarray, r: float, w: int, h: int) -> list[Box]:
        xy = (out[:, :2] + self.grids) * self.strides
        wh = np.exp(np.clip(out[:, 2:4], -10, 10)) * self.strides
        obj = out[:, 4]
        cls = out[:, 5:]
        cid = cls.argmax(1)
        score = obj * cls[np.arange(len(cid)), cid]
        keep = (score >= SCORE_MIN) & np.isin(cid, list(COCO_TO_TYPE))
        if not keep.any():
            return []
        xy, wh, score, cid = xy[keep], wh[keep], score[keep], cid[keep]
        boxes = np.concatenate((xy - wh / 2, xy + wh / 2), 1) / r  # original pixels
        kinds = np.array([COCO_TO_TYPE[int(c)] for c in cid])
        result: list[Box] = []
        for kind in np.unique(kinds):  # NMS per Vigie type: a "truck" and a "car" box are one car
            m = kinds == kind
            b, s = boxes[m], score[m]
            for i in _nms(b, s, NMS_IOU):
                x0, y0, x1, y1 = b[i]
                result.append(
                    Box(
                        str(kind),
                        float(s[i]),
                        float(np.clip(x0 / w, 0, 1)),
                        float(np.clip(y0 / h, 0, 1)),
                        float(np.clip(x1 / w, 0, 1)),
                        float(np.clip(y1 / h, 0, 1)),
                    )
                )
        result.sort(key=lambda b: -b.score)
        return result
