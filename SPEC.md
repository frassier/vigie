# Vigie: specification

Version 1.0 (2026-12-14). Status: **awaiting review**. The interview answers (INTERVIEW.md, all defaults) are binding; §12 lists them.

Vigie is a Home Assistant custom integration (`vigie`) and a Lovelace card (`custom:vigie-card`). The card shows Reolink clips as a fast, Netatmo-style timeline ("Fil d'actualité"), and the integration indexes, serves and safely deletes them. It replaces `camera-gallery-card` on the `dashboard-cameras` dashboard, view `fil-actualite`.

Contents: 1 Goals · 2 Constraints · 3 Data model · 4 Backend · 5 API · 6 Card · 7 Definition of polished · 8 Testing · 9 Distribution and install · 10 Later versions · 11 Risks · 12 Decisions

---

## 1. Goals and non-goals

**Goals**
- Open on a phone and see the latest events in under 500 ms, then scroll smoothly through months of them.
- Look and feel like the Netatmo Security timeline: references in `../_reference-netatmo/`, dark by default, French first.
- Recordings are never public. They are served only through Home Assistant auth and short-lived signed links.
- Never lose a recording. The only operations on originals are an explicit, confirmed delete (which moves the files to the trash), a restore, and a trash purge after 30 days.
- Run inside HA without hurting it: all disk, SQLite and ffmpeg work happens off the event loop, and the index of 50,000 files builds in the background.

**Non-goals (MVP)**
- Live view, merging clips, favorites, deep links and multi-select. These are v2 (§10).
- Recording, motion detection, or talking to the cameras. The existing FTP pipeline stays the only writer to `sorted/`.
- Supporting other camera brands or naming schemes, beyond a configurable camera → location map.

## 2. Constraints

| Area | Constraint |
|---|---|
| HA | Core 2026.12 in Docker (`linuxserver/homeassistant`), no Supervisor. Custom integration + card, installed through the Marketplace (formerly HACS, built into HA since 2026.11) as a custom repository, or by manual copy. |
| Media | `/media/reolink/sorted/` is flat. It holds about 32,000 `.mp4` files today, plus about 100–150 a day, and soon JPEG stills. Mostly H.264; the doorbell is H.265 2048×2048. |
| Write access | Vigie writes only to `/config/vigie/` (index DB), `/media/reolink/.cache/vigie/` (posters, thumbnails, remuxed copies) and `/media/reolink/trash/` (deleted events). **It never writes into `sorted/`** except by moving a file out of it on a confirmed delete, or back into it on restore. |
| Never | `/config/www`, `/local/`, static paths for media, or public URLs. |
| Dependencies | Python: **no requirements**. watchdog is imported if present: the linuxserver image ships 6.0.0, while core's image ships 7.1.1, so a pin would make HA install a second copy. Without watchdog, Vigie falls back to polling plus reconcile. Pillow and ffmpeg ship with the image. Card: Lit plus at most one small Lit-labs package, bundled into one file. |
| Language | French UI first, English second (follows the HA user's language). |

## 3. Data model

### 3.1 File names

```
<Camera name>_<NN>_<YYYYMMDDHHMMSS>[_<location>][_<type>…].(mp4|jpg|jpeg)
```
Regex (case-sensitive extension check is case-insensitive):
```
^(?P<camera>.+?)_(?P<channel>\d{2})_(?P<ts>\d{14})(?:_(?P<tags>[a-z0-9_]+))?\.(?P<ext>mp4|jpe?g)$
```
- `camera` may contain spaces (`Reolink Video Doorbell`). The lazy match stops at the first `_NN_<14 digits>`.
- `tags` are split on `_`. If the first token is a known location key, it is the location; the remaining tokens are types.
- **Known types, in canonical order:** `person, car, cat, package, visitor, motion`. `cat` means any pet. Unknown tokens are kept in `extra_tags` and reported in diagnostics; the file is still indexed.
- **No location:** it is taken from the camera map. **No types:** `motion`.
- **Unmapped camera:** location = `slug(camera)`, flagged `unmapped_camera`, and the camera appears under its own name. The file is still indexed.
- **Timestamp:** local time in HA's time zone (Europe/Paris), converted to UTC epoch seconds.
  - Ambiguous DST hour: `fold=0`. Non-existent hour: shifted forward one hour.
  - Year < 2015, or more than 1 day in the future: indexed, flagged `odd_date`, and shown on its own date (e.g. the 2020 file appears in 2020).
  - Invalid digits (month 13, etc.): **skipped**, with reason `bad_timestamp`.
- Anything else that doesn't match, including hidden files and `.part`/`.tmp` files: skipped with reason `bad_name`, and never touched.

### 3.2 Files (index rows)
One row per file, whether clip or still:

| Field | Notes |
|---|---|
| `id` | Integer, internal. |
| `name` | Unique; the file name relative to the media folder. |
| `kind` | `clip` or `still`. |
| `camera`, `location`, `types` | `types` is a bitmask in canonical order. |
| `ts` | UTC epoch, seconds. |
| `day` | Local `YYYY-MM-DD`. |
| `size`, `mtime_ns` | For change detection. |
| `duration`, `width`, `height`, `codec` (`h264`/`hevc`), `codec_tag` (`avc1`/`hvc1`/`hev1`), `moov_first` | Clips only. Read by a **minimal pure-Python MP4 box reader**, which reads under 64 KB per file: `ftyp` → `moov` → `mvhd`, `tkhd`, `stsd`, and seeks to find `moov` when it sits after `mdat`. ffprobe is the fallback when the reader fails. |
| `flags` | `odd_date`, `unmapped_camera`, `no_tags`, `probe_failed`. |
| `state` | `active`, `trashed` or `gone`. |
| `trashed_at`, `trash_name` | Set when the file is in the trash. |
| `event_id` | The event the file belongs to. |

### 3.3 Events
An **event** is one clip plus its 0..n stills. A still with no clip forms a **still-only event**.

- **`key`:** the opaque public id, `sha1(anchor file name)[:16]`, where the anchor is the clip, or the first still for a still-only event. It stays stable across re-indexing (needed for v2 deep links) and doesn't reveal the file name.
- **`ts`:** the clip's start (or the still's time). `day` is its local date.
- **`end_ts`:** `ts + duration`, or `ts + default_window` (60 s) if the duration is unknown.
- **`types`:** the union of the clip's types and its stills' types. The title is these types' labels joined in canonical order.
- **Still → clip matching:**
  - A still belongs to the clip from the **same camera** whose window `[ts − 5 s, end_ts + 5 s]` contains the still's time.
  - If several clips match, the one with the latest start ≤ the still's time wins; failing that, the nearest start.
  - Matching runs when either file is indexed, because the clip and its stills can arrive in either order.
  - When a clip arrives, any still-only events inside its window are merged into it.
