# Vigie

A fast, Netatmo-style timeline for camera clips in Home Assistant: one custom integration and its Lovelace card, installed together.

- **A timeline.** Events are grouped by day. Each has a badge per detection (person, vehicle, animal, package, visitor, motion), its still images, and a player that opens in place.
- **Fast.** The integration indexes your recordings folder in the background, then serves small pages of events. Your browser never lists the folder and never decodes video for thumbnails.
- **Private.** Every image and video goes through Home Assistant's login, with short-lived signed links. Nothing is published under `/local`.
- **Safe.** Deleting moves an event to a trash folder you can restore from. Vigie never writes into your recordings folder otherwise.

Built for clips named like `Garage_00_20261213230410_cour_person_car.mp4` (camera, channel, start time, location, detections), such as Reolink cameras uploading over FTP, then sorted by a script.

## Requirements
- Home Assistant 2026.12 or later, any install type (Docker without Supervisor works).
- The recordings in one flat folder that Home Assistant can read, e.g. `/media/reolink/sorted`.
- Write access, for Home Assistant's user, to a trash folder and a cache folder outside the recordings folder.

## Install
See [INSTALL.md](INSTALL.md) for the exact steps. In short:
1. Add this repository as a custom repository in HACS / the Marketplace (type *Integration*), install **Vigie**, and restart.
2. Go to **Settings → Devices & services → Add integration → Vigie**. Check the folders, cameras and location names.
3. Add the card to a dashboard: `type: custom:vigie-card`. A **Panel** view gives it the whole screen.

The card ships with the integration: there's no separate dashboard resource to add.

## Card configuration
Everything is available in the visual editor. In YAML:

```yaml
type: custom:vigie-card
show_title: false               # default false: no title, calendar and trash sit in the filter bar
title: Fil d'actualité          # shown when show_title is true; default "Fil d'actualité" / "Activity"
theme: netatmo                  # netatmo (dark, default) | ha (follows your Home Assistant theme)
layout: auto                    # auto (two panes from 720 px wide) | phone | split
filter_style: auto              # auto (chips on two panes, two dropdowns on one column) | menus | chips
locations: [cour, sonnette]     # location chips offered; empty = all
types: [person, car, cat, package, visitor, motion]   # type chips offered; empty = all
default_filters:                # filters on first display (before you change them)
  locations: []
  types: [person]
show_motion: true               # offer the "Motion" chip
height: 800px                   # default: full height in a Panel view, else 80vh
page_size: 40                   # events per page, 10-200
sync_url: true                  # keep filters in the address (#vigie=…), shareable and bookmarkable
language: auto                  # auto | fr | en
show_crop_status: true          # badge per thumbnail: waiting / cropped / nothing found (smart crops)
debug: false                    # debug overlay (also: tap a day heading 5 times, or the title if shown)
```

## Using it
- **Tap an event** (phone) to play its clip. On a wide screen it opens in the right-hand pane.
- **⋮ menu:** *Download video*, *Delete event*. Deleting moves the files to the trash and offers an Undo. Admins only.
- **Tap a picture** to play its video. A picture opens full size only when the event has no video.
- **One row per moment:** when several cameras record at the same moment, they share one row ("Garage, Entrée"), with buttons to switch between their clips.
- **Filters:** on a phone, "Caméras" and "Détections" each open a list where you tick as many as you like. With two panes, chips filter by location and detection; right-click or long-press a chip to keep only that one.
- **Calendar** (title bar): days show a dot sized by their number of events. Pick a day to start the feed there.
- **Trash** (title bar, admins): restore or delete for good. It's emptied automatically after 30 days (configurable).
- **Keyboard:** ↑/↓ or j/k move, Enter opens, Space plays/pauses, m mutes, f goes fullscreen, ←/→ seek 5 s, Home/End, t today, c calendar, Delete, d download, Esc closes.

## Notifications that open the clip
When a clip arrives, Vigie fires the Home Assistant event `vigie_new_clip`. Its `link` opens and plays that clip when added to your dashboard's address. For example, a phone notification when a person is seen:

```yaml
alias: Camera notification
mode: queued
triggers:
  - trigger: event
    event_type: vigie_new_clip
conditions:
  - condition: template
    value_template: "{{ 'person' in trigger.event.data.types }}"
actions:
  - action: notify.mobile_app_your_phone            # your phone
    data:
      title: "{{ trigger.event.data.location_name }}"
      message: "Person at {{ trigger.event.data.time }}"
      data:
        url: "/your-dashboard/your-view{{ trigger.event.data.link }}"          # iPhone
        clickAction: "/your-dashboard/your-view{{ trigger.event.data.link }}"  # Android
```

