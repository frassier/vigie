"""Smart crops (ROADMAP 4.6): find the person, vehicle or animal in each still or poster, so the
feed's small thumbnails can centre on it.

Detection runs in a separate, low-priority worker process (detect/worker.py) with a bundled
YOLOX-Tiny model executed by numpy: HA's image has no installable AI runtime (spike 3), and a
separate process can't stall HA's event loop. Only images are read; recordings are never changed.
"""

from __future__ import annotations

import asyncio
import contextlib
import json
import logging
import os
import sys
import time
from collections.abc import Awaitable, Callable
from typing import Any

from .db import Changes
from .detect.crop import CROP_REV, Box, normalized_crop
from .names import types_from_mask
from .store import Store

_LOGGER = logging.getLogger(__name__)

MODEL_NAME = "yolox_tiny"
MODEL_ID = "yolox_tiny-416-fp16-1"  # stored per detection: a new model re-detects everything
BATCH = 24  # images per worker process: amortizes loading numpy + the model (~0.3 s)
FIRST_RESULT_TIMEOUT = 120.0  # loading numpy + the model on a slow disk
PER_IMAGE_TIMEOUT = 60.0
RECROP_BATCH = 400  # crops recomputed per round after the crop rules change (cheap: no model)


def _crop_text(crop: tuple[float, ...] | None) -> str | None:
    return ",".join(str(v) for v in crop) if crop else None


