#!/usr/bin/env bash
# One-time: create the public GitHub repo from this checkout and push main + tags. Run inside devbox
# after `gh auth login`. Refuses unless tools/public_check.sh passes.
set -euo pipefail
cd /work
user="${1:?usage: publish_github.sh GITHUB_USER}"
[ -z "$(git status --porcelain)" ] || { echo "uncommitted changes" >&2; exit 1; }
bash tools/public_check.sh | tail -1 | grep -q "PUBLIC CHECK OK" || { echo "public check failed" >&2; exit 1; }
git tag -f -a v0.1.0 -m "Vigie 0.1.0 (MVP)" >/dev/null
gh auth setup-git
gh repo create "${user}/vigie" --public \
  --description "Netatmo-style event timeline for Reolink clips in Home Assistant (integration + card)" \
  --source /work --remote origin
git push -u origin main
git push origin v0.1.0
gh repo edit "${user}/vigie" --enable-issues \
  --add-topic home-assistant --add-topic hacs --add-topic homeassistant-integration \
  --add-topic lovelace-card --add-topic reolink --add-topic timeline
gh repo view "${user}/vigie" --json url,visibility,defaultBranchRef --jq '"\(.url) \(.visibility) \(.defaultBranchRef.name)"'
