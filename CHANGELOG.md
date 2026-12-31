# Changelog

## 0.5.1
- Fixed: changing Vigie's options while it was still scanning the folder could log a database error. Background work now stops before the index closes.

## 0.5.0
- **New: your alarm in the timeline.** Pick your alarm panel in Vigie's options. Each time it's armed, disarmed or triggered, a row shows it with the time and, when Home Assistant knows it, who did it.
  - "Alarme" joins the detection filters. Alarm rows are hidden while you filter by camera or by another detection.
  - Entries start when you turn it on. Vigie never controls the alarm.
- **New: AI descriptions.** Pick an AI Task service in Vigie's options, and each new event gets one sentence about what its pictures show, marked with a sparkle.
  - It's off until you pick a service. The pictures of new events go to that service: with a cloud one, they leave your home.
  - Recordings from before you turned it on are never sent. There's a daily limit (150 by default).

## 0.4.0
- **New: notifications that open the right video.** Vigie announces each new clip in Home Assistant with the event `vigie_new_clip`, which carries a link. Put that link in your notification: tapping it opens the timeline and plays that clip, even if your filters hide it. The README has an automation to copy.
- Changed: tapping a picture always plays its video, in the right-hand pane too. A picture opens full size only when the event has no video at all.
- Fixed: the preview of a clip that had just arrived could fail to load, when the page and the background job prepared it at the same moment.
- Fixed: if a device refuses to start a video by itself, the play button shows instead of an endless spinner.

## 0.3.1
- **New: tap a thumbnail to play its video.** The row opens and the video starts, muted. In a row with several cameras, each picture opens its own camera's video.
  - A picture that has no video opens full size.
  - With two panes, the video plays on the right. There, tapping a picture from the video already on screen still enlarges it.
- Fixed: with two panes, enlarging a picture in a row with several cameras could show a different one.
- Fixed: a recording that arrived in the split second while the timeline was loading only showed up at the next refresh.
- Fixed: switching quickly between two videos could play the first one under the second one's name.

## 0.3.0
- **New: one row per moment, across cameras.** When several cameras record within the same moment (30 s, or the first clip's length if longer), the feed shows one row: "Personne • 15:09 • Garage, Entrée", with every camera's images. When the row is open, buttons switch between the cameras' clips. Deleting the row sends every camera's recording of that moment to the trash; "Annuler" brings them all back.
- **New: two filter lists on a phone.** Instead of a row of chips to scroll, "Caméras" and "Détections" each open a list where you tick as many as you like ("Toutes" clears it). With two panes, where every chip fits, the chips stay. The card editor's "Filtres" option picks either one everywhere.
- **Smart crops fill the square with the subject**, like Netatmo.
  - The square is the subject's own height or width, plus 4%. Rev 1 (0.2.0) added 30%.
  - A small, far subject is zoomed in a lot: the smallest crop is 8% of the image.
  - A person always comes first, then a vehicle, then an animal. Before, a cat next to a person could win when the model was surer of the cat.
  - Clips without a snapshot get their crop cut from the full-resolution video frame, so it stays sharp. It's prepared in the background right after detection.
  - Existing crops are recomputed from the boxes already found, without running detection again, and their cached thumbnails are redone.
- **New: an analysis badge on each thumbnail**, in the bottom right corner:
  - hourglass: not analysed yet;
  - frame: cropped on the detected subject;
  - check: analysed, nothing to crop on, so the full image shows;
  - alert: the image couldn't be analysed.

  The card editor can turn it off ("Indicateur d'analyse sur les miniatures").

## 0.2.0
- **New: smart crops.** Like Netatmo, feed thumbnails zoom in on the person, vehicle or animal the event is about.
  - A bundled detection model (YOLOX-Tiny, Apache-2.0) finds them in each still, or in the clip's frame when there's no still.
  - It runs in a separate low-priority process, on one core, and downloads nothing. Existing recordings are processed in the background, newest first.
  - Nothing relevant found: the full frame stays. The video poster and the full-size view are never cropped.
  - Option: "Crop thumbnails around the detected person, vehicle or animal" (on).
  - New attributes on `sensor.vigie_index`: `smart_crop`, `crops_pending`, `crops_done`, `detect_ms_avg`.
- Changed: the "Mouvement" badge is an abstract motion icon. The old one showed a figure that looked like "Personne".
- Fixed: a new still joining an existing event now wakes the background jobs right away.
- Faster on mobile data: before you first scroll, only the thumbnails on screen load (17 → 10 on the test data).

## 0.1.2
- Fixed: the selected row's highlight now covers the whole ⋮ circle (rows have room at the top).
- Fixed: a camera image without type tags in its name no longer adds "Mouvement" to an event that already has types.
- Fixed: on a computer, every filter chip can be reached. With two panes the chips wrap onto a second line; in a narrow window, the mouse wheel scrolls the row and a thin scrollbar shows.
- Fixed: in a row with 4 or more images, the image strip started 52 px to the left, over the timeline line; it now lines up under the title. The strip can also be reached with the keyboard.
- New: `show_title` (default **off**). Without the title, the calendar and Corbeille buttons sit at the end of the filter bar, and 5 taps on a day heading open the debug overlay. Set `show_title: true` to get the big title back.
- Added: `tools/jpeg_meta.py`, which shows what a camera JPEG carries besides the picture (read-only).

## 0.1.1
- Fixed: in the timeline, the top of the ⋮ button's circle and of the type badges was cut off.

## 0.1.0: first version (MVP)

**Timeline card**
- Netatmo-style "Fil d'actualité": day sections, a timeline with a badge per detection, still thumbnails, an inline player, and the ⋮ menu (download, delete).
- Phone layout with inline expansion. From 720 px wide, two panes: list on the left, player and details on the right.
- Filters by location and detection, "Seulement" (right-click or long-press), and a calendar with daily activity dots. Filters are kept in the address and the browser.
- Live updates: new clips appear within a second, or behind a "N nouveaux événements" pill when you've scrolled down.
- Corbeille (trash): undo after delete, restore, delete for good, empty.
- Full keyboard control, Netatmo dark theme or your Home Assistant theme (light and dark), French and English.
- Debug overlay (tap the title 5 times) with a copyable report that contains no links, tokens or file names.

**Integration**
- UI setup (folders, cameras, location names) and options (retention, link validity, cache size, detection mode).
- Background index of the recordings folder (SQLite), updated from file events plus a periodic check. Paced so Home Assistant never stalls: 66,000 files indexed in about 30 s.
- Authenticated media with HTTP range requests, short-lived signed links, thumbnails and posters, and lossless streamable copies for clips iPhones can't play directly.
- Trash with restore and an automatic purge after 30 days. The recordings folder is never written to except by those moves.
- `sensor.vigie_index`, `button.vigie_rescan`, diagnostics with names redacted, and a Repair when the trash can't be used.
