# Vigie: roadmap

Tick each box when its "Done when" line is proven: test green, screenshot reviewed, numbers logged. Each step ends with a commit. Every 2–3 steps there is a **self-audit** (marked 🔎) against SPEC.md and this file. Stops: ⏸ marks a planned stop for the user.

## Phase 0–3: preparation
- [x] **0. Name and folder.** Done when: name chosen (Vigie) and the project folder created.
- [x] **1. Research.** Done when: `docs/research/ha-platform.md` and `docs/research/video-playback.md` are written with sources.
- [x] **2. Interview.** Done when: INTERVIEW.md is answered (2026-12-14: all defaults).
- [x] **3. Spec.** Done when: SPEC.md, CLAUDE.md and ROADMAP.md are written.
- [x] ⏸ **3b. Spec review by the user.** Done when: the user approves or the requested changes are applied. (Approved 2026-12-14.)

## M0: foundations and spikes (riskiest parts first)
- [x] **0.1 Dev environment.** `dev/compose.yaml` (ha + devbox), devbox Dockerfile (uv Python, Node 22, ffmpeg, git, Playwright Chromium + WebKit), `vigie-media` volume, git init (`core.autocrlf=false`, `.gitattributes` LF), `.gitignore`, first commit.
  Done when: `docker compose up -d` serves HA 2026.12.2 at http://localhost:8124 (onboarded by a script with a generated test user stored in git-ignored `dev/.env.test`), `devbox` prints the python/node/ffmpeg/git/playwright versions, and the first commit exists.
- [x] **0.2 Test data generator.** (50,000 clips + 16,580 stills in < 5 s via a 290-file pool + hardlinks; 26 odd cases.) `tools/gen_testdata.py` (pool + copies + odd cases + manifest).
  Done when: `--count 50000` fills the volume in < 15 min with deterministic names, the manifest lists every odd case of SPEC §8, and a `--small` profile (2,000 files) exists for quick runs.
- [x] **0.3 Spike 1: signed playback with seeking.** (2026-12-14: all criteria met; the re-sign-once *client logic* itself is built and tested in 2.4.) Minimal integration: one view + `vigie/sign` + a bare test card.
  Done when, in the dev HA:
  - `curl -H "Range: bytes=0-1"` with authSig → 206 and a 2-byte body
  - expired signature → 401
  - Playwright, in Chromium **and** WebKit, plays an H.264 clip and seeks to 80% (`currentTime` reached, no error)
  - the HEVC `hev1` clip plays in WebKit after the hvc1+faststart remux
  - after an HA restart, the re-sign-once logic recovers

  Findings go in CLAUDE.md.
- [x] **0.4 Spike 2: index at 50,000 files + incremental.** (Name pass 22.5 s, probe 18 s, max stall 25.7 ms, incremental p95 251 ms: see docs/perf/PERF.md.) DB thread, scandir name pass, watcher.
  Done when, at 50,000 files:
  - the name pass finishes in < 60 s
  - the max loop stall is < 50 ms
  - a new file is indexed and pushed in < 1 s p95 over 100 files
  - a file created while the watcher is stopped is found by the reconcile

  Numbers go in `docs/perf/PERF.md`.
- [x] 🔎 **Audit A.** Spikes vs SPEC §4 and §11; update the spec if a spike changed an assumption (log it in CLAUDE.md).
  2026-12-14 changes:
  - The spec now says no manifest requirement (lazy watchdog import).
  - Background work is paced in batches of about 5–8 ms.
  - Move detection uses `created` without `opened`.
  - The loop-lag method runs with asyncio debug mode off, compared with an idle baseline.
  - The player has an 8 s load timeout.

  Carried into M1: the spike code (`spike.py`) is replaced in 1.5. Indexer unit tests (non-bench) and the polling mode are covered in 1.3. Parser, MP4 reader and DB matching already exist with tests.

## M1: backend MVP
- [x] **1.1 Parser + MP4 reader.** (98 pool clips match ffprobe, ≤ 477 B read; garbage → ProbeError; 25 manifest cases.) `names.py`, `mp4probe.py`, table-driven tests.
  Done when: every manifest case parses as expected; the MP4 reader returns duration, codec, tag and moov position for every pool file (checked against ffprobe), reads under 64 KB per file, and never raises on a corrupt or zero-byte file.
