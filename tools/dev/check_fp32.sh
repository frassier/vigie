#!/usr/bin/env bash
# Same check with float32 weights: separates runtime bugs from fp16 storage error (dev).
set -euo pipefail
cd /work
for m in yolox_nano yolox_tiny; do
  cp "test-data/models/$m.onnx" "test-data/models/${m}_f32.onnx"
  uv run python tools/convert_model.py "test-data/models/$m.onnx" "test-data/models/${m}_f32" --fp32
  echo "== $m fp32"; uv run python tools/dev/check_runtime.py "test-data/models/${m}_f32" 1 | head -2
done
