# Research: video playback in browsers, companion apps and behind Nginx Proxy Manager

Checked 2026-12-13. Sources are linked inline; items marked *(unverified)* could not be confirmed from primary sources.

## Range requests (HTTP 206)
- Safari / iOS WKWebView probes with `Range: bytes=0-1` and **requires a 206**; a 200 with the full body makes playback spin silently. ([Discourse, 2025](https://meta.discourse.org/t/issue-playing-videos-on-ios-and-macos-safari/387497), [WebKit 277621](https://bugs.webkit.org/show_bug.cgi?id=277621))
- aiohttp `web.FileResponse` handles single ranges (206 + Content-Range), 416 on bad ranges, `If-Range`, ETag/Last-Modified, `Accept-Ranges: bytes`. No multipart ranges (not needed). ([source](https://docs.aiohttp.org/en/stable/_modules/aiohttp/web_fileresponse.html))
- HA's own `LocalMediaView` returns `web.FileResponse`. ([local_source.py](https://raw.githubusercontent.com/home-assistant/core/dev/homeassistant/components/media_source/local_source.py))
- **Rule:** always serve media with `web.FileResponse(path)`, never by reading bytes into a response.

## Signed URLs (`authSig`)
- `async_sign_path` → HS256 JWT with `path`, query `params`, `exp`, `iss` = refresh-token id. **Host is not signed**, so a relative signed path works on internal and external origins. Only GET/HEAD. Re-validated on **every request** (each Range request): signature, expiry, path/params, refresh token + user still exist. ([http/auth.py](https://raw.githubusercontent.com/home-assistant/core/dev/homeassistant/components/http/auth.py))
- HA defaults: websocket `auth/sign_path` 30 s; media players 24 h (`CONTENT_AUTH_EXPIRY_TIME`). Camera proxy uses rotating `token=` every 5 min instead.
- After expiry, buffered data plays but **any new Range request (seek) gets 401**.
- **An expired/invalid signature is a failed login**: `ban_middleware` → `process_wrong_login`. With `ip_ban_enabled`, retry loops can ban the client (or the proxy's IP if `trusted_proxies` isn't set). ([ban.py](https://raw.githubusercontent.com/home-assistant/core/dev/homeassistant/components/http/ban.py))
- **Design rules:** sign on open (not for the whole list); track issue time and re-sign *before* expiry; on media error re-sign once and restore `currentTime`; never retry in a loop.
- Companion app switches internal/external URL by SSID; a switch reloads the page *(mid-playback behaviour unverified)*.

## HEVC / H.265
- Chrome 107+ (hardware-dependent, no software fallback), Edge partial, Firefox 137+ partial (hardware), Safari macOS 13+/iOS 11+ yes. Android WebView follows device decoders *(inferred)*. ([caniuse](https://caniuse.com/hevc), [chromium HEVC notes](https://github.com/StaZhu/enable-chromium-hevc-hardware-decoding))
- **Safari needs `hvc1`**, ffmpeg/cameras often write `hev1` → lossless fix `ffmpeg -i in -c copy -tag:v hvc1 out`. ([Apple forum](https://developer.apple.com/forums/thread/79048))
- Detection: probe both `video/mp4; codecs="hvc1.1.6.L150.90"` and `"hev1.1.6.L150.90"` with `canPlayType`, confirm with `navigator.mediaCapabilities.decodingInfo` at 2048×2048, and still handle the `error` event. 2048×2048 ≈ HEVC Level 5.0.

## MP4 faststart
- moov at the end costs an extra tail Range round trip (and Safari stalls more). Lossless remux `-c copy -movflags +faststart` fixes it.

## Nginx Proxy Manager
- Defaults: `proxy_http_version 1.1`, `proxy_read_timeout 90s` (between reads, fine for long clips), buffering **on** (nginx default), no caching for mp4 by default → Range/206 pass through. ([nginx.conf](https://raw.githubusercontent.com/NginxProxyManager/nginx-proxy-manager/develop/docker/rootfs/etc/nginx/nginx.conf))
- `proxy_cache` would stop forwarding Range → never cache video. Recommend `proxy_buffering off;` for streaming (Advanced tab; effect to be tested). Websockets toggle must be on.

## Large files
- No HA limit on GET response size/duration. aiohttp uses `sendfile` *(on NFS/CIFS mounts sendfile can misbehave; unverified for this setup)*.

## Downloads in companion apps
- Android: http(s) downloads OK; blob downloads since 2025 (PR #5515). iOS: `WKDownload` handled on iOS 17+ (DownloadManager sheet); whether `Content-Disposition: attachment` alone triggers it is *unverified* → user test item. `target=_blank` on iOS opens the external browser (signed URL still works).

## Fullscreen
- iPhone: no element Fullscreen API; use `video.webkitEnterFullscreen()`. iPad: partial element fullscreen. Android WebView: `requestFullscreen` works in the HA app (fixed 2020), some device-specific issues.
- Card: `requestFullscreen()` on the player container → fall back to `video.webkitEnterFullscreen()` → CSS pseudo-fullscreen.