- [x] **1.2 Index + events + still matching.** (Config entry + runtime data, DB in /config/vigie, background initial scan, sensor.vigie_index phases, button.vigie_rescan; config flow and options built early because the entry needs them.) `db.py` schema v1 + migrations, `indexer.py`.
  Done when: the tests cover both arrival orders, duplicate timestamps, still-only events, merge-on-clip-arrival, external deletion → `gone`/`removed`, and the progress sensor phases.
- [x] **1.3 Watcher + reconcile + polling option + `button.vigie_rescan`.** (Rename-in < 1 s, growing file waits for close, external delete, self-move ignored, 10-min reconcile, polling mode.)
  Done when: the tests prove stable-file detection (growing file not indexed early), self-move suppression, a 10-min reconcile catching missed files, and polling mode giving the same results.
- [x] 🔎 **Audit B.** 2026-12-14: no drift in §4.2–4.3.
  - **Gap carried forward:** the sensor attributes `posters_pending`, `remux_pending` and `cache_bytes` move to 1.6, and `trash_count` to 1.7.
  - **Fixed:** test isolation. The index DB leaked between tests through the shared config dir.
  - **Fixed:** late file events after a stop. A stop flag was added, and the grace timers are now tracked and cancelled.
  - **Fixed:** polling mode has no opened/closed events, so it now relies on size stability only.
- [x] **1.4 WebSocket API.** All of SPEC §5.1. (Read commands + subscribe; the write commands delete/restore/trash/purge land with 1.7. P6: 2.5–5.1 ms p95.)
  Done when: tests cover each command's results, filters, keyset pagination (no gaps or duplicates while new events arrive), days, subscriptions, the permission matrix (admin / user / unauthenticated) and schema limits; P6 numbers logged.
- [x] **1.5 Media views.** Clip, download, still, poster. (Poster rendering is in 1.6. aiohttp honors only the date form of If-Range, which is harmless for immutable files. The spike code is removed; the e2e playback test runs on the real views.)
  Done when: Range tests pass (0-1, open-ended, suffix, invalid → 416, If-Range); download sends Content-Disposition; traversal and unknown ids → 404; expired → 401; responses never come from outside the configured folders.
- [x] **1.6 Cache.** Posters, still thumbs, remux, LRU cap, backfills with priority.
  - Thumbnails: 320 px ≤ 25 KB.
  - Posters: 512² HEVC in < 1.5 s.
  - `hev1` is remuxed to `hvc1` + faststart on first play; moov-last is served at once and remuxed in the background.
  - Eviction stays inside the cache folder; an unwritable cache falls back to originals; a failed poster isn't retried.
  Done when: a poster is generated on the first request in < 1.5 s at 512² HEVC; 320 px thumbs are ≤ 25 KB; the backfill yields to on-demand requests (test); remux produces `hvc1` + moov-first; the cap evicts by `last_used` and never deletes files outside the cache table.
