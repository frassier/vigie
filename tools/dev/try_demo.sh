#!/usr/bin/env bash
# Detect on Home Assistant's demo camera images (shipped with the homeassistant package) (dev).
set -euo pipefail
cd /work
demo=$(uv run python -c "import os, homeassistant.components.demo as d; print(os.path.dirname(d.__file__))")
for m in yolox_nano_f32 yolox_tiny; do
  echo "== $m"
  uv run python tools/dev/try_detect.py "test-data/models/$m" "$demo"/demo_*.jpg --crops "test-data/crops/$m"
done
