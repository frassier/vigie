#!/usr/bin/env bash
# Dev-only: onnx (to read/convert the model) and onnxruntime (reference to check the numpy runtime).
set -euo pipefail
cd /work
uv add --dev onnx onnxruntime 2>&1 | tail -3
uv run python - <<'PY'
import onnx, onnxruntime
print("onnx", onnx.__version__, "onnxruntime", onnxruntime.__version__)
PY
