#!/usr/bin/env bash
# Copy one tiny generated clip and still into tests/fixtures (committed, so tests run without the pool).
set -euo pipefail
cd /work
mkdir -p tests/fixtures
clip=$(ls /media/.vigie-testpool/cour-day-*-h264-fs.mp4 | head -1)
still=$(ls /media/.vigie-testpool/cour-day-*-still0.jpg | head -1)
cp "$clip" tests/fixtures/clip.mp4
cp "$still" tests/fixtures/still.jpg
ls -la tests/fixtures
