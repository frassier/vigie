#!/usr/bin/env bash
# Final local release: commit, public check, tag v0.1.0, build vigie.zip into test-data/.
set -euo pipefail
cd /work
bash tools/dev/commit.sh "${1:?message}"
bash tools/public_check.sh | tail -1
git tag -f -a v0.1.0 -m "Vigie 0.1.0 (MVP)"
rm -f test-data/vigie.zip
python3 - <<'PY'
import os, zipfile
with zipfile.ZipFile("test-data/vigie.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk("custom_components/vigie"):
        dirs[:] = [d for d in dirs if d != "__pycache__"]
        for f in sorted(files):
            p = os.path.join(root, f)
            z.write(p, os.path.relpath(p, "custom_components"))
PY
ls -l test-data/vigie.zip | awk '{print "vigie.zip", $5, "bytes"}'
git log --oneline -1
git status --porcelain | wc -l | xargs echo "uncommitted files:"
