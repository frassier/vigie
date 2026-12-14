"""A minimal ONNX-graph interpreter in numpy (ROADMAP 4.6, spike 3).

Home Assistant's image (Alpine/musl, Python 3.14) has no installable AI runtime, but it ships numpy.
This runs the small set of ops YOLOX uses, batch size 1, float32. Its output is checked against
onnxruntime in the test suite (tests/test_detect.py).

Graphs come from tools/convert_model.py: <name>.json (nodes) + <name>.npz (weights, fp16 on disk).
"""

from __future__ import annotations

import json
from collections.abc import Callable
from typing import Any

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

Array = np.ndarray


def _sigmoid(x: Array) -> Array:
    # tanh form: no overflow warnings for large |x|, same values as 1 / (1 + exp(-x))
    return np.multiply(np.tanh(np.multiply(x, 0.5, dtype=np.float32)) + 1.0, 0.5, dtype=np.float32)


class _Conv:
    """Conv with weights prepared once: plain (im2col + matmul) or depthwise (9 shifted FMAs)."""

    def __init__(self, w: Array, b: Array | None, attrs: dict[str, Any]) -> None:
        self.cout, cin_g, self.k, k2 = w.shape
        if self.k != k2:
            raise ValueError("square kernels only")
        self.stride = attrs.get("strides", [1, 1])[0]
        pads = attrs.get("pads", [0, 0, 0, 0])
        if len(set(pads)) != 1 or attrs.get("dilations", [1, 1]) != [1, 1]:
            raise ValueError("symmetric pads and dilation 1 only")
        self.pad = pads[0]
        self.group = attrs.get("group", 1)
        self.depthwise = self.group > 1 and cin_g == 1 and self.group == self.cout
        if self.group > 1 and not self.depthwise:
            raise ValueError("grouped conv: only depthwise is supported")
        self.b = None if b is None else b.astype(np.float32).reshape(-1, 1, 1)
        if self.depthwise:
            self.w = w.astype(np.float32).reshape(self.cout, self.k * self.k)
        else:
            # (Cout, Cin*k*k), matching the im2col layout below
            self.w = np.ascontiguousarray(w.astype(np.float32).reshape(self.cout, -1))

    def __call__(self, x: Array) -> Array:
        x = x[0]  # (C, H, W)
        c, h, w = x.shape
        k, s, p = self.k, self.stride, self.pad
        if p:
            x = np.pad(x, ((0, 0), (p, p), (p, p)))
        ho, wo = (h + 2 * p - k) // s + 1, (w + 2 * p - k) // s + 1
        if self.depthwise:
            out = np.zeros((c, ho, wo), np.float32)
            for i in range(k):
                for j in range(k):
                    tap = self.w[:, i * k + j].reshape(-1, 1, 1)
                    out += tap * x[:, i : i + s * (ho - 1) + 1 : s, j : j + s * (wo - 1) + 1 : s]
        elif k == 1:
            xs = x[:, ::s, ::s] if s > 1 else x
            out = (self.w @ xs.reshape(c, -1)).reshape(self.cout, ho, wo)
        else:
            win = sliding_window_view(x, (k, k), axis=(1, 2))[:, ::s, ::s]  # (C, Ho, Wo, k, k)
            cols = win.transpose(0, 3, 4, 1, 2).reshape(c * k * k, ho * wo)
            out = (self.w @ cols).reshape(self.cout, ho, wo)
        if self.b is not None:
            out += self.b
        return out[None]


def _maxpool(x: Array, attrs: dict[str, Any]) -> Array:
    k = attrs["kernel_shape"][0]
    s = attrs.get("strides", [1, 1])[0]
    p = attrs.get("pads", [0, 0, 0, 0])[0]
    if attrs.get("ceil_mode", 0):
        raise ValueError("ceil_mode not supported")
    xp = np.pad(x, ((0, 0), (0, 0), (p, p), (p, p)), constant_values=-np.inf) if p else x
    return sliding_window_view(xp, (k, k), axis=(2, 3))[:, :, ::s, ::s].max(axis=(-1, -2))