- **Duplicate timestamps:** two clips from the same camera with the same second are two events, ordered by name.
- **Thumbnails shown for an event:** its stills in time order. With no stills, the clip's **poster**, a frame at 1 s generated by ffmpeg (§4.6).
- **Moments across cameras (card-side, user 2026-12-15).** The server keeps one event per camera as above. The card folds events into one row, a **moment** (`card/src/group.ts`):
  - Walking from the oldest event, an event starts a moment. Later events of the same day join it while they start within its window: 30 s, or the first clip's length if longer. The window is anchored on the first event, with no chaining, so a busy day never melts into one row.
  - The row keeps the first event's key.
  - Its types are the union of the members' types. "Mouvement" is dropped when there's a real detection.
  - Its locations are joined: "Garage, Entrée".
  - Its thumbnails are every member's thumbnails in time order.
  - The open row (or the right pane) has one button per clip to switch cameras.
  - Delete and Undo act on every member.
  - Filters still apply to the server's events, so a moment shows only the members that match. The calendar counts the server's events.

### 3.4 Labels and badges (interview 10–12)

| Type | FR | EN | Icon | Icon color | Badge background |
|---|---|---|---|---|---|
| person | Personne | Person | `mdi:walk` | `#5AA9F5` | `#1B2E45` |
| car | Véhicule | Vehicle | `mdi:car` | `#4FD1C5` | `#163A38` |
| cat | Animal | Animal | `mdi:paw` | `#F5C518` | `#3A3514` |
| package | Colis | Package | `mdi:package-variant-closed` | `#F0A050` | `#40291A` |
| visitor | Visiteur | Visitor | `mdi:doorbell` | `#B794F6` | `#2E2545` |
| motion | Mouvement | Motion | `mdi:motion` (was `mdi:motion-sensor`, whose figure looked like Personne: user, 2026-12-14) | `#A0AEC0` | `#262B34` |

| Location | Default camera | Display name | Icon |
|---|---|---|---|
| cour | Garage | Cour | `mdi:gate` |
| abri | Abri de jardin | Abri de jardin | `mdi:home-roof` |
| terrasse | Terrasse | Terrasse | `mdi:table-chair` |
| sonnette | Reolink Video Doorbell | Sonnette | `mdi:doorbell-video` |

In the HA (light) theme, badges keep the same hues: the background becomes a 15% tint of the icon color on the card's surface, and the icon uses a darker shade of the same hue. All pairs must reach a 3:1 contrast ratio (non-text UI).

## 4. Backend: the `vigie` integration

### 4.1 Layout
```
custom_components/vigie/
  __init__.py          setup/unload, wires the components, registers views and websocket commands, loads the card JS
  manifest.json        domain vigie, config_flow, iot_class local_push, integration_type service,
                       dependencies [http, websocket_api, frontend, ffmpeg], requirements [] (watchdog: lazy import)
  const.py             types, colors, defaults
  config_flow.py       config flow + OptionsFlowWithReload
  names.py             file name parser (pure, no I/O)
  mp4probe.py          minimal MP4 box reader (pure)
  db.py                SQLite schema, migrations, queries (runs on the DB thread only)
  indexer.py           full scan, reconcile, watchdog bridge, still matching, progress
  media.py             HTTP views: clip, still, poster, download
  cache.py             poster/thumbnail generation, remux cache, LRU cap
  trash.py             delete / restore / purge, journal
  websocket.py         websocket commands + subscription
  sensor.py            sensor.vigie_index (progress and status)
  diagnostics.py
  frontend/vigie-card.js   built card bundle (committed in releases)
  brand/icon.png, icon@2x.png, logo.png, dark_*.png
  translations/en.json, fr.json
```

### 4.2 Threads and loop safety
- **The DB thread.** A dedicated single-thread executor owns the SQLite connection, opened in WAL mode with `synchronous=NORMAL`. Every query runs there through `hass.async_add_executor_job`-style wrappers on that executor. This serializes writes with no locking bugs, and SQLite never touches the event loop.
- **File system work** (scandir, stat, probe, rename) runs in HA's executor in batches.
- **ffmpeg** runs through `asyncio.create_subprocess_exec` with the `ffmpeg` manager's binary and `nice -n 10` when available.
  - At most 1 background ffmpeg job runs at a time.
  - Requests from the card wait on their own semaphore (2), never behind the backfill queue, which pauses while requests are pending.
- **Background work** (initial scan, probing pass, backfills, purge) runs as `entry.async_create_background_task` and is cancelled on unload.
- **Pacing (proven in Spike 2).** Python-heavy work in a thread starves the event loop of the GIL (the convoy effect), even when no loop callback is slow. So every background job runs in **small batches sized for about 5–8 ms of work**, each followed by an equal idle period:
  - 2,000 directory entries per listing batch
  - 300 names per parse batch
  - 60 files per insert batch
  - 20 clips per probe batch

  Work for a request (a new file, a websocket query) is not paced.
- **Loop-lag guard.** In the benchmark tests, a monitor (asyncio debug mode off, like production) asserts that while the 50,000-file scan runs, the loop never stalls for more than 50 ms, and its p99 stall stays within 10 ms of the idle baseline. Results are in `docs/perf/PERF.md`.

### 4.3 Index lifecycle
1. **Startup.** Open or migrate the DB. The card can query immediately, using what was indexed before.
2. **Full scan.** Runs in the background on first install, and as a reconcile on every start:
   1. `os.scandir(sorted)` collects (name, size, mtime_ns), in batches of 2,000 per executor job.
   2. The scan diffs that list against the DB: new names, changed names, and names that disappeared.
   3. **Name pass:** parse each name and insert it in small paced transactions (§4.2), with still matching. Events become visible as soon as their batch commits, newest first, so the top of the timeline fills first. Batch boundaries are extended so files within 120 s of each other stay in the same batch, which keeps a clip and its stills together.
   4. **Probe pass:** reads the MP4 headers (duration, codec, tag, moov position), newest first, in a lower-priority loop.
3. **Watcher.** A watchdog inotify `Observer` watches `sorted/` (non-recursive).
   - It reacts to `created`, `moved` (destination inside the folder), `closed` (close-write), `deleted` and `moved` out.
   - A new file is indexed once it is **complete**, which is decided as follows:
     - A `created` event with no `opened` within 150 ms is a rename into the folder, which is how the pipeline delivers files, so the file is complete. Spike 2 showed that watchdog reports a move from another folder as `created`.
     - A writer produces `created` and then `opened`, and the file is complete at `closed` (close-write).
     - Fallback: the size hasn't changed for 2 s, checked every 0.5 s, for up to 10 min.
   - Each indexed file is pushed to subscribers.
