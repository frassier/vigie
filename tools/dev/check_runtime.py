"""Compare the numpy runtime with onnxruntime on the same inputs, and time it (dev tool).

    uv run python tools/dev/check_runtime.py test-data/models/yolox_nano [threads]
"""

import os
import sys
import time

if len(sys.argv) > 2:  # before numpy loads: BLAS reads these once
    for v in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
        os.environ[v] = sys.argv[2]

import numpy as np
import onnxruntime as ort

sys.path.insert(0, "/work")
from custom_components.vigie.detect.runtime import Graph

base = sys.argv[1]
g = Graph.load(base)
sess = ort.InferenceSession(base + ".onnx", providers=["CPUExecutionProvider"])
rng = np.random.default_rng(1)
inputs = {
    "random": rng.uniform(0, 255, (1, 3, 416, 416)).astype(np.float32),
    "flat_114": np.full((1, 3, 416, 416), 114, np.float32),
}
for name, x in inputs.items():
    ref = sess.run(None, {g.input: x})[0]
    got = g.run(x)
    d = np.abs(got - ref)
    print(f"{name}: shape {got.shape} max|diff| {d.max():.2e} mean {d.mean():.2e} "
          f"(ref range {ref.min():.1f}..{ref.max():.1f})")
x = inputs["random"]
g.run(x)
times = []
for _ in range(5):
    t = time.perf_counter()
    g.run(x)
    times.append(time.perf_counter() - t)
print(f"numpy runtime: median {np.median(times) * 1000:.0f} ms (threads={os.environ.get('OPENBLAS_NUM_THREADS', 'default')})")
