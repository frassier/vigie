#!/usr/bin/env bash
# Download the YOLOX ONNX models (Megvii, Apache-2.0) into test-data/models/ (git-ignored) and print
# their sizes and SHA-256. Run inside devbox. The converted weights, not these files, ship in Vigie.
set -euo pipefail
cd /work
mkdir -p test-data/models
base="https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0"
for m in yolox_nano yolox_tiny; do
  f="test-data/models/$m.onnx"
  [ -s "$f" ] || curl -fsSL --retry 3 -o "$f" "$base/$m.onnx"
  printf '%s  %s bytes  sha256 %s\n' "$m.onnx" "$(stat -c %s "$f")" "$(sha256sum "$f" | cut -d' ' -f1)"
done
