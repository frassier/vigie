#!/usr/bin/env bash
# Push main, then move v0.1.0 to HEAD (only safe while no release exists) to trigger the release build.
set -euo pipefail
cd /work
bash tools/public_check.sh | tail -1 | grep -q "PUBLIC CHECK OK" || { echo "public check failed" >&2; exit 1; }
if gh release view v0.1.0 >/dev/null 2>&1; then echo "release v0.1.0 exists: not moving the tag" >&2; exit 1; fi
git push -q origin main
git tag -f -a v0.1.0 -m "Vigie 0.1.0 (MVP)" >/dev/null
git push -q --force origin v0.1.0
git log --oneline -1