The event carries `key`, `link`, `timestamp`, `time`, `camera`, `location`, `location_name` and `types` (`person`, `car`, `cat`, `package`, `visitor`, `motion`). It fires once per clip, so two cameras seeing the same person give two events. Clips more than an hour old, and those that arrived while Home Assistant was off, aren't announced. With *New-file detection* unavailable, new clips are found by the periodic check and aren't announced either.

## Alarm in the timeline
Under **Settings → Devices & services → Vigie → Configure**, pick one or more alarm panels in *Alarms to show in the timeline*. Each change to armed, disarmed or triggered gets its own row, with who did it when Home Assistant knows. Entries start from then on. Vigie only listens: it never arms or disarms anything.

## AI descriptions
Vigie can add one sentence to each new event, such as "A person in a red coat walks to the door". It uses Home Assistant's **AI Task** feature, so set up an AI integration that offers it and accepts pictures first (for example Google Gemini, OpenAI, or Ollama on your own machine). Then pick it in Vigie's options.

- **Privacy:** up to 3 pictures of each new event are sent to the service you pick. With a cloud service, pictures of your home leave it. With a local one, they don't.
- **Cost:** your service may charge per request. *Descriptions per day, at most* caps it (150 by default).
- Only events recorded after you turn it on are described, about 20 seconds after they arrive.
- A description can be wrong. Don't rely on it for safety.
- If nothing appears, check the attributes `ai_described_today` and `ai_last_error` of `sensor.vigie_index`.

## Integration options
**Settings → Devices & services → Vigie → Configure**:

| Option | Default |
|---|---|
| Folders | Recordings, trash, cache |
| Camera → location map | |
| Location names | |
| Trash retention (0 = never) | 30 days |
| Media link validity | 60 min |
| Cache size limit | 20 GB |
| Background thumbnails and streamable copies | On |
| Crop thumbnails around the detected person, vehicle or animal | On |
| Alarms to show in the timeline | None |
| AI service that describes new events | None |
| Descriptions per day, at most | 150 |
| Full folder check interval | 10 min |
| Assumed clip length when unknown | 60 s |
| New-file detection | File events, or polling for network shares |

Entities:
- **`sensor.vigie_index`** shows the number of indexed files. Its attributes give the progress, the last scan, and the trash and cache figures.
- **`button.vigie_rescan`** starts a full check.

## How it works
- **Index.** An SQLite index in `/config/vigie/` holds one row per file and groups each clip with its stills (same camera, within the clip's time window).
- **Updates.** New files are picked up from file-system events within about a second. A periodic check catches anything missed.
- **Media.** Videos are served with HTTP range requests, so seeking works. Clips iPhones can't play directly (HEVC tagged `hev1`, or with the index at the end) get a lossless, streamable copy in the cache. Originals are never modified.
- **Thumbnails** are small JPEGs made from the stills, or a frame of the clip. They live in the cache folder.
- **Smart crops.** Like Netatmo, the feed's thumbnails zoom in on the person, vehicle or animal the event is about. A small detection model (YOLOX-Tiny, Apache-2.0, bundled: nothing is downloaded) looks at each new still, or at the clip's frame when there's no still.
  - It runs in a separate, low-priority process on one CPU core: about 0.2 s per image on a desktop CPU, a few times more on a mini PC.
  - Existing recordings are processed in the background, newest first.
  - If nothing relevant is found, the full frame is shown. The video poster and the full-size view are never cropped.
  - Home Assistant's container has no installable AI runtime, so the model runs on numpy, which Home Assistant already includes. `sensor.vigie_index` shows the progress (`crops_pending`, `crops_done`, `detect_ms_avg`).

## Privacy and safety
- No cloud, no external requests. Media is only reachable through Home Assistant's authentication.
- Signed links are tied to your session and expire, by default after an hour.
- Recordings are only ever moved by an explicit, confirmed delete (to the trash) or restore. The trash purge only deletes files Vigie itself put there.
- Diagnostics redact camera names and never include links or tokens.

## Development
Everything runs in Docker (see `dev/compose.yaml`): a test Home Assistant and a toolbox container with Python, Node, ffmpeg and Playwright. Test media is generated by `tools/gen_testdata.py`; no real recordings are needed. See `CLAUDE.md` for the commands, `SPEC.md` for the design, and `docs/perf/PERF.md` for the measurements.

## License
MIT. The bundled detection model, YOLOX-Tiny by Megvii, is under the Apache License 2.0: see `custom_components/vigie/detect/model/`.
