# Vigie performance log

Every measurement of SPEC §7 ("Definition of polished") is logged here with date, commit and environment.
Raw JSON from the benchmarks: `test-data/perf/*.json` (git-ignored, regenerated on every run).

**Dev environment** (unless noted): Windows 11 host, Docker Desktop 29.10 (28 CPUs, 31 GB),
devbox container (Python 3.14.11, watchdog 6.0.0, pytest-homeassistant 2026.12.2), test media on a
Docker volume (ext4 in the Docker VM, inotify works). Data: `tools/gen_testdata.py --count 50000`
= 50,018 clips + 16,580 stills (66,601 files, 2025-08-23 to 2026-12-14).
Loop-lag probe: how late a 10 ms `asyncio.sleep` wakes up, sampled continuously; asyncio debug mode **off**
(as in production HA). Idle baseline in the same run: max 0.7 ms, p99 0.4 ms.

## P4: background index of 50,000 files (Spike 2, ROADMAP 0.4), 2026-12-14
| Measure | Target | Result |
|---|---|---|
| Name pass (list + parse + insert + still matching), 66,601 files | < 60 s | **22.5 s** |
| Probe pass (MP4 headers), 50,017 clips | < 5 min | **18.0 s** |
| Max loop stall during name pass / probe pass | < 50 ms | **25.7 ms / 9.0 ms** |
| p99 loop stall added over idle (name / probe) | < 10 ms | **5.5 ms / 0.8 ms** |
| Reconcile with nothing changed | (cheap) | **0.81 s** |
| Index DB size | | 37.7 MB |

## P5: incremental update, 2026-12-14
100 files dropped one at a time: 50 by atomic rename from another folder (how the pipeline delivers), 50 by direct write.
| Measure | Target | Result |
|---|---|---|
| p95 file → `added` change pushed | < 1 s | **251 ms** (p50 173 ms, max 262 ms) |
| p95 rename-in / direct write | | 256 ms / 120 ms |
| File added while the watcher was stopped | found by reconcile | **yes** |

## P6: query speed at 50,000 files (ROADMAP 1.4), 2026-12-14
Measured end to end through the real WebSocket API: a hass test client, JSON, and signing every thumbnail link. 50 runs each, debug mode off.
| Query | Target | p95 |
|---|---|---|
| `vigie/events`, first page (40) | < 30 ms | **2.5 ms** |
| `vigie/events`, filtered (sonnette + visitor) | < 30 ms | **2.5 ms** |
| `vigie/events`, page about 6 months deep (keyset cursor) | < 30 ms | **3.5 ms** |
| `vigie/days`, 13 months (396 days) | < 50 ms | **5.1 ms** |

## P3: card bundle, 2026-12-14
| Measure | Target | Result |
|---|---|---|
| `vigie-card.js` gzipped (Lit + custom windowing + inline MDI icons) | < 100 KB (target 45 KB) | **23.5 KB** (75 KB raw). It was 32.4 KB with `@lit-labs/virtualizer`. |

## P1: first events visible, 2026-12-14
Chrome, 390×844, **4× CPU throttle**, dev HA with the 50k set. Measured from the card's `connectedCallback` to the first event rows painted (rAF after render), 10 runs.
| Target | p50 | p75 | max |
|---|---|---|---|
| < 500 ms (p75) | 85 ms | **91 ms** | 102 ms |

## P2: smooth scrolling, 2026-12-14
The scripted flinging repeats flings from 6,000 px/s with iOS-like deceleration (×0.998/ms), relaunching under 300 px/s, for 60 s. Measurement starts **after loading 3 months (9,160 events)**, from the middle of the list. Chrome in Docker uses software GPU raster.
| Run | Target | fps | frames > 33 ms |
|---|---|---|---|
| 4× CPU throttle | ≥ 55 fps, < 5% | **60** | **0.2%** |
| 1× | | 60 | 0% |

How we got there:
1. **Maximum-speed scroll test.** The first test held 400 px/frame (24,000 px/s) for 90 s, which no thumb does: 18 fps at 4×. Replaced by the decaying flings above.
2. **Layout thrash.** A CPU profile showed `onFeedScroll` reading `scrollTop` and forcing layout every frame. Removed.
3. **`@lit-labs/virtualizer` degraded with list length.** Near the top it gave 54 fps / 7.5% long frames; deep in 9,160 events, 33–39 fps / 24%. A Chrome trace showed ResizeObserver callbacks at 608 ms per 10 s (103 ms near the top), from re-estimating sizes.
4. **Replaced by exact windowing** (`card/src/window.ts`):
   - fixed CSS row heights (day 72 px, event 162 px or 66 px) and prefix-sum offsets
   - one `scrollTop` read per animation frame, and O(log n) range lookup
   - only the expanded row measured

   Result: 60 fps / 0.2% at 4×, with a 9 KB smaller bundle.
5. **Eager image loading was tried and reverted.** It broke P7 (20 requests).

## Deep scroll
Scrolling to the end loads all **50,017** events and shows "Mercredi 1 janvier 2020" and the year-2000 odd case: 19 s with `page_size: 200`.

