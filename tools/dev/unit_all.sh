#!/usr/bin/env bash
# Every check but e2e, side by side (run inside devbox): lint, typecheck, vitest, pytest in 6 parts,
# twice: with the generated test media, and without it, as on GitHub (0.5.0 failed only there).
# The tests that measure speed run after, alone: the others would slow them down.
set -uo pipefail
cd /work
out=/tmp/unit; rm -rf "$out"; mkdir -p "$out"
names=(); pids=()
job() { local n=$1; shift; "$@" >"$out/$n.log" 2>&1 & pids+=($!); names+=("$n"); }
job ruff uv run --no-sync ruff check .
job tsc npx --prefix card tsc --noEmit -p card
job vitest bash -c 'cd card && npx vitest run'
timed=(tests/test_cache.py::test_poster_hevc_square_and_sizes tests/test_watcher.py::test_rename_in_is_indexed_fast)
mapfile -t files < <(ls -S tests/test_*.py)
for n in 0 1 2 3 4 5; do
  part=(); for i in "${!files[@]}"; do [ $((i % 6)) = "$n" ] && part+=("${files[$i]}"); done
  job "pytest-nomedia-$n" env VIGIE_TEST_POOL=/nonexistent uv run --no-sync pytest -q -p no:warnings -p no:cacheprovider --basetemp="$out/nomedia$n" "${timed[@]/#/--deselect=}" "${part[@]}"
  job "pytest-$n" uv run --no-sync pytest -q -p no:warnings -p no:cacheprovider --basetemp="$out/tmp$n" "${timed[@]/#/--deselect=}" "${part[@]}"
done
fail=0
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then echo "ok   ${names[$i]}: $(grep -E 'passed|Tests ' "$out/${names[$i]}.log" | tail -n 1)"
  else fail=1; echo "FAIL ${names[$i]}"; tail -n 50 "$out/${names[$i]}.log"; fi
done
uv run --no-sync pytest -q -p no:warnings -p no:cacheprovider "${timed[@]}" >"$out/timed.log" 2>&1 || fail=1
echo "timed: $(tail -n 1 "$out/timed.log")"
[ $fail = 0 ] && echo "UNIT OK" || echo "UNIT FAILED"
exit $fail
