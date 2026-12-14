#!/usr/bin/env bash
# Before publishing: no personal data or secrets in tracked files OR anywhere in git history.
# Usage (inside devbox): bash tools/public_check.sh
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0
# personal identifiers of this machine/owner, kept in a git-ignored file so this script itself stays clean
patterns_file="dev/.private-patterns"
if [ ! -f "$patterns_file" ]; then echo "missing $patterns_file (one regex per line)"; exit 2; fi
generic='(BEGIN (RSA|OPENSSH) PRIVATE KEY|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|HA_(ADMIN|VIEWER)_PASS=)'

echo "== tracked files"
if git grep -nIE -f "$patterns_file" -- . ':!tools/public_check.sh'; then fail=1; fi
if git grep -nIE "$generic" -- . ':!tools/public_check.sh' ':!tools/dev/onboard.py'; then fail=1; fi

echo "== history (every commit)"
if git log --all -p | grep -nIE -f "$patterns_file" | head -5 | grep -q .; then
  git log --all -p | grep -nIE -f "$patterns_file" | head -5; fail=1
fi
if git log --all -p -- . ':!tools/dev/onboard.py' ':!tools/public_check.sh' | grep -nIE "$generic" | head -3 | grep -q .; then fail=1; fi

echo "== files that must never be tracked"
if git ls-files | grep -E '(^|/)\.env|ha-config/|fresh-config/|\.yours\.md$|test-data/'; then fail=1; fi

[ $fail -eq 0 ] && echo "PUBLIC CHECK OK" || echo "PUBLIC CHECK FAILED"
exit $fail