## P7: thumbnails, 2026-12-14
Chrome, dev HA with the 50k set, first screen of the feed, no scrolling.
| Measure | Target | Result |
|---|---|---|
| Thumbnail requests before the first scroll | ≤ 12 | **7** with custom windowing (11 with the virtualizer) |
| Largest 320 px thumbnail | ≤ 25 KB | **7.9 KB** (average 3.8 KB) |

## P5, end to end in the browser (ROADMAP 2.7), 2026-12-14
A clip is delivered like the pipeline does (copy, then atomic rename into `sorted/`) while the card is open in Chrome.
| Measure | Target | Result |
|---|---|---|
| File renamed in → row visible in the open card | < 2 s | **309 ms** |

## Full pass for the MVP (ROADMAP 3.1), 2026-12-14
The whole Playwright suite ran one test at a time on chrome-phone, chrome-desktop and webkit-phone: **79 passed, 0 failed** (44 skipped by design: layout-specific tests, opt-in diagnostics).
| # | Criterion | Result |
|---|---|---|
| P1 | First events, p75 at 4× CPU | **114 ms** (p50 111), warm cache, full final run. Earlier cold-cache run: 89 ms. |
| P2 | Fling deep in 3 months at 4× | **59 fps, 1.5% long frames**, warm cache, full final run (see "Regressions" below) |
| P3 | Bundle | **37.5 KB gz** |
| P5 | File → visible in the open card | **306 ms** |
| P7 | Thumbnails before the first scroll | **10 requests, 7.9 KB max** |
| P8 | Videos loaded at once | **≤ 1** (e2e) |
| P9 | States at both sizes | **10 states × 2 sizes** in `docs/screens/2.9/states/` |
| P10 | Error messages | **every backend key in fr+en**; no raw text in any state |
| P11 | Keyboard only | **pass** (desktop) |
| P12 | Themes | Netatmo, HA light and HA dark screenshots in `docs/screens/3.1/themes/` |
| P13 | axe-core in the card | **0 findings of any severity** (3 themes × 2 sizes) |
| P14 | INSTALL.md on a fresh HA | **pass** (`tools/dev/fresh_install.ps1`). A plain config did *not* need `allowlist_external_dirs`. |
| P15 | hassfest | **0 invalid**. The HACS action runs once the repo is on GitHub. |
| P16 | No writes into recordings | **pass** (file-system spy test) |

## Regressions found by the final runs (2026-12-14) and fixed
1. **The background backfill was quadratic.** Each round re-scanned past every event that already had a poster, and recounted the whole index each time, so the dev HA sat at **~58% CPU** for half an hour after install. It now uses a cursor, recounts at most once a minute plus when going idle, and skips failed items. Once its work is done, HA idles at **0.1–0.2% CPU**.
2. **P2 fell to 42 fps / 25% long frames at 4×** once the cache was warm (every thumbnail now arrives immediately), and P1 to 151 ms. The cause: each row's accessible label (added in 2.8) built new `Intl.DateTimeFormat` objects on every render. Formatters, "today" (per minute) and day labels are now cached: **P2 58 fps / 2.4%, P1 p75 113 ms**, with a warm cache, which is the realistic case.

## Smart crops (4.6, 0.2.0), 2026-12-14
- **Detector** (YOLOX-Tiny via the numpy runtime, one thread, separate process with nice 10): 217 ms per image on average in the dev HA (desktop CPU), including JPEG decode. About 0.6–0.8 s expected on an N150 (user checklist §8).
- **During detection** (worker busy on a 58,861-image backlog): P1 p75 76 ms, P2 60 fps / 0.3% long frames, P7 8 requests. HA's own process stays around 10% CPU; the worker uses one core.
- **P7 found a data-dependent overshoot** (17 thumbnails when the rows just below the screen had several stills each). Fixed: no overscan before the first scroll, so only the rows on screen load (17 → 10 on the same data). Full run afterwards: 83 passed, P1 63 ms, P2 60 fps / 0%, P7 12.

## How the numbers were reached (Spike 2 log)
1. First run, unpaced batches of 1,000: name pass 3.1 s, probe 7 s, but the **loop stalled up to 393 ms / 520 ms**. The cause was GIL starvation (convoy effect): Python-heavy work in the DB and executor threads keeps the loop thread waiting for the GIL after each syscall. GC was measured and ruled out (102 collections, 16 ms total). No loop callback was itself slow.
2. **Fix: pacing.** Batches are sized for about 5–8 ms of work, and each is followed by an equal idle period (`DUTY_IDLE = 1.0`). Throughput drops about 3–7× and stays far within targets; stalls drop to the batch length.
3. Rename-in latency was 2.5 s, because watchdog reports a move from another folder as `created` with no `opened`, and that fell back to the 2 s stability check. **Fix:** a `created` with no `opened` within 150 ms is a complete file.
4. asyncio debug mode (on in pytest-homeassistant) by itself showed 40 ms idle jitter, so the benchmark turns it off to match production.

Reproduce: `docker compose -f dev/compose.yaml exec -e VIGIE_BENCH=1 -w /work devbox uv run pytest tests/bench -s`
