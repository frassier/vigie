"""Convert an ONNX model into Vigie's numpy runtime format (dev tool, ROADMAP 4.6).

    uv run python tools/convert_model.py test-data/models/yolox_nano.onnx custom_components/vigie/detect/yolox_nano

Writes <out>.json (the graph: nodes in order, with their attributes) and <out>.npz (the weights).
Float weights are stored as float16 to halve the size; they're cast back to float32 at load.
Only the ops `custom_components/vigie/detect/runtime.py` implements are accepted.
"""

from __future__ import annotations

import json
import sys

import numpy as np
import onnx
from onnx import helper, numpy_helper

SUPPORTED = {
    "Conv",
    "Sigmoid",
    "Mul",
    "Add",
    "Concat",
    "Slice",
    "MaxPool",
    "Resize",
    "Reshape",
    "Transpose",
}


def convert(src: str, out: str, fp16: bool = True) -> None:
    model = onnx.load(src)
    g = model.graph
    unknown = {n.op_type for n in g.node} - SUPPORTED
    if unknown:
        raise SystemExit(f"unsupported ops: {sorted(unknown)}")
    weights: dict[str, np.ndarray] = {}
    for t in g.initializer:
        a = numpy_helper.to_array(t)
        weights[t.name] = a.astype(np.float16) if fp16 and a.dtype == np.float32 else a
    nodes = []
    for n in g.node:
        attrs = {}
        for a in n.attribute:
            v = helper.get_attribute_value(a)
            attrs[a.name] = (
                v.decode()
                if isinstance(v, bytes)
                else (list(v) if isinstance(v, list | tuple) else v)
            )
        nodes.append({"op": n.op_type, "in": list(n.input), "out": list(n.output), "attrs": attrs})
    inp = g.input[0]
    keys = {
        name: f"w{i}" for i, name in enumerate(weights)
    }  # npz keys are file names: keep them plain
    spec = {
        "format": 1,
        "source": src.rsplit("/", 1)[-1],
        "input": inp.name,
        "input_shape": [d.dim_value for d in inp.type.tensor_type.shape.dim],
        "output": g.output[0].name,
        "weights": keys,
        "nodes": nodes,
    }
    with open(out + ".json", "w") as f:
        json.dump(spec, f, separators=(",", ":"))
    # np.savez (not _compressed): fp16 weights barely compress, and loading stays fast
    np.savez(out + ".npz", **{keys[k]: v for k, v in weights.items()})
    size = sum(v.nbytes for v in weights.values())
    print(f"{out}: {len(nodes)} nodes, {len(weights)} tensors, {size / 1e6:.2f} MB of weights")


if __name__ == "__main__":
    convert(sys.argv[1], sys.argv[2], fp16="--fp32" not in sys.argv[3:])
