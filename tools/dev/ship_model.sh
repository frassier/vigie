#!/usr/bin/env bash
# Put the converted detection model (and its license) into the integration (dev, ROADMAP 4.6).
set -euo pipefail
cd /work
dst=custom_components/vigie/detect/model
mkdir -p "$dst"
uv run python tools/convert_model.py test-data/models/yolox_tiny.onnx "$dst/yolox_tiny"
lic="$dst/LICENSE-YOLOX"
[ -s "$lic" ] || curl -fsSL --retry 3 -o "$lic" \
  https://raw.githubusercontent.com/Megvii-BaseDetection/YOLOX/main/LICENSE
head -3 "$lic"; ls -l "$dst" | awk 'NR>1 {print $5, $9}'
sha256sum "$dst/yolox_tiny.npz" "$dst/yolox_tiny.json" | sed 's#  .*/#  #'
