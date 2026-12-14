# What only you can test (about 15 minutes)

Everything else is tested automatically: 239 backend tests, 35 card unit tests, and about 120 browser tests in Chrome and Safari's engine, at phone and computer sizes, against a test Home Assistant with 50,000 generated clips. These items need your real phone, server, network and clips.

**How to report.** For each item, reply with its number and **OK**, or with what happened. When something looks wrong:
1. Tap a day heading such as **Aujourd'hui** **5 times** to open the debug overlay.
2. Tap **Copier le rapport**.
3. Paste it into your message. It contains no links, passwords or file names.

---

### 1. Your phone, at home (Wi-Fi), in the Home Assistant app
1. Open **Caméras → Fil d'actualité**. Do today's events appear almost at once?
2. Scroll down quickly through a few days. Is it smooth, and do the thumbnails show?
3. Open a **Cour** event (tap it), then press play. Drag through the progress bar to near the end. Does the video play and seek?
4. Tap **mute** off, then **fullscreen**.
5. Open a **Sonnette** event and play it. Does it play, or do you see "Format non pris en charge"?
6. **⋮ → Télécharger la vidéo**. Where did the file go, and does it play?

**Send:** OK or what failed, your phone model and system version, and the debug report from step 5 (it includes the "hevc" line).

### 2. Your phone, away from home (mobile data, through Nginx Proxy Manager)
Turn Wi-Fi off, then repeat **1.3** and **1.5**.

**Send:** OK, or the debug report.

### 3. A link that expires
1. Open an event and play it.
2. Leave the app open on that event for **more than 1 hour**; overnight is fine.
3. Come back, then press play and seek. Does it play without an error?

**Send:** OK or what you saw.

### 4. Delete and restore on the real server (admin user)
(`MEDIA` is your media folder on the server, as in INSTALL.md.)
1. **⋮ → Supprimer l'événement** on an unimportant event.
2. On the server, check that its file moved:
   ```bash
   ls -la $MEDIA/trash/ | tail -5
   ```
3. In the card, open the **🗑 Corbeille** (right end of the filter bar) → **Restaurer**. Is the file back in `sorted/`, with the same name?
   ```bash
   ls -la $MEDIA/sorted/ | grep "<the time of that event, e.g. 20261214153012>"
   ```

**Send:** OK, or the output of the commands.

### 5. New clips arrive by themselves
Walk in front of a camera, or wait for the next clip. Does it appear at the top of the open card within a few seconds, without reloading? Then open **Settings → Devices & services → Vigie → Index**.

**Send:** OK, plus the `watch_mode` value and how many seconds it took. If it took more than a minute, also send `phase` and `last_error`.

### 6. Your real clips
Paste the output of the `ffprobe` command from **INSTALL.md step 1d**, if you didn't already.

### 7. A computer
Open the dashboard in a browser on a computer. Is the window split in two, list on the left and player on the right? Do ↓, Enter, Space and Esc work?

**Send:** OK, or what didn't work.

### 8. Smart crops (version 0.2.0 and later)
After updating, Vigie looks for people, vehicles and animals in your images in the background, newest first. Your existing recordings can take a few hours: it uses one core at low priority.
1. Open **Settings → Devices & services → Vigie → Index**. Note `detect_ms_avg` (time per image) and `crops_pending` (images left).
2. In the feed, look at recent events with a person, a car or an animal, by day and at night. Does the thumbnail zoom in on the right thing? Is any crop wrong or too blurry?
3. Tap a thumbnail: the full-size image should be the whole, uncropped picture.

**Send:** `detect_ms_avg`, and a few words on the crops: good, wrong (which camera, day or night), or too blurry.