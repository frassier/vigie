# Vigie: instructions for Claude

## North star
**A fast, beautiful Netatmo-style timeline. Recordings are never public. Never lose a recording.**
Re-read this, ROADMAP.md and the relevant SPEC.md section at the start of every step and after any context compression.

## What this is
- A Home Assistant custom integration `vigie` (Python) that ships a Lovelace card, `custom:vigie-card` (TypeScript + Lit, one bundled file).
- The card shows Reolink clips and stills from a flat folder as a Netatmo-style "Fil d'actualité".
- Full spec: SPEC.md. Plan and status: ROADMAP.md. Interview answers: INTERVIEW.md (all defaults, 2026-12-14). Research with sources: `docs/research/`.
- **Target:** HA 2026.12 in Docker (`linuxserver/homeassistant`), no Supervisor. The user's real server and real HA are **out of reach on purpose**.

## Hard rules
**Safety (never lose a recording)**
- Never write into the media folder (`sorted/`) except the trash move on a confirmed delete and the restore move. Cache → `.cache/vigie/`, trash → `trash/`, index → `/config/vigie/`.
- Delete = move to the trash (30-day purge). Purge deletes only files Vigie itself trashed.
- Never `/config/www`, `/local/`, or static paths for media. Media goes only through authenticated views and signed links (1 h).

**Where you may work**
- Work only inside this repository's folder.
- `../_reference-netatmo/` (a sibling folder, outside the repository: the Netatmo screenshots) is **read-only**: never modify, move or rename anything there.
- Before opening, listing or using any other path (videos, Documents, Downloads, other projects, drives), **ask first**, naming the exact path and why. Never browse or search the user's folders.

