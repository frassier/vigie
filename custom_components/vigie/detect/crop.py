"""Crop choice for smart thumbnails (ROADMAP 4.6). Plain Python: used in HA's process and the worker."""

from __future__ import annotations

from dataclasses import dataclass

# Which detections a crop may use for each event type (visitor = a person at the door).
WANTED: dict[str, set[str]] = {
    "person": {"person"},
    "visitor": {"person"},
    "car": {"car"},
    "cat": {"cat"},
    "package": set(),
    "motion": {"person", "car", "cat"},
}


@dataclass(frozen=True)
class Box:
    kind: str  # person | car | cat
    score: float
    x0: float  # normalized 0..1 in the (EXIF-upright) image
    y0: float
    x1: float
    y1: float

    @property
    def area(self) -> float:
        return max(0.0, self.x1 - self.x0) * max(0.0, self.y1 - self.y0)

    def as_list(self) -> list:
        return [
            self.kind,
            round(self.score, 3),
            *(round(v, 4) for v in (self.x0, self.y0, self.x1, self.y1)),
        ]

    @classmethod
    def from_list(cls, v: list) -> Box:
        return cls(str(v[0]), float(v[1]), *(float(x) for x in v[2:6]))


# When several kinds are wanted ("Personne, Animal", or plain motion), a person always wins, then
# a vehicle, then an animal: the cat next to a person was picked when it scored higher (user).
PRIORITY = {"person": 3, "car": 2, "cat": 1}


def choose(boxes: list[Box], event_types: list[str]) -> Box | None:
    """The box a thumbnail should centre on: one matching the event's types, people first, then
    the most confident, then the biggest. No matching box: no crop (the full frame beats a wrong
    guess)."""
    wanted: set[str] = set()
    for t in event_types or ["motion"]:
        wanted |= WANTED.get(t, set())
    cands = [b for b in boxes if b.kind in wanted]
    if not cands:
        return None
    return max(cands, key=lambda b: (PRIORITY.get(b.kind, 0), round(b.score, 1), b.area))


# Crop tightness. Bump CROP_REV whenever these change: stored crops are recomputed from the
# stored boxes (no re-detection) and cached cropped thumbnails are redone.
# rev 1 (0.2.0): margin 0.3, min 0.3 (stills) / 0.45 (posters): too loose (user, 2026-12-14).
# rev 2 (0.2.1, unreleased): margin 0.12, min 0.15: still not tight enough (user, 2026-12-15).
# rev 3: like Netatmo's thumbnails, the subject fills the square: its longer side is the
# square's side, plus a sliver so edges aren't shaved off; a small, far subject is zoomed in a lot.
CROP_REV = 3
MARGIN = 0.04  # around the subject's box
MIN_FRAC = 0.08  # smallest crop, as a share of the image's short side (no postage stamps)


def square_crop(
    box: Box, w: int, h: int, margin: float = MARGIN, min_frac: float = MIN_FRAC
) -> tuple[int, int, int, int]:
    """A square in pixels around `box` (+margin), at least min_frac of the short side, inside the image."""
    bx0, by0, bx1, by1 = box.x0 * w, box.y0 * h, box.x1 * w, box.y1 * h
    side = max(bx1 - bx0, by1 - by0) * (1 + margin)
    short = min(w, h)
    side = round(min(max(side, min_frac * short), short))
    cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
    x0 = round(min(max(cx - side / 2, 0), w - side))
    y0 = round(min(max(cy - side / 2, 0), h - side))
    return x0, y0, x0 + side, y0 + side


def normalized_crop(
    boxes: list[Box], event_types: list[str], w: int, h: int, min_frac: float = MIN_FRAC
) -> tuple[float, ...] | None:
    """The stored crop: (x0, y0, x1, y1) in 0..1 of the image, or None for "show the full frame"."""
    best = choose(boxes, event_types)
    if best is None or w <= 0 or h <= 0:
        return None
    x0, y0, x1, y1 = square_crop(best, w, h, min_frac=min_frac)
    return (round(x0 / w, 4), round(y0 / h, 4), round(x1 / w, 4), round(y1 / h, 4))
