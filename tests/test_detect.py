"""Smart crops (ROADMAP 4.6): numpy runtime vs onnxruntime, detection, crop maths, the worker."""

from __future__ import annotations

import json
import os
import subprocess
import sys

import numpy as np
import pytest

from custom_components.vigie.detect.crop import (
    MIN_FRAC,
    Box,
    choose,
    normalized_crop,
    square_crop,
)

HERE = os.path.dirname(__file__)
DETECT = os.path.join(HERE, "..", "custom_components", "vigie", "detect")
MODEL = os.path.join(DETECT, "model", "yolox_tiny")


def demo_image(i: int = 0) -> str:
    """A photo with people in it, shipped with Home Assistant itself (its demo camera)."""
    import homeassistant.components.demo as demo

    return os.path.join(os.path.dirname(demo.__file__), f"demo_{i}.jpg")


# ------------------------------------------------------------------ runtime correctness
def _onnx_from_spec(spec: dict, npz) -> bytes:
    """Rebuild an ONNX model from the shipped graph + weights (cast to float32), so onnxruntime
    runs exactly what the numpy runtime runs: any difference is a runtime bug."""
    pytest.importorskip("onnx")
    from onnx import TensorProto, helper, numpy_helper

    inits = []
    for name, key in spec["weights"].items():
        a = npz[key]
        inits.append(numpy_helper.from_array(a.astype(np.float32) if a.dtype == np.float16 else a, name))
    nodes = [helper.make_node(n["op"], n["in"], n["out"], **n["attrs"]) for n in spec["nodes"]]
    graph = helper.make_graph(
        nodes, "g",
        [helper.make_tensor_value_info(spec["input"], TensorProto.FLOAT, spec["input_shape"])],
        [helper.make_tensor_value_info(spec["output"], TensorProto.FLOAT, None)],
        inits,
    )
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 11)])
    model.ir_version = 7
    return model.SerializeToString()


def test_runtime_matches_onnxruntime():
    ort = pytest.importorskip("onnxruntime")
    from custom_components.vigie.detect.runtime import Graph

    with open(MODEL + ".json") as f:
        spec = json.load(f)
    with np.load(MODEL + ".npz") as npz:
        sess = ort.InferenceSession(_onnx_from_spec(spec, npz), providers=["CPUExecutionProvider"])
    g = Graph.load(MODEL)
    x = np.random.default_rng(3).uniform(0, 255, (1, 3, 416, 416)).astype(np.float32)
    ref = sess.run(None, {spec["input"]: x})[0]
    got = g.run(x)
    assert got.shape == ref.shape == (1, 3549, 85)
    assert np.abs(got - ref).max() < 1e-3


def test_detector_finds_people_in_a_photo():
    from PIL import Image

    from custom_components.vigie.detect.yolox import Detector

    det = Detector(MODEL)
    rgb = np.asarray(Image.open(demo_image(2)).convert("RGB"))
    boxes = det.detect(rgb)
    people = [b for b in boxes if b.kind == "person"]
    assert people, boxes
    for b in boxes:
        assert 0 <= b.x0 < b.x1 <= 1 and 0 <= b.y0 < b.y1 <= 1 and b.score >= 0.35


# ------------------------------------------------------------------ crop maths
def test_choose_follows_the_event_types():
    p = Box("person", 0.9, 0.1, 0.1, 0.3, 0.9)
    c = Box("car", 0.99, 0.5, 0.5, 0.9, 0.8)
    assert choose([p, c], ["person"]) == p
    assert choose([p, c], ["car"]) == c
    assert choose([p, c], ["visitor"]) == p  # a visitor is a person at the door
    assert choose([c], ["person"]) is None  # no person found: keep the full frame
    assert choose([p, c], []) == p  # motion: anything, but a person first
    assert choose([c], []) == c
    assert choose([p], ["package"]) is None
    # user, 2026-12-15: "Personne" with an animal in view cropped on the animal
    cat = Box("cat", 0.95, 0.6, 0.6, 0.9, 0.95)
    weak = Box("person", 0.4, 0.1, 0.2, 0.2, 0.8)
    assert choose([cat, weak], ["person", "cat"]) == weak
    assert choose([cat, weak], ["motion"]) == weak
    assert choose([cat, weak], ["cat"]) == cat
    # similar confidence (same tenth): the bigger subject wins
    big = Box("person", 0.91, 0.1, 0.1, 0.5, 0.9)
    assert choose([p, big], ["person"]) == big