class SmartCrop:
    def __init__(
        self,
        store: Store,
        media_dir: str,
        on_changes: Callable[[Changes], None],
        on_error: Callable[[str, str], None] | None = None,
        executor: Callable[..., Awaitable[Any]] | None = None,
    ) -> None:
        here = os.path.dirname(os.path.abspath(__file__))
        self.store = store
        self.media_dir = media_dir
        self.model_base = os.path.join(here, "detect", "model", MODEL_NAME)
        self.worker = os.path.join(here, "detect", "worker.py")
        self._on_changes = on_changes
        self._on_error = on_error or (lambda where, msg: None)
        self._cursor: int | None = None
        self._broken = False  # the worker itself can't run: stop trying until restart
        self._executor = executor  # hass.async_add_executor_job: image-size reads off the loop
        self.prewarm: list[dict] = []  # crops found by the last round: their thumbnails get made
        self.stats: dict[str, Any] = {"crops_pending": 0}

    async def async_refresh_stats(self, poster_variant: str) -> None:
        self.stats["crops_pending"] = await self.store.call(
            "count_pending_detect", MODEL_ID, poster_variant
        )
        self.stats.update(await self.store.call("detect_stats"))

    async def async_round(self, poster_variant: str) -> bool:
        """Detect one batch. False when there's nothing (left) to do."""
        if self._broken:
            return False
        rows = await self.store.call(
            "pending_detect", MODEL_ID, poster_variant, BATCH, self._cursor
        )
        if not rows:
            self._cursor = None  # next pass starts from the newest again
            return False
        self._cursor = min(r["ts"] for r in rows)
        jobs = [
            {"id": r["id"], "path": r["path"] or os.path.join(self.media_dir, r["name"])}
            for r in rows
        ]
        results = await self._run(jobs)
        if results is None:
            return False
        now = int(time.time())
        out, events = [], set()
        self.prewarm = []
        for r in rows:
            events.add(r["event_id"])  # the card's per-thumbnail status changes either way
            res = results.get(r["id"]) or {"error": "no result from the worker"}
            if "error" in res:
                out.append(
                    (r["id"], MODEL_ID, now, None, None, None, res["error"], None, None, CROP_REV)
                )
                continue
            boxes = [Box.from_list(b) for b in res["boxes"]]
            crop = normalized_crop(boxes, types_from_mask(r["types"]), res["w"], res["h"])
            out.append(
                (
                    r["id"],
                    MODEL_ID,
                    now,
                    res.get("ms"),
                    json.dumps([b.as_list() for b in boxes], separators=(",", ":")),
                    _crop_text(crop),
                    None,
                    res["w"],
                    res["h"],
                    CROP_REV,
                )
            )
            if crop:
                self.prewarm.append({"id": r["id"], "src": r["src"], "name": r["name"]})
        await self.store.call("detect_put", out)
        self._on_changes(Changes(updated=events))
        return True

    async def async_recrop(self, forget: Callable[[list[int]], Awaitable[None]]) -> bool:
        """Recompute crops made with older crop rules from their stored boxes (no re-detection),
        and drop the cached cropped thumbnails that changed. False when none are left."""
        rows = await self.store.call("recrop_candidates", CROP_REV, RECROP_BATCH)
        if not rows:
            return False
        out, changed, events = [], [], set()
        for r in rows:
            w, h = r["w"], r["h"]
            if not w or not h:
                if r["kind"] == "clip":  # poster: same aspect as the video
                    w, h = r["fw"], r["fh"]
                else:
                    size = await self._image_size(os.path.join(self.media_dir, r["name"]))
                    w, h = size if size else (None, None)
            crop = None
            if w and h:
                boxes = [Box.from_list(b) for b in json.loads(r["boxes"] or "[]")]
                crop = normalized_crop(boxes, types_from_mask(r["types"]), w, h)
            text = _crop_text(crop) if w and h else r["crop"]
            out.append((text, w, h, CROP_REV, r["file_id"]))
            if text != r["crop"]:
                changed.append(r["file_id"])
                events.add(r["event_id"])
        await self.store.call("recrop_put", out)
        if changed:
            await forget(changed)
            self._on_changes(Changes(updated=events))
        return True

    async def _image_size(self, path: str) -> tuple[int, int] | None:
        def read() -> tuple[int, int] | None:
            from PIL import Image

            try:
                with Image.open(path) as im:  # header only: no decode
                    w, h = im.size
                    rotated = im.getexif().get(0x0112, 1) in (5, 6, 7, 8)  # EXIF orientation
                    return (h, w) if rotated else (w, h)
            except OSError:
                return None

        if self._executor is None:
            return read()
        return await self._executor(read)

    async def _run(self, jobs: list[dict]) -> dict[int, dict] | None:
        """Run the worker on a batch. None means the worker can't run at all."""
        env = {**os.environ, "OPENBLAS_NUM_THREADS": "1", "OMP_NUM_THREADS": "1"}
        try:
            proc = await asyncio.create_subprocess_exec(
                sys.executable,
                self.worker,
                self.model_base,
                stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                env=env,
            )
        except OSError as err:
            self._broken = True
            self._on_error("smart_crop", f"worker failed to start: {err}")
            return None
        assert proc.stdin and proc.stdout and proc.stderr
        err_task = asyncio.ensure_future(proc.stderr.read())
        proc.stdin.write("".join(json.dumps(j) + "\n" for j in jobs).encode())
        await proc.stdin.drain()
        proc.stdin.close()
        results: dict[int, dict] = {}
        timeout = FIRST_RESULT_TIMEOUT
        try:
            while len(results) < len(jobs):
                line = await asyncio.wait_for(proc.stdout.readline(), timeout)
                if not line:
                    break
                timeout = PER_IMAGE_TIMEOUT
                res = json.loads(line)
                results[int(res["id"])] = res
        except (TimeoutError, json.JSONDecodeError, ValueError) as err:
            _LOGGER.warning("smart crop worker: %s", type(err).__name__)
        finally:
            if proc.returncode is None:
                with contextlib.suppress(ProcessLookupError):
                    proc.kill()
            await proc.wait()
            stderr = (await err_task).decode(errors="replace").strip()
        if not results and proc.returncode not in (0, None):
            # nothing came back at all: the worker can't run here (missing numpy, bad model…)
            self._broken = True
            tail = stderr.splitlines()[-1] if stderr else f"exit code {proc.returncode}"
            self._on_error("smart_crop", f"worker failed: {tail}"[:300])
            _LOGGER.warning("Vigie smart crops disabled until restart: %s", tail)
            return None
        return results
