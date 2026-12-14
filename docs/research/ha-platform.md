# Research: Home Assistant platform facts for 2026.12

Checked 2026-12-13 against contributors.home-assistant.io (the old developers.home-assistant.io redirects there) and home-assistant/core `dev`. Core `dev` is already 2027.1.0.dev0 (Python 3.14.2), so small differences from 2026.12 are possible. Items marked *(unverified)* were inferred, not read in docs.

## Big changes to know
- **HACS is built in** since 2026.11 as the "Marketplace" (same catalog, same `hacs.json`).
- **Probatio** replaced voluptuous (2026.9); `import voluptuous as vol` still works (aliased); error texts changed.
- **Test package:** `pytest-homeassistant==2026.12.x` (published by core; replaces pytest-homeassistant-custom-component, which lags at 2026.10 and is marked broken). Do not install both.
- **Brands:** no PR to home-assistant/brands needed since 2026.3: ship `custom_components/<domain>/brand/` with `icon.png`, `logo.png`, `dark_*` and `@2x` variants.
- New integrations now go to the Marketplace, not Core (2026-12-01 blog).

## Integration
- manifest: `domain, name, version, documentation, issue_tracker, codeowners, iot_class, integration_type, config_flow`; optional `requirements, dependencies, after_dependencies, single_config_entry, loggers`. Use `dependencies: ["http", "websocket_api", "media_source", "ffmpeg", "frontend"]` as needed.
- Options flow: `async_get_options_flow(config_entry) -> OptionsFlow()` (no entry passed); subclass `OptionsFlowWithReload`; `self.add_suggested_values_to_schema(...)`.
- `type VigieConfigEntry = ConfigEntry[VigieData]`; `entry.runtime_data`.
- 2026.11: setup/unload may return `None` and raise `ConfigEntry*` exceptions; `async_unload_platforms_or_raise`. Flow results must carry `step_id`.
- Translations: custom integrations ship `translations/en.json` (+ `fr.json`), no `strings.json` needed.
- Diagnostics: `async_get_config_entry_diagnostics(hass, entry)`, `async_redact_data`.

## WebSocket API
- `websocket_api.async_register_command(hass, handler)`; `@websocket_api.websocket_command({...})`, `@websocket_api.async_response`, `@websocket_api.require_admin`.
- `connection.user` (`.is_admin`), `send_result`, `send_error(msg_id, code, message, translation_key=…)`, `send_message(event_message(id, data))`, `connection.subscriptions[msg_id] = unsub`.

## Signed paths
- `async_sign_path(hass, path, expiration: timedelta, *, refresh_token_id=None, use_content_user=False)`. Query params inside `path` are signed (only `width`/`height` may change).
- Signs with the calling websocket connection's refresh token → the URL works only while that token exists, and verification sets `request["hass_user"]` to that user.
- **Secret is in memory only → all signed URLs die on HA restart** *(inferred from code)*. No max expiry enforced.
- Expired/invalid → 401 and a failed-login count (ban middleware), see video-playback.md.

## HTTP views
- `HomeAssistantView` (`url`, `name`, `requires_auth=True`); a view with `requires_auth` accepts bearer token **or** `authSig` with no extra code; user in `request["hass_user"]`.
- `web.FileResponse` (aiohttp 3.14.5): single Range → 206/416, If-Range, ETag, 304/412, sendfile. Add `Content-Disposition` header ourselves for downloads.
- `hass.http.async_register_static_paths([StaticPathConfig(url, path, cache_headers)])` → **served without auth** *(inferred from server.py)*: fine for card JS, never for media.

## media_source
- Local source resolves to unsigned `/media/<dir>/<path>`; `media_source/resolve_media` signs it for 24 h via `async_process_play_media_url`. `LocalMediaView` uses FileResponse (Range OK), `requires_auth=True`.
- Simplest for us: our own authenticated views + `async_sign_path` on our own paths.

## Executor and tasks
- `hass.async_add_executor_job(fn, *args)` for all disk/SQLite/stat work.
- `entry.async_create_background_task(hass, coro, name)` (cancelled on unload).
- Blocking detection warns on `open`, `os.listdir/scandir/walk`, `glob`, Path I/O; raises on `time.sleep`. `os.stat` and `sqlite3` aren't detected but must still go to the executor.
- `asyncio.create_subprocess_exec` is fine in the loop. ffmpeg binary: `get_ffmpeg_manager(hass).binary` (needs `ffmpeg` dependency).

## Folder watching
- `folder_watcher` is config-entry based, uses `watchdog==7.1.1` native inotify Observer; requires path in `allowlist_external_dirs`.
- watchdog is preinstalled in the official core image (requirements_all); declare `"requirements": ["watchdog==7.1.1"]` with the same pin *(linuxserver image: verify it ships it; pip installs it if not)*.
- **inotify doesn't fire on NFS/SMB mounts or Docker Desktop (Windows/macOS) bind mounts** → always pair the watcher with a cheap periodic reconciliation scan; option to switch to polling.

## Lovelace cards
- `customElements.define`, `setConfig` (throw on invalid), `set hass`, `getCardSize()` (50 px units), `getGridOptions()` (`columns` 12-grid or `"full"`, `rows` 56 px or `"auto"`, min/max).
- `window.customCards.push({type, name, description, preview, documentationURL})`.
- Editor: `static getConfigForm()` with `ha-form` selectors schema (simplest), or `getConfigElement()` firing `config-changed`. `static getStubConfig()`.
- Icons: `<ha-icon icon="mdi:…">`, `<ha-svg-icon .path=…>`. 2026.12 removed all `mwc-*` and `ha-list*` elements → bundle our own Lit; depend only on `ha-card`, `ha-icon`, `ha-svg-icon`, `ha-form`.
- Resources: type "JavaScript module"; cache-bust `?v=`.

## Distribution
- **One item of one type per repository.** Ship the card inside the integration: `async_register_static_paths` + `frontend.add_extra_js_url(hass, url)` (browser_mod pattern). No Lovelace resource needed; avoid the private `lovelace.resources` API.
- `hacs.json`: `name`, `homeassistant` (min version), `render_readme`, etc. hassfest + HACS action must pass.