def test_square_crop_is_square_inside_and_contains_the_box():
    w, h = 1920, 1080
    for box in (Box("person", 1, 0.0, 0.0, 0.05, 0.3), Box("person", 1, 0.9, 0.5, 1.0, 1.0),
                Box("car", 1, 0.2, 0.2, 0.9, 0.9), Box("cat", 1, 0.5, 0.5, 0.51, 0.51)):
        x0, y0, x1, y1 = square_crop(box, w, h)
        assert x1 - x0 == y1 - y0 <= h
        assert x0 >= 0 and y0 >= 0 and x1 <= w and y1 <= h
        assert x1 - x0 >= int(MIN_FRAC * h) - 1  # never a postage stamp
        bx0, by0, bx1, by1 = box.x0 * w, box.y0 * h, box.x1 * w, box.y1 * h
        if bx1 - bx0 <= h and by1 - by0 <= h:  # the box fits in a square: it's fully inside
            assert x0 <= bx0 + 1 and y0 <= by0 + 1 and x1 >= bx1 - 1 and y1 >= by1 - 1


def test_crop_is_tight_around_the_subject():
    """User, 2026-12-14 and 12-15: crops weren't tight enough ("exactly to the detection, like
    Netatmo"). The square's side is the subject's longer side plus a sliver, not more."""
    person = Box("person", 0.9, 0.45, 0.4, 0.55, 0.8)  # 0.1 x 0.4 of a 1920x1080 frame
    x0, y0, x1, y1 = square_crop(person, 1920, 1080)
    side = x1 - x0
    assert side <= 0.4 * 1080 * 1.05
    assert side >= 0.4 * 1080  # the whole person fits
    assert y0 <= 0.4 * 1080 and y1 >= 0.8 * 1080  # head to feet, nothing shaved off
    assert 0.4 * 1080 - y0 <= 0.03 * 1080  # and almost no room above the head
    small = Box("cat", 0.9, 0.5, 0.5, 0.52, 0.52)  # tiny: the minimum size applies
    s0, _, s1, _ = square_crop(small, 1920, 1080)
    assert s1 - s0 == round(MIN_FRAC * 1080)


def test_normalized_crop_round_trip():
    crop = normalized_crop([Box("person", 0.8, 0.4, 0.2, 0.5, 0.9)], ["person"], 1000, 500)
    assert crop is not None
    x0, y0, x1, y1 = crop
    assert 0 <= x0 < x1 <= 1 and 0 <= y0 < y1 <= 1
    assert abs((x1 - x0) * 1000 - (y1 - y0) * 500) < 2  # square in pixels
    assert normalized_crop([], ["person"], 1000, 500) is None


# ------------------------------------------------------------------ worker process
def test_worker_process_end_to_end(tmp_path):
    bad = tmp_path / "broken.jpg"
    bad.write_bytes(b"not a jpeg")
    jobs = [{"id": 1, "path": demo_image(1)}, {"id": 2, "path": str(bad)},
            {"id": 3, "path": str(tmp_path / "missing.jpg")}]
    proc = subprocess.run(
        [sys.executable, os.path.join(DETECT, "worker.py"), MODEL],
        input="".join(json.dumps(j) + "\n" for j in jobs), capture_output=True, text=True,
        timeout=120, check=True,
    )
    out = {r["id"]: r for r in map(json.loads, proc.stdout.splitlines())}
    assert set(out) == {1, 2, 3}  # one bad image never ends the batch
    assert out[1]["w"] == 600 and out[1]["h"] == 410
    assert any(b[0] == "person" for b in out[1]["boxes"])
    assert "error" in out[2] and "error" in out[3]


def test_worker_never_writes_next_to_the_images(tmp_path):
    img = tmp_path / "a.jpg"
    with open(demo_image(0), "rb") as src:
        img.write_bytes(src.read())
    before = sorted(os.listdir(tmp_path))
    subprocess.run([sys.executable, os.path.join(DETECT, "worker.py"), MODEL],
                   input=json.dumps({"id": 1, "path": str(img)}) + "\n", capture_output=True,
                   text=True, timeout=120, check=True)
    assert sorted(os.listdir(tmp_path)) == before
