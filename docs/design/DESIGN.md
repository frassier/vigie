# Vigie card: design plan

The brief pins the direction: **match the Netatmo Security timeline closely** (refs in `_reference-netatmo/`, sizes in SPEC §6.2). Where the brief and the references are silent, the choices below are mine, made for *this* subject: a quiet surveillance log you open at night on a phone to see "what happened at the doorbell".

## Subject, audience, job
- **Subject:** home camera events (people, cars, pets, parcels, visitors) at 4 places of one house.
- **Audience:** the household, mostly on a phone in the HA app, often in the dark; sometimes a desktop.
- **Primary job:** answer "what happened, where, when" in one glance, then play the clip in one tap.

## Tokens
| Token | Netatmo theme (default) | Role |
|---|---|---|
| `--vg-bg` | `#0B0D12` | page, row background |
| `--vg-surface` | `#161A22` | expanded row, detail pane, sheets |
| `--vg-raised` | `#2A2F3A` | menu popover, active ⋮ row |
| `--vg-line` | `#2E3440` | timeline line, dividers |
| `--vg-text` | `#F2F4F8` | titles |
| `--vg-muted` | `#8F9BB3` | subtitles, meta |
| `--vg-danger` | `#FF5A4F` | delete |
| type colours | SPEC §3.4 | badges and chips only |

The HA theme maps the same tokens to `--primary-background-color`, `--card-background-color`, `--divider-color`, `--primary-text-color`, `--secondary-text-color`, `--error-color`. The badges keep their hues in both themes; that is the one place colour carries meaning.

## Type
One family: HA's (`--ha-font-family-body`, Roboto by default). Netatmo's look comes from weight and size, not the face:
- Large title 32/38 bold
- Day header 22/28 semibold
- Event title 17/22 semibold
- Subtitle 15/20 regular, muted
- Chips 14/18 medium
- Tabular numerals for times (`font-variant-numeric: tabular-nums`), so the "21:37 / 21:27" column aligns.

## Layout
Phone (Netatmo, < 720 px card width):
```
Fil d'actualité                     (large title; becomes the day while scrolling)
[Cour][Abri][Terrasse][Sonnette] | [Personne][Véhicule]...  [📅]   (one scrolling chip row)
Aujourd'hui
 (●)  Personne, Animal              ⌄  ⋮
 (●)  15:09 • Cour
  │   [▢][▢][▢][▢→
  │
 (●)  Animal                        ⌄  ⋮
```
Desktop/tablet (≥ 720 px): left 400 px is the same feed (no inline expansion, the selected row tinted); right is a sticky detail pane holding the player at the clip's own aspect ratio, title and time, all stills at 120 px, and the Download/Delete buttons.

Alignment: everything is left-aligned on a 16 px gutter. The text column starts at 74 px, so badges, titles, subtitles and thumbnails share one left edge, as in the refs. Only the play button is centred.

## Principles
1. **The timeline spine is the identity.** The thin line and the coloured badge column are the one memorable element; everything else stays quiet: no card chrome, no shadows on rows, no dividers between events.
2. **Photos do the talking.** Thumbnails are the only large colour areas besides badges. The UI around them is grey on near-black.
3. **One motion per action.**
   - Expanding a row animates its height (200 ms, ease-out).
   - A new event arriving at the top gets a short tint fade.
   - Nothing moves on its own otherwise; `prefers-reduced-motion` removes both.
4. **Night-first contrast.** Muted text keeps ≥ 4.5:1 on `--vg-bg`. Focus rings are 2 px `--vg-text` at 60%, visible on photos too.

## Where I chose differently from the generic default (review against the brief)
- **Filter bar.** A first draft had a separate "Filtres" sheet with checkboxes, which is the generic settings pattern. Revised: one horizontally scrolling chip row under the title, where the type chips *are* the badges (same icon and colour, filled when active). Filtering then reads in the same visual language as the feed.
- **Calendar.** The generic version is a month grid with numbers in boxes. Revised: days are dots sized by event count, with the count on long-press. You see busy days at a glance, which is the actual question ("when was there activity?").
- **Empty states.** Generic: an illustration plus "Nothing here". Revised: the timeline spine continues, faded, with one plain sentence and one action ("Réinitialiser les filtres"), so it reads as the same timeline, just empty.
- **Desktop.** Generic: a grid of thumbnails. Revised: the Netatmo feed stays the navigation, and the player moves to a sticky pane. Arrow keys walk the spine.

## Copy (FR first)
- Titles are the type labels joined ("Personne, Animal"). Subtitles are "HH:MM • Lieu", as in the refs.
- Menu items: "Télécharger la vidéo", "Supprimer l'événement".
- Confirm dialog: "Déplacer cet événement dans la corbeille ? Il sera supprimé définitivement dans 30 jours." Buttons: "Annuler" / "Supprimer".
- Toast: "Événement supprimé · Annuler".
- Errors say what happened and what to do, e.g. "Lien expiré. Réessayer". No apologies, no raw exceptions.