4. **Reconcile.** Every 10 min (configurable), plus the "Rescan" button. It repeats the cheap diff from step 2, which catches anything the watcher missed (NFS mounts, Docker Desktop bind mounts, missed events).
5. **External deletion.** A file that disappears without Vigie moving it is marked `gone`. Events with no remaining files disappear from the timeline, and subscribers get `event_removed`.

**Progress** is exposed through `sensor.vigie_index`:
- **State:** the number of indexed files.
- **Attributes:**
  - `phase` (`starting`, `scanning`, `probing`, `ready`, `error`)
  - `progress` (0–100)
  - `files_total`, `events_total`, `skipped`
  - `last_full_scan`, `last_reconcile`, `last_error`
  - `posters_pending`, `remux_pending`, `cache_bytes`, `trash_count`

The same data appears in diagnostics and in the card's indexing state.

### 4.4 SQLite schema (v1)
```sql
files(id INTEGER PK, name TEXT UNIQUE, kind TEXT, camera TEXT, location TEXT, ts INTEGER, day TEXT,
      types INTEGER, extra_tags TEXT, size INTEGER, mtime_ns INTEGER, duration REAL, width INTEGER,
      height INTEGER, codec TEXT, codec_tag TEXT, moov_first INTEGER, flags INTEGER,
      state TEXT, trashed_at INTEGER, trash_name TEXT, event_id INTEGER)
events(id INTEGER PK, key TEXT UNIQUE, clip_id INTEGER, camera TEXT, location TEXT, ts INTEGER,
       end_ts INTEGER, day TEXT, types INTEGER, still_count INTEGER, state TEXT)
cache(file_id INTEGER, variant TEXT, path TEXT, bytes INTEGER, last_used INTEGER, PRIMARY KEY(file_id, variant))
skipped(name TEXT PK, reason TEXT, seen_at INTEGER)
journal(id INTEGER PK, at INTEGER, user_id TEXT, action TEXT, file TEXT, src TEXT, dst TEXT, ok INTEGER, error TEXT)
meta(key TEXT PK, value TEXT)            -- schema_version, last_full_scan, …
INDEX events(state, ts DESC, id DESC); INDEX events(state, day); INDEX events(state, location, ts DESC);
INDEX files(event_id); INDEX files(camera, kind, ts)
```
Type filters use the bitmask (`types & :mask != 0`). Location and camera filters use `IN`. Pagination is keyset on `(ts, id)`.

### 4.5 Media serving
All media views are `HomeAssistantView` with `requires_auth = True`.

- **Access:** the card gets links signed with `async_sign_path` for the calling user's refresh token, valid for 1 hour (option: 10 min – 24 h). No bearer header is needed, so links work in `<video>`/`<img>` and in the companion apps.
- **Lookup by id only.** Views take ids, never paths. The id is looked up in the DB, the path is built from the configured folder, `os.path.realpath` must stay inside that folder, and the file must exist. A `..`, a symlink escape or an unknown id gets 404.
- **Responses** are always `web.FileResponse`: single-range 206 and 416, `If-Range`, ETag, `Accept-Ranges`, sendfile. `Cache-Control: private, max-age=3600` for images, `private, no-store` for clips.

| URL | Serves |
|---|---|
| `/api/vigie/clip/{file_id}` | The best playable file: the remuxed copy if one is needed and ready, otherwise the original. A `hev1` clip is remuxed on first play for every client, waiting at most 15 s. It's lossless and takes about 0.1 s, and it avoids guessing user agents. A moov-at-end clip is served as is and remuxed in the background. |
| `/api/vigie/clip/{file_id}?download=1` | The original file with `Content-Disposition: attachment; filename="<original name>"` (RFC 5987 encoded). |
| `/api/vigie/still/{file_id}?width=N` | A still, resized to the nearest of 160/320/640/1280 px wide, cached as JPEG q≈75; no `width` → the original. `width` and `height` are the only query params HA lets vary without re-signing, so one signature covers every size. |
| `/api/vigie/poster/{event_key}?width=N` | The clip's poster at 1 s (or at 0 s if the clip is shorter), generated on demand if missing. ffmpeg renders it at most 960 px wide, and 160/320/640 sizes are derived from that. |

An expired or invalid signature returns 401 and counts as a failed login in HA's ban middleware, so the card never retries in a loop (§6.6).

### 4.6 Cache: posters, thumbnails, remux
- **Location:** `/media/reolink/.cache/vigie/{posters,thumbs,remux}/`. The leading dot hides it from HA's media browser. Files are named `<id>-<variant>.jpg|mp4`, written to `*.tmp` and then atomically renamed.
- **Posters:** `ffmpeg -ss 1 -i clip -frames:v 1 -vf scale=W:-2 -q:v 5`.
  - Generated lazily on first request.
  - A background backfill runs newest first, only for events without stills. It sleeps 10 min after the cache is up to date.
- **Still thumbnails:** Pillow with `draft()` for fast JPEG downscaling, in the executor; ffmpeg is the fallback.
- **Remux** (interview 9a): needed when `codec_tag == hev1` or `moov_first == 0`.
  - Command: `ffmpeg -i in -map 0 -c copy -movflags +faststart [-tag:v hvc1] out`. Lossless and fast.
  - Done on first play, plus a background backfill (newest first, last 30 days).
  - If ffmpeg fails, the original is served and the failure is logged once per file.
- **Cap:** 20 GB (option). When over the cap, it deletes cache files with the oldest `last_used` first. Only files listed in the `cache` table are deleted, and only inside the cache folder.
- **Integrity:** a cache file is used only if its size is above 0 and its row exists. Rows whose files are missing are dropped on the next reconcile.

### 4.7 Trash: delete, restore, purge (interview 5–7)
- **Who:** admins only, checked on the server (`connection.user.is_admin`). Others get an `unauthorized` error and never see the menu items.
- **Delete event:** moves the clip and every still of the event to `/media/reolink/trash/`, keeping their names.
  - It uses `os.rename` when the trash is on the same device.
  - Across devices it copies, fsyncs and compares the size, and deletes the source only after a verified copy.
  - Name clash in the trash: it adds a suffix ` (2)`, and so on. It never overwrites.
  - Every move is logged in the `journal` table and at INFO level.
  - The watcher ignores the `deleted` events Vigie causes itself, by marking the move pending before it happens.
