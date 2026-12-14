# Installing Vigie

What to paste on the server and what to click in Home Assistant, in order. It takes about 20 minutes.

Before you start:
- **Media folder.** The commands below assume your Reolink media folder is mounted as `/media/reolink/` inside Home Assistant. On the server, first set `MEDIA` to that folder's real path, in the same terminal you'll use for the other commands:
  ```bash
  MEDIA=/path/on/your/server/to/reolink
  ```
- **Container name.** The Home Assistant container is called `homeassistant` here. If yours has another name, replace it in the commands; `docker ps` shows the name.

Nothing here touches your recordings: they stay where they are, and the old card keeps working until step 5.

---

## 1. Prepare the server (SSH, about 3 minutes)

**1a. Check that `/media` is mounted read-write in the container.**
```bash
docker inspect homeassistant --format '{{range .Mounts}}{{.Source}} -> {{.Destination}} rw={{.RW}}{{println}}{{end}}'
```
Look for the line that ends in `-> /media` (or `-> /media/reolink`). It must say `rw=true`. If it says `rw=false`, change `:ro` to `:rw` for that volume in your compose file, then run `docker compose up -d homeassistant`.

**1b. Create the trash and cache folders for Home Assistant's user.**
```bash
PUID=$(docker exec homeassistant printenv PUID); PGID=$(docker exec homeassistant printenv PGID); echo "HA runs as $PUID:$PGID"
sudo mkdir -p $MEDIA/trash $MEDIA/.cache/vigie
sudo chown -R "$PUID:$PGID" $MEDIA/trash $MEDIA/.cache
```

**1c. Check that Home Assistant may move files out of `sorted/`.** Deleting an event is a move into `trash/`, which needs write permission on the folder.
```bash
docker exec -u "$PUID" homeassistant sh -c 'test -w /media/reolink/sorted && echo "OK: can move files" || echo "NO: cannot move files"'
```
If it says `NO`, viewing still works, but deleting will be disabled until it's fixed. Vigie then shows a Repair in Home Assistant that explains why. To fix it, give the folder to HA's group without changing who owns the recordings:
```bash
sudo chgrp "$PGID" $MEDIA/sorted && sudo chmod g+w $MEDIA/sorted
```
Check that your sorting pipeline still works afterwards: it only needs to keep writing into the folder.

**1d. (Optional, 1 minute) Tell me what your clips look like.** This only reads two files. Replace the two names with a real garage clip and a real doorbell clip:
```bash
for f in "Garage_00_XXXXXXXXXXXXXX_cour_person.mp4" "Reolink Video Doorbell_00_XXXXXXXXXXXXXX_sonnette_visitor.mp4"; do
  docker exec homeassistant sh -c "ffprobe -v error -show_entries stream=codec_name,codec_tag_string,width,height:format=duration -of compact '/media/reolink/sorted/$f'; ffprobe -v trace '/media/reolink/sorted/$f' 2>&1 | grep -m2 -oE \"type:.(moov|mdat).\""
done
```
Send the output back with your checklist. It shows whether your clips need the streamable copies Vigie can make.

---

## 2. Put Vigie on GitHub (once, about 5 minutes)

The Marketplace (formerly HACS) installs from a public GitHub repository. Nothing personal is in it: no recordings, no real file names, no paths, no tokens.

1. On github.com, create an **empty public** repository named `vigie`, with no README and no license; they're already in the project.
2. On this PC, open PowerShell in the project folder and open a shell in the dev container:
   ```powershell
   docker compose -f dev/compose.yaml up -d devbox
   ```
   ```powershell
   docker compose -f dev/compose.yaml exec -it -w /work devbox bash
   ```
3. In that shell, set your GitHub username in the project's links, then push. Replace `YOUR_USER` in both commands:
   ```bash
   bash tools/set_owner.sh YOUR_USER
   git remote add origin https://github.com/frassier/vigie.git && git push -u origin main --tags
   ```
   git asks for your GitHub username, and a **personal access token** as the password (github.com → Settings → Developer settings → Tokens). Type it yourself; it isn't stored in the project.

Optional: commits are signed "Vigie dev". To use your own name instead, run this before pushing: `git config user.name "Your Name" && git config user.email "you@example.com"`. It applies to future commits.

---

## 3. Install the integration (Home Assistant, 2 minutes)

1. Open **Marketplace** (or **HACS**) → **⋮** (top right) → **Custom repositories**.
2. Repository: `https://github.com/frassier/vigie`. Type: **Integration**. Click **Add**.
3. Search for **Vigie**, open it, click **Download**, and confirm.
4. Restart Home Assistant: **Settings → System → ⋮ → Restart Home Assistant**.