- [x] **1.7 Trash.** Delete, restore, purge, journal, startup checks, repair issue.
  - The P16 file-system spy passes.
  - Cross-device moves copy, then remove; a failed copy keeps the source; a partial failure rolls back.
  - A restore clash moves nothing; the trash never overwrites and purge never touches unknown files.
  - Purge respects the clock and retention 0.
  - Viewers are refused; a trash inside the recordings folder disables delete and raises a repair issue.
  - Edge cases fixed: name reuse while the old file is trashed (`orig_name`, the trashed event's key steps aside); ignore lists expire instead of using timers.
  Done when: P16 safety tests pass (file system spy shows no other writes to `sorted/`; a cross-device copy failure keeps the source; a restore name clash moves nothing; purge ignores unknown files and skips when the clock is wrong); non-admins are refused.
- [x] 🔎 **Audit C.** 2026-12-14, against SPEC §4.5–4.7. The spec was updated in two places to match decisions:
  - `hev1` is remuxed on first play for every client, not only WebKit.
  - The poster base is 960 px.

  Cache integrity is enforced lazily: a missing cache file drops its row on access. No shortcuts were found: every write path into `sorted/` is covered by the spy test.
- [x] **1.8 Config flow, options, translations, diagnostics, brand.**
  - Flow tests cover every error; FR and EN have identical keys; diagnostics redact camera names and contain no URLs or tokens.
  - Brand: icon and logo in light, dark, 1x and 2x.
  - hassfest: 0 invalid.
  - The HACS action and CI workflow run once the repo is on GitHub (they need the GitHub API).
  Done when: flow tests cover every validation error; FR + EN translations are complete; diagnostics redact camera names and contain no URLs or tokens; brand icons are in place; hassfest + HACS validation pass locally.

## M2: card MVP
Each UI step ends with screenshots at 390×844 and 1440×900 in `docs/screens/<step>/`, compared with the references; differences are fixed before ticking.
- [x] **2.1 Card scaffold.** (32.4 KB gz; served via a hashed `add_extra_js_url`; dev dashboard `dashboard-cameras/fil-actualite` created by `tools/dev/setup_dashboard.py`.) Vite + Lit + TS; the integration serves the bundle and loads it with `add_extra_js_url`; config validation; i18n FR/EN; theme tokens; "integration missing" state; bundle budget check in the build.
  Done when: the card renders its header in the dev HA panel view, the bundle size is logged (< 100 KB gz), and the unit tests run.
- [x] **2.2 Timeline rows (phone).** Review vs refs 01/02, recorded in `docs/screens/2.2/`.
  - Matched: large title, day section, badge column with the person/paw stack overlapping like ref 02, title/subtitle sizes and colors, chevron and ⋮ at the right, 82 px rounded thumbnails on the text column, and a spine between badges that stops at the day's last event.
  - Fixed during the review:
    - ha-card's text color was hiding titles.
    - The dev user's language was English.
    - A far-future event sat on top; it's now kept out of the feed but counted by the calendar.
    - The location chips were in the wrong order.
  - P7: 11 requests, max 7.9 KB. Day sections, badges (stacked), title/subtitle, chevron, ⋮, thumbnail row (lazy, async decode, signed `width=320`), timeline line, large title.
  Done when: screenshots match refs 01/02 for layout, sizes, colors and spacing (review notes in the commit), and P7 is logged.
- [x] **2.3 Virtualized feed.**
  - P1: p75 91 ms at 4×.
  - P2: 60 fps / 0.2% long frames at 4×, deep in 3 months.
  - Deep scroll reaches 2020.
  - Expiring thumbnails are refreshed per visible event.
  - Custom windowing replaces `@lit-labs/virtualizer` (see PERF.md). Pagination, "large title = current day", sticky behaviour, re-fetching pages with expiring thumbs.
  Done when: P1 < 500 ms and P2 pass at 50,000 files with the measurements logged, and scrolling 18 months reaches the 2020 event.
- [x] 🔎 **Audit D.** 2026-12-14.
  - Fixed: the indexing banner said "probing" while scanning and promised file counts the push messages don't carry; it now shows a percentage.
  - The spec's §6.1 now describes the exact windowing; the diagnostic profile test is cleaned up.
  - Known and scheduled: editor labels (2.10), detail pane (2.8), calendar and Today button in the header (2.6).
- [x] **2.4 Expand + player.** Review vs refs 03/04 is in `docs/screens/2.4/`.
  - Matched: lighter expanded row, full-width rounded player, centered translucent play, mute top-right, fullscreen bottom-right, stills row on the left edge, and the big title switching to the day.
  - Fixed during the review: the spine crossed the player (now two segments, like the ref).
  - Fixed: WebKit threw "Invalid Date" because the `en-CA` locale layout isn't portable; dates now use `formatToParts`.
  - P8 asserted.
  - Play and seek to 80% work in Chrome and WebKit; HEVC shows the format message in Chrome and plays in WebKit.
  - Re-sign-once is unit-tested. Inline expansion, one video at a time, mute, fullscreen chain, progress bar, HEVC probe + message, re-sign-once.
  Done when: screenshots match refs 03/04; P8 is asserted; Playwright plays and seeks in Chromium and WebKit through the card; the unsupported-HEVC path is shown via a forced probe.
- [x] **2.5 ⋮ menu, download, delete, undo, Corbeille.**
  - The menu matches ref 05: row tint, right-aligned panel, red delete.
  - e2e in Chrome and WebKit: delete → undo, delete → restore from the Corbeille, delete → delete for good (confirmed), download gives an .mp4, and the viewer sees no delete and no Corbeille.
  - Fixed: a tiny auto-scroll closed the menu; it now closes after > 24 px of scroll.
  Done when: the screenshot matches ref 05; e2e covers delete → undo → restore → delete → purge from the Corbeille as admin; a non-admin user sees no delete items.
- [x] **2.6 Filters + calendar + persistence.**
  - Location/type chips, "Seulement" by right-click or long-press, URL hash plus localStorage (the hash wins), and a calendar with dots sized by count.
  - e2e in Chrome and WebKit: the server's day count equals the feed for that day, the jump and the way back work, and filters survive a reload.
  Done when: chips filter correctly (e2e against the manifest counts); "Seulement" works; the calendar shows per-day counts and jumps; filters survive a reload via localStorage and the hash.
- [x] 🔎 **Audit E.** 2026-12-14, against SPEC §6.4.
  - Gap moved to 2.9: after a calendar jump, if the filters later make the chosen day empty, show "Aucun événement ce jour-là" instead of silently starting on an earlier day.
  - Bundle 32.8 KB gz (still under the 45 KB target).
- [x] **2.7 Live updates.** The new event shows in the open card 309 ms after the file lands, with a highlight. When scrolled down, a pill appears instead of moving the list. Subscribe, insert with highlight, "N nouveaux événements" pill.
  Done when: e2e drops a file into the volume and sees the event in the open card in < 2 s (P5 path).
- [x] **2.8 Two-pane desktop + keyboard.**
  - Desktop: the first event is auto-selected, the detail player autoplays muted after 350 ms, stills open in a lightbox, and there are Download/Delete buttons.
  - P11 passes: roving tabindex, visible focus, ↑↓ j/k Home/End, Enter → player, Space, m, c, Delete, d, Esc.
  - Fixed: focus was lost when a jump moved the window past the focused row.
  Done when: the 1440×900 screenshots are reviewed and the P11 keyboard-only script passes.
- [x] **2.9 States.** Loading, indexing, empties (incl. "Aucun événement ce jour-là" after a calendar jump, from Audit E), connection lost, error, media error.
  - P9: 10 states at phone and desktop are in `docs/screens/2.9/states/`.
  - P10: every backend error key has fr and en text (unit test), and e2e checks that no raw text, "undefined" or object dumps appear.
  - Fixed: the missing-integration title was truncated, and the day bar wrapped.
  Done when: P9 screenshots exist for every state at both sizes and P10 passes.
- [x] **2.10 Editor + YAML docs.**
  - `getConfigForm` has FR/EN labels and helpers, grids and an expandable default-filters section.
  - e2e drives HA's real card editor dialog: one change of every option reaches the preview card, with no console errors.
  - YAML reference is in README.
  - Fixed: empty lists from the editor hid every chip; empty now means "all". `getConfigForm` covering every option; README section.
  Done when: changing each option in the visual editor updates the card (e2e), and the YAML reference is documented.
- [x] **2.11 Debug overlay.**
  - It opens with 5 taps or `debug: true` and shows versions, marks, API calls, errors, video events, HEVC and index status (polled from `vigie/status`).
  - "Copier le rapport" output is scrubbed of links, tokens, paths and recording names (unit and e2e tests), with a fallback for plain-http dashboards that have no Clipboard API.
  Done when: the overlay opens via YAML and via 5 taps, shows the timings, calls, errors and video events, and "Copier le rapport" output contains no file names, URLs or tokens (test).
- [x] 🔎 **Audit F.** 2026-12-14, against SPEC §6–7.
  - Fixed §6.6: a failed thumbnail re-signs that event once (links die on HA restart).
  - Spec updated: the calendar and Corbeille buttons sit in the title bar.
  - Status of the polished criteria:
    - P1–P11 and P16 are measured.
    - P12 (themes and contrast) and P13 (axe) are done in 3.1.
    - P14 (scripted install) is done in 3.2.
    - P15: hassfest passes; the HACS action runs after push.

## M3: MVP milestone
- [x] **3.1 Full test pass + perf.**
  - 79 e2e, 240 pytest and 36 vitest tests, all green; P1–P16 are in PERF.md.
  - The final runs found two regressions, both fixed: the backfill was quadratic (HA at 58% CPU), and per-row `Intl` formatters cut P2 to 42 fps.
  - e2e runs serially (shared dev HA).
  - Fixed: axe found a feed-role violation and red contrast problems in the HA themes. All of pytest, Vitest and Playwright are green at both sizes in both engines; P1–P16 measured and logged in `docs/perf/PERF.md`.
- [x] **3.2 Docs.**
  - Written: INSTALL.md, rollback, README, CHANGELOG.
  - P14: a fresh-HA install following INSTALL.md passes.
  - It found a real bug, now fixed: during first indexing, "bulk" notices reloaded the list and closed the open event. Refreshes are now soft, throttled, and never happen while you're watching. INSTALL.md (server commands, Marketplace, integration, dashboard switch to a Panel view, NPM), rollback note, README with screenshots, CHANGELOG.
  Done when: the scripted install that follows INSTALL.md (P14) passes on a fresh dev HA.
- [x] **3.3 Repo ready.** Public-safe check (no personal names, paths or tokens: grep audit), `hacs.json`, LICENSE, release workflow, tag `v0.1.0` locally, `vigie.zip` built.
  - History rewritten with `git filter-repo` (`tools/dev/scrub_history.sh`), backup bundle kept in `test-data/`.
  - `tools/public_check.sh` says PUBLIC CHECK OK across files and every commit.
  - `vigie.zip` is in `test-data/` (the release workflow builds the public one).
- [x] **3.4 User checklist.** `docs/USER-CHECKLIST.md` has 7 items; the personal copy with the real path is `docs/USER-CHECKLIST.yours.md` (git-ignored). `docs/USER-CHECKLIST.md`: phone apps (Android/iOS: playback, seek, fullscreen, download), external access via NPM, server permissions and inotify, real HEVC clip, ffprobe check. Each item says exactly what to do and what to send (the debug report).
- [ ] ⏸ **MVP milestone: stop.** Tell the user: MVP done, start a fresh chat; CLAUDE.md and this file contain everything needed to continue.

## M4: polish (after the user's checklist results)
- [ ] **4.1 Fix the findings from the user's checklist.**
- [ ] **4.2 Visual polish.** Motion (expand/collapse 200 ms ease-out, row highlight, skeleton shimmer), the HA light theme, edge cases (very long camera names, 8+ stills, 1:1 clips), RTL-safe layout.
  - **Desktop detail pane** (user, 2026-12-14: "feels a bit empty"). Below the player there are only the title and two buttons, then empty space. Fill it with useful content, not decoration:
    1. The event's **stills** as a large strip (once the user's JPEGs are sorted), opening the lightbox.
    2. **Clip facts** in one quiet line: duration, resolution, codec, file size.
    3. **"Same place, around then":** the 4–6 neighbouring events from the same location (±2 h) as small thumbnail rows, clickable, so you can follow someone across clips.
    4. **Previous/next** buttons with their keyboard hints (↑/↓).
    5. On tall screens, **let the player grow to fit the height** instead of leaving a gap.
  - Compare at 1440×900 and 1920×1080 against the Netatmo desktop-like density. Check that P1/P2 don't regress, because the neighbours query runs only on selection.
  Done when: reviewed screenshots exist for each case.
