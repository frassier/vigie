#!/usr/bin/env bash
# Convert the downloaded YOLOX models and check the numpy runtime against onnxruntime (dev).
set -euo pipefail
cd /work
for m in yolox_nano yolox_tiny; do
  uv run python tools/convert_model.py "test-data/models/$m.onnx" "test-data/models/$m"
done
for m in yolox_nano yolox_tiny; do
  echo "== $m (all threads)"; uv run python tools/dev/check_runtime.py "test-data/models/$m"
  echo "== $m (1 thread)"; uv run python tools/dev/check_runtime.py "test-data/models/$m" 1 | tail -1
done
