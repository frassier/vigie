#!/usr/bin/env bash
# Rewrite git history replacing personal strings (rules in dev/.scrub-rules, git-ignored).
# Keeps a full backup bundle in test-data/ (git-ignored, local only). Run inside devbox.
set -euo pipefail
cd /work
mkdir -p test-data
git bundle create "test-data/pre-scrub-$(date +%Y%m%d-%H%M%S).bundle" --all
git status --porcelain | grep -q . && { echo "commit or stash first" >&2; exit 1; }
uvx --quiet git-filter-repo --replace-text dev/.scrub-rules --force
git log --oneline | head -3
echo "commits: $(git rev-list --count HEAD)"