**Data and credentials**
- Test only with self-generated data. Real recordings only with explicit permission, as copies, never modified.
- Never read browser data, saved passwords, credentials, tokens, SSH keys or `.env` files outside the project. Never ask for the user's HA token or server password.
- **"Home Assistant" MCP connector tools (`ha_*`) = the user's real HA.**
  - Never use them for testing; all HA testing happens in the local dev HA (http://localhost:8124).
  - Read-only lookups only when the user asks for one. On 2026-12-14 they asked me to look up their clip-sorting automation.
  - Never change anything there without the user's explicit OK for that exact change.

**Screenshots and logs**
- Screenshots only of the test browser or app, never the full desktop.
- No personal paths or real file names in logs, test reports, commits or the public repo.
- Never upload or paste the user's files anywhere.

**When permission is involved**
- A denied permission is final: don't work around it. Asking for access is a valid reason to stop.

## Working loop
For each ROADMAP step:
1. Re-read the North star, the step and its SPEC section.
2. Implement it with tests.
3. Run **all** tests: `pytest`, `vitest`, and Playwright for UI steps.
4. For UI steps:
   - Reload the card in the dev HA.
   - Take screenshots at 390×844 and 1440×900 and save them to `docs/screens/<step>/`.
   - Compare them with `_reference-netatmo/*.jpg` and SPEC §6.2, and fix the differences.
5. Tick the step in ROADMAP.md, then commit with a message that states what was proven.
6. Every 2–3 steps, run the 🔎 audit: drift against SPEC, shortcuts, skipped tests, TODOs.

Make reasonable choices without asking, and log them below.

**Stop only for:**
- (a) a decision that is really the user's (costly or irreversible, or a matter of taste with no good default)
- (b) things only the user can test, collected into `docs/USER-CHECKLIST.md`
- (c) milestones (MVP done, polish done), at which you say so and suggest a fresh chat.

## Environment (Windows host, everything in Docker)
- **Windows:** no git, Node or Python. **Do not install** anything on Windows. Use Docker Desktop (installed; 28 CPUs and 31 GB available to the containers).
- **Not yet created:** `dev/compose.yaml` (ROADMAP 0.1).
  - `ha`: `lscr.io/linuxserver/homeassistant:2026.12.2` (pulled), published on `localhost:8124`.
  - `devbox`: Python via uv, Node 22, ffmpeg, git and Playwright. The project is mounted at `/work`, and `node_modules` lives in a volume.
  - Volume `vigie-media` is mounted at `/media` in both containers. Test media must live there, not on a Windows bind mount, because inotify doesn't work across Windows mounts.
- **Commands** (fill in at 0.1):
  - `docker compose -f dev/compose.yaml up -d`
  - `docker compose -f dev/compose.yaml exec devbox <cmd>`
- **git** runs inside devbox: `git -C /work …`. Set `core.autocrlf=false`, and add `/work` as a `safe.directory`.
- **Test HA login:** a generated test user whose credentials are stored in `dev/.env.test` (git-ignored, created by the onboarding script). It is a local dev host only.
- **Viewing the dev HA:** the built-in browser pane can open http://localhost:8124 for visual checks. Playwright in devbox reaches it at `http://ha:8123`.

## Key technical facts (see `docs/research/` for sources)
**Marketplace and repo**
- HACS has been built in since HA 2026.11 as the "Marketplace", with one type per repo. So the integration serves the card itself: `async_register_static_paths` plus `frontend.add_extra_js_url`.

**Signed links**
- `async_sign_path(hass, path, timedelta)` signs with the calling user's refresh token.
- The secret lives only in memory, so **every link dies when HA restarts**.
- An expired or invalid signature returns 401 **and counts as a failed login** (IP ban risk). So the client re-signs **once**, never in a loop.

**Video playback**
- Serve media with `web.FileResponse` only. It gives 206, If-Range, ETag and sendfile. WebKit requires 206.
- iPhone/Safari needs HEVC tagged `hvc1` (cameras and ffmpeg often write `hev1`). A clip whose moov is at the end is slow through a proxy. Fix both with `-c copy -movflags +faststart -tag:v hvc1` into the cache.

**Folders and threads**
- Use watchdog 7.1.1, the same pin as core's `folder_watcher`. inotify doesn't fire on NFS/SMB mounts or on Docker Desktop's Windows mounts, so always reconcile on a timer as well.
- Put SQLite on its own single-thread executor, and scandir/stat in the executor. `time.sleep` in the loop raises.

**Tests and frontend**
- Tests use `pytest-homeassistant==2026.12.*`, the core-published package. Do not use `pytest-homeassistant-custom-component`.
- Frontend 2026.12 removed `mwc-*` and `ha-list*`. Depend only on `ha-card`, `ha-icon` and `ha-form`.

## Decision log
Newest at the bottom. Add a line for every non-obvious choice.
- 2026-12-13: **Name.** "Vigie" (French for lookout), domain `vigie`, card `custom:vigie-card`. The other candidates were Guet, Reofil, Clipfil and Sentinelle. No naming collision was found (vigieau and vigicrues are different domains).
- 2026-12-14: **Interview.** All defaults (SPEC §12).
- 2026-12-14: **Media details** come from a pure-Python MP4 box reader (under 64 KB read per file) instead of ffprobe for 50,000 files. ffprobe is only the fallback.
- 2026-12-14: **Event ids.** The public event id is `sha1(anchor file name)[:16]`. It stays stable across re-indexes and is used by v2 deep links.
- 2026-12-14: **Thumbnail links** are signed inside the `vigie/events` list response. Clip links are signed only on demand.
- 2026-12-14: **Breakpoints** come from the card's own width (720 px), not the viewport.
- 2026-12-14: **Expanded row colors.** The expanded row uses `#161A22`. The lighter `#2A2F3A` from ref 05 appears only while the ⋮ menu is open, because ref 04 shows no lighter background when no menu is open.
- 2026-12-14: **Commit identity.** Commits are made by `Vigie dev <vigie-dev@localhost>`, a neutral placeholder that keeps the user's identity out of the public repo. Before pushing, the user can keep it or rewrite it (INSTALL.md will say how).
- 2026-12-14: **Day text on the server.** `day` and `time` strings are computed on the server in HA's time zone, so every client shows the same values.

- 2026-12-14: **linuxserver HA 2026.12.2 ships watchdog 6.0.0** (core pins 7.1.1), Python 3.14.10, Pillow 13, PyAV 19, ffmpeg 8.1. So the manifest declares **no requirements**: watchdog is imported lazily, with polling/reconcile as the fallback. Tests pin watchdog 6.0.0. `pytest-homeassistant==2026.12.2` needs Python ≥ 3.14.2.
- 2026-12-14: **The 2020 file isn't "odd".** It's a plausible date, so it's shown on 2020-01-01 with no flag. `odd_date` = year < 2015 or more than 1 day in the future.
- 2026-12-14: **Spike 1 results** (all passed):
  - Signed links give 206 for `bytes=0-1`, and 401 when expired or unsigned.
  - H.264 plays and seeks to 80% in Chrome (desktop and phone) and WebKit.
  - The HEVC `hev1` clip with moov at the end plays in WebKit after the `hvc1` + faststart remux.
  - Chrome in the container has **no HEVC** (no GPU): `canPlayType` returns "" and the video **never fires `error`**, it just never loads. Hence the 8 s load timeout (SPEC §6.4).
  - **HA restart verified:** an old link gets 401 and a re-signed one gets 206.
- 2026-12-14: **Chromium-engine e2e tests use Google Chrome** (`channel: "chrome"`); Playwright's own Chromium has no H.264. WebKit stands in for iOS. Linux WebKit is *not* iOS, so iPhone remains on the user checklist.

- 2026-12-14: **Spike 2 results.**
  - Unpaced background work stalled the loop for up to 520 ms through GIL starvation, not GC. It's now paced: batches of about 5–8 ms, each followed by equal idle time.
  - watchdog reports a move from another folder as `created` with no `opened`. Such a file is treated as complete after 150 ms, which brought the incremental p95 down to 251 ms.
  - pytest-homeassistant's asyncio debug mode alone adds 40 ms of idle jitter, so the benchmarks turn it off.
  - Numbers are in `docs/perf/PERF.md`.
- 2026-12-14: **Test data scenes** are box-drawn (ground, wall, door, a person-like block) with light noise, gray IR at night, and an OSD-style label. Flat colors looked nothing like camera stills as thumbnails, and a noise/gradient attempt failed.

- 2026-12-14: **Dev DB volume.** The dev HA keeps `/config/vigie` (the index DB) on a Docker volume. On the Windows bind mount, SQLite made the name pass about 25× slower: 5% after 45 s, against all 66,597 files in about 30 s on the volume. The user's server has native ext4, but a slow `/config` disk (NAS/SD) would slow indexing, so this goes on the user checklist.
- 2026-12-14: **Dev HA setup.** The dev HA's Vigie entry is created through the real config flow by `tools/dev/setup_entry.py`, which is idempotent.

- 2026-12-14: **Virtualization.** `@lit-labs/virtualizer` was replaced by our own exact windowing (`card/src/window.ts`). The virtualizer lost smoothness as the list grew (ResizeObserver churn); ours holds 60 fps at 4× deep in 9,160 events and saves 9 KB gz. **Rule:** collapsed row heights are fixed in CSS (`.ev` 162/66 px, +46 px with a description, `.dayhead` 72 px) and must match `H_*` in `window.ts`. Only the expanded row is measured.
- 2026-12-14: **Thumbnails stay `loading="lazy"`.** Eager loading doubled the requests before the first scroll (P7).
- 2026-12-14: **Icons** are inline `@mdi/js` paths, not `ha-icon`: no icon-set download before the first paint.
- 2026-12-14: **P2 method.** Realistic decaying flings (6,000 px/s, ×0.998/ms), measured inside an already-loaded 3-month list. Details in PERF.md.

- 2026-12-14: **Accessibility (axe, P13).** The list is `role="region"` with the label "Événements"; `role="feed"` requires article-only children. The card is a labelled region, and the header is a plain div (a nested `<header>` banner landmark isn't allowed). The HA theme's red is replaced by `#b3261e` in light themes and `#ff8a80` in dark ones for contrast.
- 2026-12-14: **e2e tests run one at a time** (`workers: 1`): they share one dev HA and its data. The a11y test has its own dashboard, `vigie-a11y`. Timing tests (P1/P2/P7) run in `chrome-phone` only.
- 2026-12-14: **Public repo hygiene.**
  - Committed docs use placeholders (`$MEDIA`, OWNER). The owner's copies with real paths are `*.yours.md` (git-ignored).
  - `tools/public_check.sh` scans tracked files and all history against `dev/.private-patterns` (git-ignored). Run it before any push.
  - `tools/set_owner.sh USER` fills in the GitHub owner.
- 2026-12-14: **"Bulk" change notices are soft and throttled** (the P14 fresh install found this). They're one refresh per 5 s at most, with no skeleton, and never happen while an event is open, a menu or dialog is up, the list is scrolled, or the desktop player is playing; the pill counts them instead.
- 2026-12-14: **Background scans resume from a cursor; they never restart from the top.** A rescan over finished work is quadratic: it held HA at ~58% CPU. Counts over the whole index run at most once a minute. Rule: any background loop must end its pass when it finds no *real* work; failed items must not keep it busy.
- 2026-12-14: **Rule: never build `Intl.*` formatters in render paths.** Use the caches in `format.ts`: per-row labels with fresh formatters cut P2 from 58 to 42 fps at 4×. Always measure P2 with a **warm** cache (thumbnails ready), the realistic case. The test warms it itself.
- 2026-12-31: **P2 only means something on a quiet PC.** With the PC 40-90% busy with other work, every version drops to 47-55 fps (an old one too). Check the load first. To tell whether a change made scrolling heavier, compare builds with `diag-cost.spec.ts` (`CARD_FILE=<vigie-card.js>`, alternating): it counts CPU time, which load barely changes. 0.4.0 and 0.5.1 cost the same (2.70 and 2.63 s per 1,000 frames).
- 2026-12-14: **A plain HA config doesn't need `allowlist_external_dirs`** for `/media` (P14). INSTALL.md keeps it as a fallback note.
- 2026-12-14: **Rows have 10 px of room at the top** (`--row-top`), so the ⋮ circle sits inside the row's highlight (user report, 0.1.1 → 0.1.2). The day heading's padding moves by the same amount, so the rhythm is unchanged. `.spine-head` draws the line above the badge, except on a day's first row (`.first`). The e2e test `rowclip.spec.ts` guards it.
- 2026-12-14: **An untagged file only means "motion" when nothing else in the event has types.** Raw camera JPEGs (`Garage_00_<ts>.jpg`) would otherwise turn "Personne" into "Personne, Mouvement".
- 2026-12-14: **The user's own sorting automation** (not part of Vigie) moves clips into `sorted/` and adds the location and type tags. It only handles `.mp4` so far, so camera JPEGs stay unsorted. The details are in `docs/NOTES.yours.md` (git-ignored, private); never copy them into tracked files.
- 2026-12-14: **Spike 3 (smart crops): no AI runtime installs in the HA image.**
  - linuxserver HA 2026.12.2 is Alpine 3.24 (musl), Python 3.14.10.
  - It ships numpy 2.3.2, Pillow 13 and PyAV 19, and installs requirements with uv plus HA's wheel index.
  - onnxruntime, onnxruntime-openvino, openvino, opencv-python-headless, ai-edge-litert and tflite-runtime have no musl/cp314 wheel (`uv pip install --dry-run`).
  - **Plan:** a bundled YOLOX model (Apache-2.0), converted offline to a small graph plus weights, run by a minimal **numpy** interpreter. It must match onnxruntime's output in devbox.
  - No iGPU from inside HA: that would need a sidecar container.
  - **The user accepts a separate Docker container** if HA can't run it (2026-12-14). It's the fallback, and the way to use the iGPU (OpenVINO).
- 2026-12-14: **Smart crops (4.6) design.**
  - **Model:** `detect/model/yolox_tiny.{json,npz}` (fp16) from `tools/convert_model.py`. `detect/runtime.py` is the numpy interpreter (ops: Conv incl. depthwise, Sigmoid, Mul, Add, Concat, Slice, MaxPool, Resize nearest ×2, Reshape, Transpose).
  - **Worker:** `detect/worker.py` runs as a **separate process**: `sys.executable`, nice 10, OPENBLAS 1 thread, JSON lines over stdin/stdout. It can't stall HA's loop (no shared GIL) and a crash stays isolated. It imports no HA code; `yolox.py`/`crop.py` fall back to top-level imports.
  - **Storage:** table `detections(file_id, model, at, ms, boxes, crop, error)`. `MODEL_ID` is stored per row: a new model re-detects everything.
  - **Thumbnails:** cropped variants are `t{w}c` / `p{w}c`, for w ≤ 320 only. The video poster (640) and the lightbox (1280) stay whole.
  - **Order:** the backfill runs posters, then detection, then remux. Changes with "updated" events wake it too.
  - **Error handling:** a worker that returns nothing marks smart crop broken until restart (no retry loop). Per-image errors are stored, never retried.
  - **Tests:** they use HA's demo-camera photos (`homeassistant/components/demo/demo_*.jpg`), which ship with the test package. No downloaded or copyrighted test images live in the repo.
- 2026-12-14: **Crop rules are versioned (0.2.1, released in 0.3.0).**
  - `detect/crop.py` holds `CROP_REV`, `MARGIN` and `MIN_FRAC`.
  - Rev 1 was 0.3 and 0.3/0.45; rev 2 was 0.12/0.15. The user found both too loose.
  - **Rev 3 (2026-12-15)** matches Netatmo's reference thumbnails (ref 02: the subject fills the square, heavy zoom accepted): 0.04/0.08.
  - `choose()` prefers person > car > cat before score: a cat next to a person was picked (user).
  - Bumping `CROP_REV` makes the backfill recompute crops from the stored boxes (`async_recrop`), without re-detecting, and drop cached `*c` thumbnails.
  - Detections store the image `w`/`h`. Rev-1 rows get them from the clip size (posters) or the JPEG header (stills).
  - Poster crops are cut by ffmpeg from the full-resolution frame (`_render_crop`, falling back to the 960 px poster) and prewarmed after each detection batch.
- 2026-12-14: **Per-thumbnail analysis badge.** `files_for_events` returns `detect` (NULL/crop/none/error). The Presenter sends `thumbs[].crop` (pending/crop/none/error) only when smart crops are on. The card shows a 20 px badge (`.cs`), and `show_crop_status: false` hides it. Every detection batch pushes `updated` for its events so badges change live.
- 2026-12-14: **The "Mouvement" icon is `mdi:motion`** (speed lines). `mdi:motion-sensor`'s running figure looked like "Personne" (user).
- 2026-12-15: **Moments across cameras are a card-side grouping** (`card/src/group.ts`, user request).
  - The server keeps one event per camera, so matching, keys, trash, deep links and filters stay unchanged.
  - The card folds events starting within 30 s (or the first clip's length) of a moment's first event. There's no chaining, and the same day is required.
  - `raw` holds the server's events; `events` is a memoized getter over them. Delete and Undo loop over the members.
  - Trade-offs: the calendar counts server events, and the last row of a page can gain older members when the next page loads (its key then changes; it's off-screen).
  - Server-side groups (a `grp` column with local re-sweeps) were the alternative, kept for if those trade-offs bite.
- 2026-12-15: **Filters: `filter_style` auto = chips on two panes, two dropdowns on one column** (user: scrolling chips is impractical on a phone). On two panes the chips wrap and all fit, and one click beats open-tick-close.
- 2026-12-22: **A tap on a picture always plays a video, never opens the picture full size** (user, said twice). `clipForThumb` in `group.ts`: its own clip, else its camera's in the moment, else the moment's. The lightbox is only for rows without any clip.
- 2026-12-22: **Notification links = HA event `vigie_new_clip` + `#vigie=e:<key>`.** Vigie doesn't know the dashboard's path, so the event carries only the hash. Scans never announce: a restart or a big copy would send a burst.
- 2026-12-22: **Every cache job, background ones too, must be registered in `_inflight`**: two jobs for one image write the same `*.tmp`. A cancelled job kills its ffmpeg and frees its waiters.
- 2026-12-31: **Alarm changes are their own table and API list, not events** (user request). They have no files, so trash, matching, moments and keys don't apply. The card weaves them in by time (`feedModel`).
- 2026-12-31: **AI descriptions use HA's AI Task entities, off until one is picked** (user request). No key, provider or AI dependency in Vigie, and the user decides whether pictures leave the house. Never describe recordings from before it was turned on.
- 2026-12-31: **The dev HA has a manual alarm panel and a fake AI** (`dev/ha-template/custom_components/vigie_fake_ai`). Both options stay off except inside `extras.spec.ts`: alarm rows would change what other specs find on top.
- 2026-12-31: **Background work that uses the store goes through `runtime.spawn`.** Home Assistant cancels an entry's own tasks only after the unload, when the database is already closed.
- 2026-12-14: **`hacs.json` has no zip release.** The built card JS is committed inside the integration, so the Marketplace installs straight from the repository. The release workflow still attaches `vigie.zip` for manual copies.

## How to run things (devbox)
Run these from the repo root on Windows:
- **Containers:** `docker compose -f dev/compose.yaml up -d` (ha + devbox). The HA UI is at http://localhost:8124; log in with `HA_ADMIN_USER` / `HA_ADMIN_PASS` from `dev/.env.test`.
- **Unit tests, lint, typecheck (about 25 s):** `docker compose -f dev/compose.yaml exec -w /work devbox bash tools/dev/unit_all.sh`. Tests that measure speed run alone at the end: add new ones to `timed` there. pytest runs twice, with and without the generated test media, because GitHub has none (0.5.0 failed only there).
- **One pytest file:** `… exec -w /work devbox uv run pytest -q -p no:warnings tests/<file>`
- **Benchmarks:** add `-e VIGIE_BENCH=1` and run `tests/bench -s`. They need the 50k set.
- **Test data:** `… devbox uv run python tools/gen_testdata.py --count 50000 --clean` (or `--small`).
- **e2e, all of it:** `… exec -w /work -e STEP=x.y devbox bash tools/dev/e2e_all.sh`. Read-only specs run side by side per browser; specs that change the feed, and timing specs, run alone. Add a new spec to a group there.
- **e2e, one spec:** `… exec -w /work/e2e devbox npx playwright test <name>`. The projects are chrome-desktop, chrome-phone and webkit-phone.
- **Commit:** `… exec -w /work devbox bash tools/dev/commit.sh "message"`. It refuses if `.env` files or the HA config would be committed.
- **After changing integration code:** `docker compose -f dev/compose.yaml restart ha`.
- **PowerShell quoting:** it mangles nested quotes in `bash -c "…"`, so put anything complex in a script under `tools/dev/`.
- **New dev HA:** delete `dev/ha-config` and `dev/.env.test`, copy the contents of `dev/ha-template/` into `dev/ha-config/`, start `ha`, then run these in devbox: `uv run python tools/dev/onboard.py`, `uv run python tools/dev/setup_entry.py`, `uv run python tools/dev/setup_dashboard.py`.
- **Card:** `… exec -w /work/card devbox npm run build`, which typechecks, builds into `custom_components/vigie/frontend/` and checks the size. Then restart `ha`: the bundle URL carries its hash. Run `npx vitest run` for the unit tests.
- **Screenshots:** set `STEP=x.y` when running a spec; screenshots land in `docs/screens/x.y/`. `tools/dev/contact_sheet.py` builds sheets for review.
- **P14 fresh install:** `powershell -File tools/dev/fresh_install.ps1`, run from Windows.
- **Before publishing:** `… exec -w /work devbox bash tools/public_check.sh` must say `PUBLIC CHECK OK`.

## Status
- **MVP milestone reached (M0–M3), 2026-12-14.** Backend, card, docs and the public-safe repo are done; tagged `v0.1.0`. 240 pytest, 36 vitest and 79 e2e tests are green (the editor e2e had a 1-in-3 flake from HA's late translations, fixed in the test). P1–P16 are in `docs/perf/PERF.md`.
- **Published 2026-12-14:** https://github.com/frassier/vigie (public).
  - Release v0.1.0 is out, and CI is green: hacs, hassfest and tests.
  - The first CI run found an unload race in the indexer, now fixed.
  - Pushing uses a deploy key for this repo only (2026-12-22, user: no more login each time): `tools/dev/github_key.sh`, stored in the Docker volume `github_key`. No `gh` login. **Each release still needs the user's explicit yes.** CI status is public: `api.github.com/repos/frassier/vigie/actions/runs`.
  - Local commits made after the push aren't on GitHub yet.
- **Waiting on the user:**
  1. Install on the server: `INSTALL.yours.md` from step 3 (Marketplace custom repo).
  2. Send back `docs/USER-CHECKLIST.yours.md` results with the debug reports.
- **Next (fresh chat): M4 polish.** Start with 4.1, fixing the user's checklist findings, then 4.2–4.7 in ROADMAP.md. 4.6 (smart crops) waits for real JPEGs and starts with a permission ask. Re-read the North star first.
