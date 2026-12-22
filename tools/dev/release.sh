#!/usr/bin/env bash
# Publish a new version: checks versions match, public check, tag vX.Y.Z, push main + the tag.
# Run inside devbox, after the user's yes to publish this version. Pushes use the repo's deploy key
# (tools/dev/github_key.sh): no login.
# Never moves an existing tag.
set -euo pipefail
cd /work
v="${1:?usage: release.sh X.Y.Z}"
[[ "$v" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "bad version $v" >&2; exit 1; }
grep -q "\"version\": \"$v\"" custom_components/vigie/manifest.json || { echo "manifest.json is not $v" >&2; exit 1; }
grep -q "VERSION: Final = \"$v\"" custom_components/vigie/const.py || { echo "const.py is not $v" >&2; exit 1; }
grep -q "const ge = \"$v\"\|\"$v\"" custom_components/vigie/frontend/vigie-card.js || { echo "card bundle is not $v (rebuild)" >&2; exit 1; }
grep -q "^## $v" CHANGELOG.md || { echo "CHANGELOG.md has no $v entry" >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "uncommitted changes" >&2; exit 1; }
git rev-parse -q --verify "refs/tags/v$v" >/dev/null && { echo "tag v$v already exists" >&2; exit 1; }
bash tools/public_check.sh | tail -1 | grep -q "PUBLIC CHECK OK" || { echo "public check failed" >&2; exit 1; }
git tag -a "v$v" -m "Vigie $v"
git push -q origin main
git push -q origin "v$v"
echo "pushed main and v$v"
