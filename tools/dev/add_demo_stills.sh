#!/usr/bin/env bash
# Add Home Assistant's demo-camera photos (people in them) as camera stills in the dev media,
# for smart-crop checks (ROADMAP 4.6). Test data only. They're dated early this morning, below
# the newest events: several e2e tests open the newest event and expect a clip.
set -euo pipefail
cd /work
demo=$(uv run python -c "import os, homeassistant.components.demo as d; print(os.path.dirname(d.__file__))")
dst=/media/reolink/sorted
rm -f "$dst"/*_202612141[8]*.jpg  # an earlier version put them at 18:xx, on top of the feed
names=(
  "Garage_00_20261214051500_cour_person.jpg"
  "Garage_00_20261214051503_cour_person.jpg"
  "Terrasse_00_20261214052000_terrasse_person.jpg"
  "Abri de jardin_00_20261214052500_abri.jpg"
)
for i in 0 1 2 3; do cp "$demo/demo_$i.jpg" "$dst/${names[$i]}"; done
ls "$dst" | grep -E '_2026121405[0-9]{4}' || true