---

## 4. Set up Vigie (2 minutes)

1. **Settings → Devices & services → + Add integration →** search for **Vigie**.
2. **Folders:** keep the defaults (`/media/reolink/sorted`, `/media/reolink/trash`, `/media/reolink/.cache/vigie`) and click **Submit**.
   - If it says the folder *isn't allowed*, add this to `configuration.yaml`, restart, and try again:
     ```yaml
     homeassistant:
       allowlist_external_dirs:
         - /media
     ```
3. **Cameras:** the four cameras are prefilled (`Garage = cour`, etc.). The text above the field lists the cameras found in your folder, so you can check that none is missing. Click **Submit**.
4. **Locations:** names are prefilled (`cour = Cour`, `sonnette = Sonnette`…). Change them if you like, then click **Submit**.
5. Vigie starts indexing in the background. Watch **Settings → Devices & services → Vigie → Index**, which is `sensor.vigie_index`:
   - Its `phase` attribute goes from `scanning` to `probing` to `ready`. With about 32,000 clips this should take 1 to 2 minutes; the timeline is usable during the scan.
   - `delete_available: true` means step 1 worked. If it's `false`, see **Settings → Repairs**.

---

## 5. Replace the card on your dashboard (3 minutes)

**5a. Save the current card first (for rollback).**
1. Open the **dashboard-cameras** dashboard, view **fil-actualite**.
2. Click **✏️ Edit dashboard → ⋮ → Raw configuration editor**.
3. Find the view with `path: fil-actualite`. Copy its whole block, including the `camera-gallery-card` part, and paste it into a text file, e.g. `fil-actualite-old.yaml`. Keep that file.

**5b. Put Vigie in its place.** Still in the raw editor, replace that view's block with:
```yaml
  - title: Fil d'actualité
    path: fil-actualite
    type: panel
    cards:
      - type: custom:vigie-card
```
Keep the same indentation as the other views. Click **Save**, then **Done**.

The card ships with the integration, so there's nothing to add under *Dashboards → Resources*. If you previously added a resource for `camera-gallery-card` and nothing else uses it, you can leave it; it doesn't conflict.

Open the view: you should see **Fil d'actualité** with today's events. On a computer, the window is split in two.

---

## 6. External access through Nginx Proxy Manager (5 minutes)

In NPM, open your Home Assistant **Proxy Host**:
1. **Details tab:** **Websockets Support** must be **on**. Turn **Cache Assets off**; caching would break video seeking.
2. **Advanced tab:** add this line, then save:
   ```nginx
   proxy_buffering off;
   ```
   Without it, NPM reads ahead whole video files from Home Assistant when you seek, which wastes time and disk on long clips.
3. If Home Assistant doesn't already trust NPM, add this to `configuration.yaml` and restart. Without it, Home Assistant sees every visitor as NPM's address, and an IP ban would lock everyone out at once.
   ```yaml
   http:
     use_x_forwarded_for: true
     trusted_proxies:
       - 172.16.0.0/12   # or NPM's exact address
   ```

---

## 7. Check that it works

Follow [docs/USER-CHECKLIST.md](docs/USER-CHECKLIST.md). It takes about 10 minutes, on your phone and on a computer. When something looks wrong, tap a day heading such as **Aujourd'hui** 5 times (or the title, if you turned it on) to open the debug overlay, tap **Copier le rapport**, and paste the report into your message. It contains no links, passwords or file names.

---

## Rollback (put the old card back)

1. **Dashboard:** **✏️ Edit dashboard → ⋮ → Raw configuration editor**. Replace the `fil-actualite` view block with the one you saved in step 5a. Click **Save**.
2. **Optional:** remove the integration (**Settings → Devices & services → Vigie → ⋮ → Delete**) and Vigie itself (**Marketplace → Vigie → ⋮ → Remove**), then restart.
3. **Optional cleanup:**
   ```bash
   sudo rm -rf $MEDIA/.cache/vigie
   ```
   That folder only holds thumbnails and copies Vigie made.

**Your recordings are never modified.** If you deleted events while trying Vigie, they are in `$MEDIA/trash/` under their original names. To restore them, use the **Corbeille** in the card, or move them back into `sorted/` yourself. Only events deleted more than 30 days ago are gone for good.

---

## Updating

When a new version is available, the Marketplace shows it under **Updates**. Click **Update**, then restart Home Assistant. The index is kept.

## Uninstalling completely

1. Do the rollback above.
2. Then remove `/config/vigie/` (the index database) and, once you've checked its contents, the `trash/` folder.