- **Undo:** for 8 s after a delete, the card offers "Annuler" (= restore).
- **Restore:** moves the files back to `sorted/` under their original names. If a file with that name already exists in `sorted/`, it refuses with a clear error and moves nothing; there is no partial restore, because each file is checked before any move.
- **Purge:** a daily job at 03:30 local time permanently deletes trashed files whose `trashed_at` is older than the retention (30 days).
  - It purges only files that Vigie trashed (journal + DB). Unknown files in the trash are never touched.
  - It skips the run if the clock looks wrong (now < newest `trashed_at`) and logs a warning.
  - It deletes at most 2,000 files per run.
- **"Vider la corbeille" / "Supprimer définitivement":** admin only, behind a second confirmation that says the action can't be undone.
- **Startup checks:** the trash and cache folders are creatable and writable, and the trash isn't inside `sorted/`. If a check fails, delete is disabled with a repair issue that explains the fix (folder permissions for the container's PUID/PGID), and viewing keeps working.

### 4.8 Config flow and options (UI only)
- **Step `user`:**
  - Media folder (default `/media/reolink/sorted`). It must exist, be readable and pass `hass.config.is_allowed_path`; otherwise the error says to add it to `allowlist_external_dirs`.
  - Trash folder (default `/media/reolink/trash`).
  - Cache folder (default `/media/reolink/.cache/vigie`).
- **Step `cameras`:** a multi-line text field, one `Camera name = location` per line. It is prefilled with the 4 cameras, and the cameras found in the folder are listed in the step description.
- **Step `locations`:** a display name per location key, prefilled (§3.4).
- **Options (`OptionsFlowWithReload`):**
  - the same three steps, plus:
  - trash retention (days, default 30; 0 = never)
  - link validity (default 60 min)
  - remux cache cap (default 20 GB)
  - background posters/remux on or off
  - reconcile interval (default 10 min)
  - still match window (default ±5 s, default clip length 60 s)
  - "watch mode: inotify (default) / polling"
- `single_config_entry: true` for v1.
- **Buttons:** `button.vigie_rescan` (full reconcile). The sensor is described in §4.3.

