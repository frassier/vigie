#!/usr/bin/env bash
# Commit everything with a message (run inside devbox): tools/dev/commit.sh "message"
set -euo pipefail
cd /work
git config user.name >/dev/null || git config user.name "Vigie dev"
git config user.email >/dev/null || git config user.email "vigie-dev@localhost"
if git ls-files --others --exclude-standard | grep -qE '(^|/)\.env|ha-config/'; then
  echo "refusing: secrets or dev HA config would be committed" >&2; exit 1
fi
git add -A
git commit -q -m "$1"
git log --oneline -1
