#!/usr/bin/env bash
# Final local release: commit, public check, tag v0.1.0, build vigie.zip into test-data/.
set -euo pipefail
cd /work
bash tools/dev/commit.sh "${1:?message}"
bash tools/public_check.sh | tail -1
git tag -f -a v0.1.0 -m "Vigie 0.1.0 (MVP)"
rm -f test-data/vigie.zip
(cd custom_components && zip -qr ../test-data/vigie.zip vigie -x '*/__pycache__/*')
ls -l test-data/vigie.zip | awk '{print "vigie.zip", $5, "bytes"}'
git log --oneline -1
git status --porcelain | wc -l | xargs echo "uncommitted files:"