def _slice(
    x: Array, starts: Array, ends: Array, axes: Array | None = None, steps: Array | None = None
) -> Array:
    axes = range(len(starts)) if axes is None else axes
    steps = [1] * len(starts) if steps is None else steps
    idx = [slice(None)] * x.ndim
    for a, st, en, sp in zip(axes, starts, ends, steps, strict=True):
        big = np.iinfo(np.int64).max // 2
        idx[int(a)] = slice(int(st), None if int(en) >= big else int(en), int(sp))
    return x[tuple(idx)]


def _resize(x: Array, _roi: Array, scales: Array, attrs: dict[str, Any]) -> Array:
    if attrs.get("mode", "nearest") != "nearest":
        raise ValueError("nearest resize only")
    if (
        attrs.get("coordinate_transformation_mode", "half_pixel") != "asymmetric"
        or attrs.get("nearest_mode", "round_prefer_floor") != "floor"
    ):
        raise ValueError("asymmetric/floor nearest only")
    out = x
    for axis, sc in enumerate(scales):
        f = round(float(sc))
        if f != sc or f < 1:
            raise ValueError("integer upscale only")
        if f > 1:
            out = np.repeat(out, f, axis=axis)  # exact for asymmetric + floor with an integer scale
    return out


def _reshape(x: Array, shape: Array) -> Array:
    shp = [x.shape[i] if int(d) == 0 else int(d) for i, d in enumerate(shape)]
    return x.reshape(shp)


class Graph:
    """A loaded graph. `run(x)` takes a float32 NCHW array and returns the first output."""

    def __init__(self, spec: dict[str, Any], npz: Any) -> None:
        if spec.get("format") != 1:
            raise ValueError("unknown model format")
        self.input = spec["input"]
        self.input_shape = spec["input_shape"]
        self.output = spec["output"]
        self.consts: dict[str, Array] = {}
        for name, key in spec["weights"].items():
            a = npz[key]
            self.consts[name] = a.astype(np.float32) if a.dtype == np.float16 else a
        self.steps: list[tuple[Callable[..., Array], list[str], str]] = []
        for n in spec["nodes"]:
            ins = n["in"][:1] if n["op"] == "Conv" else n["in"]  # conv weights live in _Conv
            self.steps.append((self._compile(n), ins, n["out"][0]))
        # free conv weights now held by _Conv objects
        for n in spec["nodes"]:
            if n["op"] == "Conv":
                for name in n["in"][1:]:
                    self.consts.pop(name, None)

    @classmethod
    def load(cls, base: str) -> Graph:
        with open(base + ".json") as f:
            spec = json.load(f)
        with np.load(base + ".npz") as npz:
            return cls(spec, npz)

    def _compile(self, n: dict[str, Any]) -> Callable[..., Array]:
        op, attrs = n["op"], n["attrs"]
        if op == "Conv":
            w = self.consts[n["in"][1]]
            b = self.consts[n["in"][2]] if len(n["in"]) > 2 else None
            return _Conv(w, b, attrs)
        if op == "Sigmoid":
            return _sigmoid
        if op == "Mul":
            return np.multiply
        if op == "Add":
            return np.add
        if op == "Concat":
            axis = attrs["axis"]
            return lambda *xs: np.concatenate(xs, axis=axis)
        if op == "Slice":
            return _slice
        if op == "MaxPool":
            return lambda x: _maxpool(x, attrs)
        if op == "Resize":
            return lambda x, roi, scales, *_: _resize(x, roi, scales, attrs)
        if op == "Reshape":
            return _reshape
        if op == "Transpose":
            perm = attrs["perm"]
            return lambda x: np.ascontiguousarray(x.transpose(perm))
        raise ValueError(f"unsupported op {op}")

    def run(self, x: Array) -> Array:
        env: dict[str, Array] = dict(self.consts)
        env[self.input] = x.astype(np.float32, copy=False)
        for fn, ins, out in self.steps:
            env[out] = fn(*[env[i] if i else None for i in ins])
        return env[self.output]