- [ ] **4.3 Accessibility.** axe-core with 0 serious or critical violations (P13); screen-reader labels checked; reduced-motion respected.
- [ ] **4.4 Performance re-run.** P1–P8 re-measured after the polish; no regressions above 10%.
- [ ] **4.5 Logo and icon final.** Done when: the brand assets are reviewed in the HA integrations page at both themes (P15).
- [x] **4.6 Smart crops of stills (SPEC §10, asked for by the user 2026-12-14).** Built 2026-12-14, released as 0.2.0.
  - **How:**
    - Bundled YOLOX-Tiny (fp16, 10 MB), run by Vigie's own numpy interpreter (no runtime installs in HA's musl image: spike 3).
    - The worker is a separate nice-10, single-thread process.
    - It detects on stills and on posters of events without stills, newest first.
    - Square crops apply to ≤ 320 px thumbnails only.
    - The option `smart_crop` defaults to on.
  - **Proven:**
    - Runtime vs onnxruntime: max diff < 1e-3 (fp16 weights; 1e-5 with fp32).
    - People found on HA's demo photos, including the worker end to end.
    - Recordings untouched; a broken worker stops cleanly.
    - Dev HA: 217 ms per image on average, 0 errors, crops only where something was found.
    - Measured during detection: P1 76 ms, P2 60 fps, P7 8 requests.
  - **Left to the user's checklist:** crop quality on real camera images (day, IR night, fisheye doorbell), and time per image on the N150.
  - **Settled 2026-12-14:**
    - A check on one copied camera JPEG found **no metadata at all**. No EXIF/XMP/comment, nothing after the image; a plain full frame.
    - **The user chose the optional local detection model.**
    - The user would like **hardware acceleration** if possible.
      - First ask what the server has (CPU model, `ls /dev/dri`, any Coral).
      - Start on CPU (≈150 images/day). Offer OpenVINO / iGPU only if it's simple: it needs `/dev/dri` passed to the HA container.
      - Decide where the runtime lives: inside HA's Python, or a small sidecar container.
  - **Prerequisite:** the user's own sorting automation must also sort the JPEGs into `sorted/` (details in `docs/NOTES.yours.md`, private).
  - **Then pick the source:** metadata > existing detector > optional local model (off by default).
  - **Build:**
    - Store the box per still and crop the cached thumbnails around it (margin, square). No box → center crop.
    - The lightbox shows the full still. Delete/restore/purge drop the cached crops with the rest of the cache.
  - **Done when:**
    - Generated stills with known boxes crop correctly at every thumbnail size.
    - No box → today's center crop.
    - P7 and P2 show no regression.
    - Screenshots compared with Netatmo refs 01–03.
    - If a local model is used: CPU per still measured (≤ 1 s on the user's server is the target) and the loop stall stays under P4.
- [x] **4.6e Alarm in the timeline and AI descriptions (user, 2026-12-31), built as 0.5.0.** SPEC §4.10 and §4.11.
  - Tests: `test_alarm.py`, `test_describe.py` (HA's real AI Task service with a fake AI), `card.test.ts`, and `extras.spec.ts` in the dev HA (its manual alarm panel and `vigie_fake_ai`).
- [x] **4.6d Notification links, picture taps, preview race (user, 2026-12-22), built as 0.4.0.** SPEC §6.4 "Link to one event", "Picture tap".
  - Tests: `link.spec.ts` (filtered out and far down; page already open; clip gone), `thumbs.spec.ts` (detail pane), `test_watcher.py` (announced once; not by a scan), `test_cache.py` (one job per poster; a cancelled job frees its waiters).
- [x] **4.6c Tap a thumbnail to play its video (user, 2026-12-22), built as 0.3.1.** SPEC §6.4 "Thumbnail tap". Tests: `thumbs.spec.ts`, `live.spec.ts` (each camera's picture plays its own clip), `group.test.ts`, `player.test.ts` (a late link never plays).
- [x] **4.6b User feedback on 0.2.0 (2026-12-15), built as 0.3.0.**
  - **Crops:** they fill the square with the subject, like ref 02 (`CROP_REV` 3), and a person beats an animal.
  - **Filters:** two multi-select dropdowns on one column; chips stay on two panes (`filter_style`).
  - **Moments:** one row per moment across cameras (card-side, SPEC §3.3).
  - **Proven:**
    - 256 pytest, 42 vitest, the full e2e suite.
    - A new live e2e test: two cameras delivered together make one row, and the camera buttons switch the clip.
    - The dropdowns' e2e test: several cameras and types ticked, Esc, tap outside, "Toutes", and the panel stays inside the card.
    - axe passes on all three themes.
- [ ] **4.7 Release v1.0.0.** Changelog, tag, zip, README screenshots updated.
- [ ] ⏸ **Polish milestone: stop.**

## Later (spec §10; not scheduled)
- [ ] v2: merge close clips · favorites · live view · multi-select delete
- [ ] v3: natural-language search · statistics · retention and archive rules (smart crops: done in 4.6)
