#!/usr/bin/env bash
# The whole e2e suite, faster (run inside devbox): STEP=x.y bash tools/dev/e2e_all.sh
# 1. specs that only read the dev HA: two processes per browser, side by side (a11y has its own
#    dashboard, but its two browsers share it: one process for both);
# 2. specs that delete or deliver files: alone, one at a time (they change everyone's feed);
# 3. timing and diagnostic specs: alone, so nothing else distorts the numbers.
set -uo pipefail
cd /work/e2e
out=/tmp/e2e; rm -rf "$out"; mkdir -p "$out"
fail=0
# HA just restarted? It answers before Vigie is loaded, and a page opened then never gets the card.
token=$(sed -n 's/^HA_TOKEN=//p' /work/dev/.env.test)
for i in $(seq 60); do
  curl -fs --max-time 2 http://ha:8123/ | grep -q vigie_static &&
    curl -fs --max-time 2 -H "Authorization: Bearer $token" http://ha:8123/api/states/sensor.vigie_index |
    grep -q '"phase": *"ready"' && break
  [ "$i" = 60 ] && { echo "Vigie isn't ready in the dev HA" >&2; exit 1; }
  sleep 1
done

run() { # run <name> <playwright args…>
  local name=$1; shift
  npx playwright test "$@" --output="$out/$name-results" --reporter=line >"$out/$name.log" 2>&1
  local rc=$?
  echo "== $name: exit $rc, $(grep -oE '[0-9]+ (passed|failed|skipped|flaky)' "$out/$name.log" | paste -sd' ')"
  if [ $rc -ne 0 ]; then grep -vE '^\[[0-9]+/|^$' "$out/$name.log" | tail -n 60; fi
  return $rc
}

READ=(chips screens keyboard player.spec playback filters rowclip states debug editor thumbs link fresh)
pids=()
for p in chrome-desktop chrome-phone webkit-phone; do for n in 1 2; do
  run "read-$p-$n" "${READ[@]}" --project="$p" --shard="$n/2" & pids+=($!)
done; done
run a11y a11y & pids+=($!)
for pid in "${pids[@]}"; do wait "$pid" || fail=1; done

run writes menu live extras || fail=1
run timing perf diag- || fail=1

# a new spec must be added to a group above
for f in tests/*.spec.ts; do
  n=$(basename "$f")
  case "$n" in a11y*|menu*|live*|extras*|perf*|diag-*) continue ;; esac
  ok=0; for r in "${READ[@]}"; do [[ "$n" == "$r"* ]] && ok=1; done
  [ $ok = 1 ] || { echo "NOT RUN: $n is in no group"; fail=1; }
done
[ $fail = 0 ] && echo "E2E OK" || echo "E2E FAILED"
exit $fail
