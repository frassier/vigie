# Vigie: interview (Phase 2)

> **Answered 2026-12-14: all ★ defaults accepted.** These answers are binding; SPEC.md §12 summarizes them.

Reply with only the numbers you want to change, e.g. `4b, 9c`, or "defaults" to accept all the ★ answers.

## Install and repository

1. **Install method.** Since HA 2026.11, HACS is built into HA as the **Marketplace** (same catalog, same `hacs.json`). Do you already have it, or old HACS, on your server? Either works.
   - a ★ Marketplace/HACS custom repository from a GitHub repo (updates show up in HA)
   - b Manual copy of `custom_components/vigie/` (the card comes inside it)
2. **Repository layout.** The Marketplace allows one type per repo (integration *or* card).
   - a ★ One repo, one install: the integration ships the card's JS itself and loads it in the frontend (the way browser_mod does). The card and backend versions always match. The card *code* is served like any HA frontend file, without auth; it contains no data. Recordings stay behind auth.
   - b Two repos (integration + card): two installs to keep in step.
3. **Who creates the GitHub repo** (HACS needs a public repo; nothing personal will ever be committed: no real file names, paths or recordings)
   - a ★ I prepare everything locally with git; you create an empty public repo named `vigie` and push (INSTALL.md gives the 3 commands). I never touch your GitHub.
   - b You give me the repo URL later and push yourself; same thing, later.
4. **License**
   - a ★ MIT
   - b No license (private use only)

## Deleting

5. **What "Supprimer l'événement" does**
   - a ★ Moves the clip and its stills to `/media/reolink/trash/` (same names), with a "Corbeille" view to restore them, and auto-purges after N days
   - b Permanent delete (with a confirmation)
   - c Hide only (files untouched, hidden in the index)
6. **Trash retention (if 5a)**
   - a 7 days
   - b ★ 30 days
   - c 90 days
   - d Never purge automatically
7. **Who can delete**
   - a ★ Admin users only (others see no Delete item)
   - b Any user who can open the dashboard

## Media links

8. **How long signed media links stay valid.** Links are signed only when you open an event, never for the whole list. Good to know: in HA an *expired* link counts as a failed login, which can trigger an IP ban if you use `ip_ban_enabled`. The card therefore re-signs a link *before* it expires (and retries once at most, never in a loop).
   - a 10 minutes
   - b ★ 1 hour (thumbnails: 1 hour too, renewed as you scroll)
   - c 24 hours (what HA uses for its own media players)
9. **Clips that don't stream well.** Two known traps: (1) HEVC tagged `hev1` won't play on iPhone/Safari at all (needs `hvc1`); (2) clips whose index (moov) is at the end start slowly through a proxy. Both are fixed by a *lossless* remux (`-c copy`, no re-encoding, ~0.1 s per clip). Your originals are never touched either way.
   - a ★ Remux a copy into the hidden cache only when a clip needs it (detected at index time), on first play, plus a background backfill; cache capped (default 20 GB, oldest first)
   - b Never remux; play originals as they are
   - c Also transcode HEVC to H.264 for devices without HEVC support (heavy CPU on first play)
   For devices that can't decode HEVC at all, the card shows "Format non pris en charge sur cet appareil" with a Download button.

## Look and feel

10. **Badge icons and colors**: see the preview in the chat. 
    - a ★ The proposed set as shown
    - b Same icons, all badges in one neutral color (gray), only the icon differs
    - c Your own changes (tell me which)
11. **Display names per location**
    - a ★ cour → "Cour", abri → "Abri de jardin", terrasse → "Terrasse", sonnette → "Sonnette"
    - b Use the camera names ("Garage", "Abri de jardin", "Terrasse", "Reolink Video Doorbell")
12. **Type labels** (title of an event = labels joined, e.g. "Personne, Animal")
    - a ★ FR: Personne, Véhicule, Animal, Colis, Visiteur, Mouvement / EN: Person, Vehicle, Animal, Package, Visitor, Motion
    - b FR with "Voiture" instead of "Véhicule"
13. **Motion-only events** (no AI detection)
    - a ★ Shown, with a gray badge; one tap on the "Mouvement" chip hides them
    - b Hidden by default
14. **How days load**
    - a ★ Continuous feed like Netatmo: today at the top, older days load as you scroll; the calendar jumps to a date
    - b One day at a time with previous/next buttons
15. **Dashboard layout on desktop** (two panes need the full width)
    - a ★ The "fil-actualite" view becomes a Panel view (one full-width card)
    - b Keep a Sections view; the card spans the full width there
16. **Live updates**
    - a ★ New clips appear at the top within a few seconds, without reloading
    - b Only on reload / pull to refresh
17. **Event = ?** (MVP)
    - a ★ One clip = one event, with its stills (merging close clips comes in v2)
    - b Merge clips from the same camera within 60 s already in the MVP

## Testing

18. **Test environment on this PC** (Windows has no git, Node or Python; WSL only has Docker Desktop's internal distro, no Ubuntu)
    - a ★ Docker Desktop (already installed): I start it and run everything in containers: the test HA (`linuxserver/homeassistant` pinned to 2026.12, like your server) plus a dev container with git, Python, Node, ffmpeg and Playwright. Nothing installed on Windows. The ~50,000 test files live in a Docker volume (Linux side), so folder watching behaves like on your Ubuntu server (Windows-folder mounts don't send file events).
    - b Install Ubuntu in WSL (`wsl --install -d Ubuntu`); you create the Linux user yourself, then I install the tools inside it.
19. **Git on Windows**
    - a ★ Not needed: git runs in the dev container on the project folder
    - b Install Git for Windows with winget (so you can use git from PowerShell too)
20. **Your real recordings**
    - a ★ Never used; generated sample data only
    - b Later, you copy ~10 real clips (one per camera, incl. a doorbell HEVC clip) into `vigie/test-data/real/` yourself for a realism check; they're git-ignored and never modified

21. **Optional, 1 minute on your server: what your clips look like.** It decides whether the remux in question 9 will ever run. Pick one garage clip and one doorbell clip and run this on the server for each (replace the file name), then paste the output:
    ```
    docker exec homeassistant sh -c 'f="/media/reolink/sorted/NAME.mp4"; ffprobe -v error -show_entries stream=codec_name,codec_tag_string,width,height:format=duration -of compact "$f"; ffprobe -v trace "$f" 2>&1 | grep -m2 -oE "type:.(moov|mdat)."'
    ```
    (If your container isn't named `homeassistant`, use its name. It only reads the file.)
    - a ★ Skip for now; I'll design for both cases and you send it with the test checklist later
    - b I'll paste the output with my answers

## Card behavior

22. **Debug overlay** (timings, last API calls, errors, for your reports)
    - a ★ Turned on by `debug: true` in the card YAML, or by tapping the title 5 times
    - b YAML option only
23. **Default sound**
    - a ★ Muted by default, mute toggle on the player (like Netatmo)
    - b Sound on