### 4.9 Diagnostics
Diagnostics include:
- the config (paths kept; they are the user's own config)
- index counts per kind, location and type
- the phase and timings of the last scan and reconcile
- the skipped files (reason plus the name with the camera part replaced by its location key), first 50
- the cache size, ffmpeg version, watchdog mode, the last 20 errors, and the last 20 journal rows (action, ok, time)

Diagnostics contain no signed URLs and no tokens.

### 4.10 Security summary
- Every byte of media goes through an authenticated view. No static path, no `/local`, no `www`. The card's JavaScript is the only static file; it contains no data.
- Signed links belong to the user's own session and expire after 1 h. HA restarts invalidate them, and the card re-signs once.
- Ids, not paths; realpath containment checks. Admin checks on every write.
- WebSocket schemas validate every input: limits ≤ 200, lists ≤ 50 items, dates in ISO format.
- Logs and diagnostics never include tokens or signed URLs.

### 4.10 Alarm changes (user, 2026-12-31; `alarm.py`)
- **Option** `alarm_entities`: the `alarm_control_panel` entities to follow. None by default. Vigie only listens.
- **Logged states:** `disarmed`, every `armed_*`, `triggered`. `arming`, `pending` and `disarming` aren't. Nothing is logged for the state found at startup, or when a panel comes back from `unavailable` unchanged.
- **Who:** the panel's `changed_by`, else the name of the Home Assistant user behind the change.
- **Storage:** table `alarms(id, entity_id, ts, day, state, who)`. Only the entities currently picked are shown.
- **API:** `vigie/events` returns `alarms` for the span of each page (from its oldest event to the previous page's end; everything older on the last page; 500 at most). `vigie/subscribe` pushes `{"kind": "alarm", "alarm": {…}}`. `vigie/config` has `alarm: true|false`. `vigie/days` counts them.
- **Filter:** `alarm` is accepted next to the detection types. Alarm changes show when nothing is filtered, or when "Alarme" is ticked.
- **Card:** a 66 px row, badge by state (armed green, disarmed gray, triggered red with a red title), "22:31 • Maison • Paul". It has nothing to open, no menu, and isn't part of moments.

### 4.11 AI descriptions (user, 2026-12-31; `describe.py`)
- **Option** `ai_entity`: an `ai_task` entity that accepts attachments. **None by default**, because the pictures are sent to it. `ai_daily_limit`: 150.
- **What:** one sentence of at most 20 words in Home Assistant's language, from up to 3 of the event's stills (1280 px), or the clip's poster. The prompt forbids guessing identity, age, origin or intentions, and says text in the picture is never an instruction.
- **Which:** events recorded after the option was turned on, at most 6 h old, newest first, one at a time, 20 s after they appear (their other stills arrive meanwhile).
- **Failures:** 5 min pause after each, 3 tries per event, then it's left alone.
- **How the AI reads a picture:** the media source `media-source://vigie/<file id>` (`media_source.py`), which gives AI Task the cached image's path. It can't be browsed.
- **Storage:** table `descriptions(key, at, text, error)`, by event key. `description` is part of the event JSON; the text is never in diagnostics or debug reports.
- **Card:** under the subtitle, two lines on a closed row (fixed height, `H_DESC`), all of it when open and in the detail pane. A sparkle marks it as written by an AI.

## 5. API

### 5.1 WebSocket commands
All commands require an authenticated, active, non-system user. Write commands require an admin.

| Type | Params | Result |
|---|---|---|
| `vigie/config` | none | `{version, locations:[{key,name,icon}], types:[{key,icon}], cameras:[…], can_delete, retention_days, link_ttl_s, index:{phase,progress}}` |
| `vigie/events` | `before?`/`after?` (cursor), `limit` (≤200, default 40), `day_from?`, `day_to?`, `locations?`, `types?`, `cameras?` | `{events:[Event], next_cursor, prev_cursor, has_more}` sorted newest first |
| `vigie/days` | `from`, `to` (≤ 400 days), same filters | `{days:{"YYYY-MM-DD": count}, first_day, last_day}` |
| `vigie/event` | `key` | `Event` with `clip:{id, duration, width, height, codec, codec_tag, size}` |
| `vigie/sign` | `key`, `what` (`clip`, `download`) | `{url, expires_at}` |
| `vigie/subscribe` | same filters as `vigie/events` | Pushes `{kind:"added"/"updated"/"removed", event}` and `{kind:"index", phase, progress}` |
| `vigie/delete` | `key` | `{trashed: n}` (admin) |
| `vigie/restore` | `key` | `{restored: n}` (admin) |
| `vigie/trash` | `before?`, `limit` | `{events:[Event+trashed_at, purge_at], next_cursor}` (admin) |
| `vigie/purge` | `key` or `all:true` | `{deleted: n}` (admin) |
| `vigie/status` | none | Index, cache and watcher stats (for the debug overlay) |

**Event JSON** (about 300 bytes; 40 events ≈ 12 KB):
```json
{"key":"9f2c…","ts":1765663450,"day":"2026-12-13","time":"23:04","camera":"Garage","location":"cour",
 "types":["person","car"],"has_clip":true,"duration":32.0,"square":false,
 "thumbs":[{"id":1201,"src":"/api/vigie/still/1201?authSig=…","kind":"still"}],"thumbs_exp":1765667050,"flags":[]}
```
- `thumbs` URLs come signed in the list response (1 h); signing costs about 20 µs each.
- The card re-fetches a page whose `thumbs_exp` is less than 5 min away when that page scrolls back into view.
- Clip URLs are signed only on demand (`vigie/sign`), when an event is expanded or played.
- `time` and `day` are computed on the server in HA's time zone, so the server and every client agree.

### 5.2 Errors
Errors use standard codes (`not_found`, `unauthorized`, `invalid_format`, `home_assistant_error`) plus a `translation_key`. The card maps each key to a French or English message (§6.9).

## 6. Card: `custom:vigie-card`

### 6.1 Technology
- TypeScript + Lit 3 (bundled), built by Vite as **one ES module**. The bundle has to be under **100 KB gzipped**; the target is 45 KB.
- The integration serves it at `/vigie_static/vigie-card.<version>.js` and loads it in the frontend with `frontend.add_extra_js_url`, so no dashboard resource is needed and the version in the file name busts caches.
- Icons are `ha-icon` with MDI names. Only `ha-card`, `ha-icon` and `ha-form` (in the editor) are HA elements the card depends on; 2026.12 removed the `mwc-*` and `ha-list*` elements, so the card avoids them.
- **Virtualization: exact custom windowing** (`card/src/window.ts`):
  - Collapsed rows have fixed CSS heights (day header 72 px, event 162 px, or 66 px without thumbnails; 46 px more with a description).
  - Offsets are prefix sums, and the visible range is found by binary search after one `scrollTop` read per animation frame.
  - Only the expanded row is measured.

  `@lit-labs/virtualizer` was tried first and replaced: it lost smoothness as the list grew (P2 log in `docs/perf/PERF.md`).
- Responsive breakpoints are driven by **the card's own width** (ResizeObserver), not the viewport: under 720 px is phone layout, 720 px and up is two panes.

### 6.2 Visual spec, phone (from the references, 1080 px screenshots ÷ 2.75 dpr)

| Element | Spec |
|---|---|
| Background | `#0B0D12` (Netatmo theme), or `var(--primary-background-color)` (HA theme). |
| Large title | 32 px, weight 700, white, 16 px left padding. It reads "Fil d'actualité" at the top; while scrolling, it becomes the day of the topmost visible section ("Aujourd'hui", "Hier", "Mercredi 10 décembre"), with a 1 px divider `#20242C` under the title bar, like references 02–05. |
| Day section header | 22 px, weight 600, 24 px above and 16 px below. |
| Timeline line | 2 px wide, `#2E3440`, x = centre of the badges. It runs from badge to badge and is interrupted behind badges. |
| Badges | 33 px circles, icon 19 px. When an event has several, they stack vertically with −12 px overlap and a 2 px ring in the background color. The first type is on top. |
| Header row | Title 17 px weight 600 `#F2F4F8`. Subtitle 15 px `#8F9BB3`: `HH:MM • <Location>`. The text starts at x = 74 px. Chevron (`mdi:chevron-down`/`up`) and ⋮ (`mdi:dots-vertical`) on the right, each a 44×44 px hit area. |
| Thumbnails | 82×82 px, radius 18 px, 8 px gap, `object-fit: cover`. The row starts at the text column; it scrolls horizontally with snap when it overflows, with no visible scrollbar. Placeholder: `#1C212B` with a subtle shimmer. `loading=lazy`, `decoding=async`, and a `width=320` source for 2× screens. |
| Event spacing | 16 px between events. |
| Expanded event | Row background `#161A22`, full bleed; Netatmo's lighter `#2A2F3A` is used only while the ⋮ menu is open (ref. 05). The player is full width minus 16 px on each side, radius 20 px. The stills row below starts at the left edge (x = 16 px), as in refs 03–04. |
| Player | Aspect ratio from the clip (16:9, or 1:1 for the doorbell), max height 60 vh. Centred play button: 64 px circle `rgba(255,255,255,.18)` with a white `mdi:play`. Mute toggle top-right: 40 px rounded square `rgba(255,255,255,.22)` with `mdi:volume-off`/`volume-high`. Fullscreen bottom-right, same style, `mdi:fullscreen`. While playing, a thin progress bar sits at the bottom; tap the video to show the native controls. |
| ⋮ menu | Popover `#2A2F3A`, radius 12 px, items 56 px high, icon 22 px plus 17 px label: "Télécharger la vidéo" (`mdi:download`) and "Supprimer l'événement" (`mdi:delete-outline`, `#FF5A4F`, admin only). It is anchored under the ⋮ button and right-aligned, and closes on outside tap or Esc. |
| Filter bar | Under the large title, horizontally scrollable chips: location chips (icon + name) and type chips (badge icon + label), toggled on/off. Active chip: the type's badge colors; inactive: `#1C212B`. The Calendrier button (`mdi:calendar-month-outline`) and the Corbeille button (admins) sit in the title bar, so they are reachable even when the chips scroll. After a calendar jump, a day bar under the chips shows the day and "Revenir aux plus récents". |
| Font | The HA font (`var(--ha-font-family-body, Roboto)`); Netatmo uses an Inter-like sans. |

In the HA theme, every color maps to a CSS variable (`--vigie-bg`, `--vigie-text`, …) that defaults to HA theme variables, so light themes work.

### 6.3 Two-pane layout (≥ 720 px card width)
- **Left:** the timeline, 380–440 px wide, in the same compact rows as the phone (no inline expansion).
- **Right:** a sticky detail pane:
  - a large player (aspect ratio from the clip)
  - title, time, location and type chips
  - all stills at 120 px (click → plays its video, like in the feed)
  - Download and Delete buttons
- **Selection:** the selected row is highlighted with `#161A22` and a 3 px accent bar. Selecting an event loads it in the right pane; autoplay is muted.

### 6.4 Behaviour
- **One video at a time.**
  - Opening an event pauses and unloads any other player: `removeAttribute('src')` + `load()`.
  - Each player uses `preload="none"` until the user presses play, then `muted`, `playsinline`.
- **Picture tap** (user, 2026-12-22: play the video, never the picture full size): opens the row (or selects it, on two panes) and plays the picture's clip from the start. Same in the detail pane.
  - In a moment, that's the picture's own event. A still-only event uses its camera's clip in the same moment, else the moment's first clip. Only a row with no clip at all opens the picture in the lightbox.
  - The feed scrolls just enough to show the whole open row.
  - Thumbnails aren't Tab stops: the chevron and the camera buttons reach the same videos.
- **Link to one event** (user, 2026-12-22): `#vigie=e:<key>` on the dashboard's address opens and plays that event.
  - It's handled when the card starts, and on `location-changed`, `popstate` and `hashchange` while it's on screen.
  - The link is removed from the address at once, so a reload doesn't open it again.
  - If the event isn't in the loaded rows, the filters are cleared for this visit (the saved ones stay), and the feed loads from the event's day until it's found.
  - Unknown or deleted event: the toast "Cet enregistrement n'est plus disponible", and the normal feed.
- **`vigie_new_clip`** is the HA event behind those links, fired once per clip that arrives live.
  - Data: `key`, `link`, `timestamp`, `time`, `camera`, `location`, `location_name`, `types`.
  - Not fired for stills, names already indexed, clips older than 1 h, or files found by a scan.
- **HEVC check.** Before attaching an HEVC clip, the card probes:
  - `canPlayType` for both `hvc1.1.6.L150.90` and `hev1.1.6.L150.90`
  - then `mediaCapabilities.decodingInfo` at the clip's size.

  If unsupported, the player shows "Format non pris en charge sur cet appareil" with a "Télécharger" button.
- **Load timeout.** Spike 1 showed that Chrome without an HEVC decoder never fires `error`: the video just never reaches `loadedmetadata`. So any clip that hasn't reached `loadedmetadata` 8 s after play shows the media error state ("Impossible de lire la vidéo…" + Réessayer / Télécharger), whatever the codec.
- **Fullscreen:** `requestFullscreen()` on the player box, then `video.webkitEnterFullscreen()` (iPhone), then a CSS pseudo-fullscreen overlay.
- **Feed loading:**
  - Pages of 40 events.
  - Older pages load when the virtualized list comes within 1.5 screens of the end.
  - The calendar jumps to a day: the feed reloads from that day (`day_to`) and "Plus récents" appears at the top.
- **Live updates:**
  - `vigie/subscribe` inserts new events at the top with a short highlight.
  - If the user has scrolled down, a pill reads "3 nouveaux événements ↑" instead of shifting the list.
- **Filters:**
  - Location, type and camera filters, plus "only events with X" (same as a type chip with "only" semantics; long-press or right-click a type chip for "Seulement").
  - **`filter_style`** (user, 2026-12-15: scrolling chips on a phone is impractical): `auto` (default) shows the chips on two panes, where they wrap and all fit, and two dropdowns on one column; `menus` and `chips` force one style.
    - The dropdowns are "Caméras" and "Détections". A button reads the category's name, the one item ticked, or "Garage +1". It turns active colors when anything is ticked.
    - Each opens a list under it: "Toutes les caméras" / "Toutes les détections" (ticked when nothing is), then one row per item, icon, name and a check.
    - Several can be ticked. Each tick applies at once and the list stays open. A tap outside, Esc or Tab closes it, and Esc returns focus to its button. ↑/↓/Home/End move between rows.
  - Kept in `localStorage` (`vigie.filters.<dashboard>.<view>`) and mirrored in the URL hash as `#vigie=l:cour,abri;t:person;d:2026-12-10` when `sync_url: true` (default).
- **Calendar:** a month grid. Each day shows a dot sized by its count, with the count on hover/long-press; days with no events are dimmed. It covers the past 13 months via `vigie/days` and navigates by month.
- **Delete flow** (admin): ⋮ → "Supprimer l'événement" → a confirm dialog: "Déplacer cet événement dans la corbeille ? Il sera supprimé définitivement dans 30 jours." [Annuler] [Supprimer]. The row collapses, then the toast "Événement supprimé · Annuler" stays 8 s.
- **Corbeille:** admins only, from the title bar's ⋮. It is a list of trashed events with the date they will be purged, and the actions "Restaurer", "Supprimer définitivement" (confirm) and "Vider la corbeille" (confirm).
- **Download:** ⋮ → "Télécharger la vidéo" signs a `download` link and clicks a hidden `<a download>`. On iOS before 17, it opens the link in a new tab instead (the external browser).

### 6.5 Keyboard (desktop)
- ↑/↓ or j/k: previous/next event; the timeline scrolls to keep the selection visible.
- Enter: expand/collapse (phone layout) or focus the player (two panes).
- Space: play/pause. m: mute. f: fullscreen. ←/→: seek ±5 s while the player is focused.
- Home/End: newest/oldest loaded. t: today. c: calendar.
- Delete: delete dialog (admin). d: download. Esc: close the menu or dialog, or collapse.
- Roving `tabindex` on rows, visible focus rings, and Tab order: filters → list → detail pane.
- Rows are `role="article"` inside a `role="feed"` with `aria-setsize`/`aria-posinset`. Buttons have French/English `aria-label`s.
- Shortcuts are active only while the card has focus, so they never steal keys from HA.

### 6.6 Signed links on the client
- The card keeps `expires_at` for each URL.
- Before playing or seeking with a clip URL that expires in under 2 min, it re-signs first.
- On a `<video>` `error` with network code, or an `<img>` error, it re-signs **once** and restores `currentTime`. A second failure shows the error state; it never loops, because failed signatures count as failed logins (§4.5).

### 6.7 States
| State | Shown |
|---|---|
| Loading (first page) | 4 skeleton rows: badge circle + two text bars + thumbnail squares, with a shimmer. It appears only after 150 ms, to avoid a flash. |
| Indexing (first install) | A banner over the feed: "Indexation en cours… 42 %", with a progress bar. Events already indexed show below. |
| Empty (no events at all) | `mdi:cctv` icon, "Aucun enregistrement pour l'instant", and the configured folder name for admins. |
| Empty (filters) | "Aucun événement ne correspond aux filtres" + "Réinitialiser les filtres". |
| Empty (day) | "Aucun événement ce jour-là" + "Jour précédent avec des événements". |
| Connection lost | A top banner, "Connexion perdue. Nouvelle tentative…", which auto-resumes on reconnect. |
| Integration missing | Card error: "L'intégration Vigie n'est pas installée ou pas configurée." + link to the install docs. |
| Error loading | An inline message with the reason (§5.2) + "Réessayer". |
| Media error | In the player: "Impossible de lire la vidéo (lien expiré / format / réseau)" + "Réessayer" / "Télécharger". |

### 6.8 Configuration (YAML; the visual editor covers every field)
```yaml
type: custom:vigie-card
title: Fil d'actualité          # default per language
locations: [cour, abri, terrasse, sonnette]   # which locations exist in chips (default: all)
types: [person, car, cat, package, visitor, motion]
default_filters: { locations: [], types: [] } # empty = all
theme: netatmo                  # netatmo (dark, default) | ha (follows HA light/dark theme)
height: auto                    # auto (fills panel view) | e.g. 800px in other views
layout: auto                    # auto | phone | split
page_size: 40
sync_url: true
show_motion: true
show_title: false               # user, 2026-12-14: hidden by default (the card has its own page)
filter_style: auto              # auto (chips on two panes, dropdowns on one column) | menus | chips
show_crop_status: true
language: auto                  # auto | fr | en
debug: false
```
- **`show_title`** (default false): with no title, the calendar and Corbeille buttons sit at the right end of the chip bar, and 5 taps on a day heading open the debug overlay. The Corbeille view always shows its back button and title.
- The editor uses `getConfigForm()` with `ha-form` selectors.
- `getStubConfig` returns `{}`. `getCardSize()` returns 12. `getGridOptions()` returns `{columns: "full", rows: "auto", min_rows: 8}`.
- `window.customCards` registers the card with a name, a description and `preview: false`.

### 6.9 Strings
- All UI text lives in `card/src/i18n/{fr,en}.ts`. The keys are shared with the backend error `translation_key`s.
- Dates use `Intl.DateTimeFormat` in the HA user's locale, e.g. "Mercredi 10 décembre" and, for other years, "10 décembre 2020".
- "Aujourd'hui" / "Hier" are computed against HA's time zone. The server sends `day`, and the card compares it with today in `hass.config.time_zone`.

### 6.10 Debug overlay (interview 22)
- **Opened by** `debug: true`, or by tapping the large title 5 times within 3 s.
- **A translucent panel shows:**
  - card and backend versions, layout, and the card's width
  - first-paint timing (card connected → first event row painted), and per-request WebSocket latency
  - the last 30 API calls (type, ms, bytes, ok/error code)
  - the last 20 errors
  - video events for the current player (loadstart, loadedmetadata, canplay, waiting, stalled, error code + message, range/seek counts)
  - HEVC probe results, the link's expiry, and index status
- **"Copier le rapport"** copies a plain-text report with event keys only: no file names, no URLs, no tokens.

## 7. Definition of polished (measurable)
Each line is checked by an automated test or script whose results are logged in `docs/perf/PERF.md`, with the date, commit and environment.

| # | Criterion | Target | How it's measured |
|---|---|---|---|
| P1 | First events visible on phone over LAN | **< 500 ms** p75 over 10 runs, from card `connectedCallback` to first event row painted (thumbnails excluded) | Playwright, 390×844, Chromium with 4× CPU throttle, local HA with 50,000 files; `performance.mark` read from the debug API |
| P2 | Smooth scroll through months | ≥ 55 fps average, < 5% frames over 33 ms, over 3 months of events (about 9,000) | Playwright trace (4× CPU throttle) with scripted fling-scroll; frame stats from the trace |
| P3 | Card bundle | **< 100 KB gzipped** (target 45 KB) | Build step fails over budget; size logged |
| P4 | Background index of 50,000 files | Doesn't block HA: max loop stall < 50 ms and p99 stall within 10 ms of idle during the build; the name pass completes in < 60 s and the probe pass in < 5 min on the dev box | pytest benchmark (`tests/bench`) with a loop-lag monitor, asyncio debug mode off |
| P5 | Incremental update | **< 1 s** p95 from the file's close-write to the `added` push on the websocket, over 100 files | pytest + an e2e script in the dev HA |
| P6 | Query speed | `vigie/events` p95 < 30 ms and `vigie/days` for 13 months < 50 ms, at 50,000 files | pytest benchmark |
| P7 | Thumbnail weight | ≤ 25 KB each at 320 px. Before the first scroll, only the thumbnails of rows on screen load (none beyond, none twice). This was "at most 12 requests" until 2026-12-14; that count depended on how many stills the top events have, not on the card. | e2e network log |
| P8 | One video | At most 1 `<video>` with a `src` attached at any time | e2e assertion while opening 5 events in a row |
| P9 | States | Loading, indexing, every empty state, connection lost, integration missing, error, media error each rendered and screenshotted at both sizes | e2e with fault injection |
| P10 | Error messages | Every backend error key has a French and an English message; there are no raw exception strings in the UI | Unit test over the key list + e2e |
| P11 | Keyboard | Every action in §6.5 works without a mouse; visible focus everywhere | Playwright keyboard-only script at 1440×900 |
| P12 | Themes | The Netatmo dark theme matches the references (side-by-side review, recorded in `docs/screens/`). The HA default light and dark themes are legible, with contrast ≥ 4.5:1 for text and 3:1 for badges | Screenshots + axe-core contrast check |
| P13 | Accessibility | axe-core: 0 serious or critical violations | Playwright + axe |
| P14 | Install docs | INSTALL.md is followed literally on a fresh dev HA by the e2e setup script (same steps, automated), and ends with a working card | Scripted |
| P15 | Brand | `brand/icon.png` 256², `icon@2x.png` 512², `logo.png`, and dark variants exist; hassfest and HACS validation pass | CI-style local run |
| P16 | Safety | Tests prove that no code path writes to `sorted/` except trash/restore moves; purge never touches unknown files; failed copies never delete the source | pytest (file system spy + fault injection) |

## 8. Testing
- **Environment:** Docker Desktop.
  - `dev/compose.yaml` runs `ha` (`lscr.io/linuxserver/homeassistant:2026.12.x`, the same image as the server) and `devbox` (Ubuntu with Python via uv, Node 22, ffmpeg, git, and Playwright with Chromium and WebKit).
  - The test media lives in the Docker volume `vigie-media`, mounted at `/media` in both containers, so inotify works like on the server.
  - The integration is bind-mounted into `/config/custom_components/vigie`.
  - HA is published on `http://localhost:8124` only.
- **Test data:** `tools/gen_testdata.py` is deterministic (seeded).
  - **Scene pool:** about 400 distinct short clips (2–6 s, 320×180, plus HEVC 512×512 for the doorbell; H.264 `avc1` and HEVC `hev1`, some with faststart) and about 600 stills, rendered by ffmpeg with the location, time and scene colors drawn in, so screenshots are readable.
  - **Copies:** pool files are copied under realistic names across 18 months and all cameras, locations and type combinations, at about 100–150 events/day, to 50,000 clips and about 20,000 stills.
  - **Odd cases:**
    - no tags
    - a location but no types
    - the 2020 file
    - a far-future date
    - a bad timestamp
    - an unknown camera
    - an unknown tag
    - a clip without stills
    - a still without a clip
    - stills that arrive before their clip
    - duplicate timestamps
    - a zero-byte file
    - a `.part` file
    - a DST-change night
    - a name with spaces
    - an uppercase extension
  - A manifest records the expected parse results for the tests.
- **Backend:** pytest with `pytest-homeassistant==2026.12.*`. It covers:
  - the parser (table-driven, every odd case) and the MP4 reader
  - the index build and its incremental updates
  - still matching in both arrival orders
  - pagination, filters and days
  - WebSocket permissions (admin vs non-admin vs unauthenticated)
  - signed URLs: valid, expired, wrong path, token revoked
  - Range: 0-1, open-ended, suffix, invalid → 416, If-Range
  - path traversal
  - delete, restore and purge, plus the safety spies (P16)
  - config/options flows, diagnostics redaction, and P4–P6 benchmarks
- **Card:** Vitest unit tests (formatting, filters/URL hash, link expiry logic, HEVC probe, virtualizer math), plus Playwright against the dev HA at 390×844 and 1440×900 in Chromium and WebKit. They cover playback with seeking in both engines, delete/undo/restore, filters, the calendar, keyboard use, states and screenshots.
- **Visual review:** after each UI step, screenshots go to `docs/screens/<step>/` and are compared side by side with the references. Differences are fixed before moving on, and the review notes are kept in the step's commit message.
- **The user's checklist:** one short list at the MVP milestone for what can't be tested here: the real phone apps (Android/iOS), external access through NPM, the real server's permissions and inotify, and real HEVC clips. Each item says exactly what to try and what to send back, which is the debug overlay's "Copier le rapport".

## 9. Distribution and install
- **One public GitHub repo, `vigie`,** with `custom_components/vigie/` at the root, `hacs.json` (`name: "Vigie"`, `homeassistant: "2026.12.0"`, `render_readme: true`), README with screenshots, `LICENSE` (MIT), and `card/` sources.
  - The release workflow attaches `vigie.zip`.
  - Nothing personal goes in the repo: no real file names, paths, recordings, host names or tokens. Test data is generated.
- **INSTALL.md** says exactly:
  1. **Server prerequisites:** the commands to paste on the server.
     - Create `trash/` and `.cache/` with the container's PUID/PGID.
     - Check that `/media` is mounted read-write.
     - Optionally, the `ffprobe` check.
  2. **Add the custom repository** in the Marketplace, install, restart.
  3. **Add the integration** in Settings → Devices and services → Vigie, accepting the prefilled defaults.
  4. **Dashboard `dashboard-cameras`, view `fil-actualite`:**
     - Note the current card YAML for rollback.
     - Switch the view to the Panel type.
     - Replace the card with `type: custom:vigie-card`.
  5. **NPM settings** for external access: Websockets on, no caching of `/api/vigie/`, `proxy_buffering off;` in a custom location for `/api/vigie/`.
  6. **Verify:** the sensor reaches `ready`, a clip plays and seeks, and the debug overlay opens.
- **Rollback:**
  1. Put the saved camera-gallery-card YAML back, and set the view type back if it was changed.
  2. Optionally, remove the integration.
  3. Remove the cache folder.

  The original clips are never modified, and the trash is restorable. If anything was deleted while testing, the files are in `/media/reolink/trash/` and can be moved back.

## 10. Later versions (not in the MVP)
**v2**
- Merge clips from the same camera within N s into one event (an ordered playlist in the player).
- Favorites (a star, a filter, and exemption from purge).
- Live view: a button that switches the player to the camera entity's stream (`ha-camera-stream`), mapped to cameras in options.
- Deep links: built in 0.4.0 (§6.4), with the `vigie_new_clip` event instead of a service.
- Multi-select delete.

**Built in M4 (4.6, 0.2.0):** source 3 below, a bundled YOLOX-Tiny run by numpy in a separate low-priority process. It's on by default, since nothing needs installing; details are in CLAUDE.md's decision log.

**Moved into M4 (user, 2026-12-14): smart crops** of stills around the detection (Netatmo-like). The box doesn't come from the file names, so it needs one of these sources:
- **Source, in order of preference:**
  1. Box coordinates in Reolink's JPEG metadata (EXIF/XMP/comment), if any.
  2. An existing detector the user runs (e.g. Frigate).
  3. An optional local detection model, run once per still on arrival (an off-by-default option, because the AI runtime isn't in HA's image).
- **Crop:**
  - The box, plus a margin, is stored per still.
  - Pillow crops the thumbnails (the sizes that already exist) square around it; with no box, center crop as today.
  - The full uncropped still stays one tap away (lightbox).
- **Safety:** the originals are never modified; crops live only in the cache.

**v3**
- Search: natural-language queries like "personne à la sonnette la semaine dernière", parsed client-side into filters plus a date range.
- Statistics per day and type (a small chart view).
- Retention and archive rules (keep favorites forever, archive months older than N to another folder, per-location retention).

## 11. Risks and how the spikes address them

| Risk | Mitigation | Proven in |
|---|---|---|
| Signed-URL playback with seeking fails in WebKit/companion apps | `FileResponse` 206, `playsinline`, re-sign logic, `hvc1` remux | Spike 1 (Chromium + WebKit Playwright) |
| Indexing 50,000 files blocks HA, or is slow | Dedicated DB thread, batched scandir, name pass before probe pass, loop-lag guard | Spike 2 |
| inotify missing on the real server's mount type | Periodic reconcile + polling option | Spike 2 + user checklist |
| HA restart invalidates every signed URL | Card re-signs once on error | Spike 1 |
| Write permissions for trash/cache in the container | Startup check + repair issue + INSTALL step | Backend step + user checklist |
| HEVC unsupported on a device | Capability probe + clear message + download | Card player step + user checklist |
| Netatmo look drifts | Screenshot comparison after each UI step | Every card step |

## 12. Decisions (interview, all defaults)
1. Marketplace/HACS custom repo. 2. One repo; the integration ships the card. 3. Prepared locally; the user creates the public repo and pushes. 4. MIT. 5. Delete = move to trash, with restore and auto-purge. 6. 30 days. 7. Admins only. 8. Signed links valid 1 h and renewed automatically. 9. Lossless remux into the cache when needed, capped at 20 GB. 10. Badge set as in §3.4. 11. Cour / Abri de jardin / Terrasse / Sonnette. 12. Personne, Véhicule, Animal, Colis, Visiteur, Mouvement. 13. Motion shown with a gray badge. 14. Continuous feed + calendar. 15. Panel view. 16. Live updates. 17. One clip = one event. 18. Docker Desktop, nothing installed on Windows. 19. git in the dev container. 20. Real recordings never used. 21. ffprobe check deferred to the user checklist. 22. Debug overlay via YAML or 5 taps. 23. Muted by default.
