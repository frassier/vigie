#!/usr/bin/env bash
# Replace the OWNER placeholder in the project's links with a GitHub username, and commit.
# Usage (inside devbox): bash tools/set_owner.sh YOUR_USER
set -euo pipefail
user="${1:?usage: set_owner.sh GITHUB_USER}"
[[ "$user" =~ ^[A-Za-z0-9-]{1,39}$ ]] || { echo "not a GitHub username: $user" >&2; exit 1; }
cd "$(dirname "$0")/.."
files=(custom_components/vigie/manifest.json card/src/vigie-card.ts README.md INSTALL.md)
sed -i "s#github.com/OWNER/vigie#github.com/${user}/vigie#g" "${files[@]}"
sed -i "s#github.com/YOUR_USER/vigie#github.com/${user}/vigie#g" INSTALL.md
sed -i "s#\"codeowners\": \[\]#\"codeowners\": [\"@${user}\"]#" custom_components/vigie/manifest.json
if [ -d card/node_modules ]; then (cd card && npm run build >/dev/null); fi
git add -A
git commit -q -m "Set GitHub owner to ${user}" || true
echo "Links now point to https://github.com/${user}/vigie"
