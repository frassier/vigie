import { css } from "lit";

// Tokens (docs/design/DESIGN.md) + geometry measured on the Netatmo refs (SPEC §6.2).
export const tokens = css`
  :host {
    --vg-gutter: 16px;
    --vg-badge: 33px;
    --vg-badge-icon: 19px;
    --vg-text-x: 74px;
    --vg-thumb: 82px;
    --vg-thumb-r: 18px;
    --vg-gap: 8px;
    --vg-font: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, "Segoe UI", sans-serif));
    --vg-person: #5aa9f5; --vg-person-bg: #1b2e45;
    --vg-car: #4fd1c5; --vg-car-bg: #163a38;
    --vg-cat: #f5c518; --vg-cat-bg: #3a3514;
    --vg-package: #f0a050; --vg-package-bg: #40291a;
    --vg-visitor: #b794f6; --vg-visitor-bg: #2e2545;
    --vg-motion: #a0aec0; --vg-motion-bg: #262b34;
    --vg-armed: #6fd08c; --vg-armed-bg: #1a3626;
    --vg-triggered: #ff7a70; --vg-triggered-bg: #4a1f1f;
  }
  :host(.theme-netatmo) {
    --vg-bg: #0b0d12;
    --vg-surface: #161a22;
    --vg-raised: #2a2f3a;
    --vg-line: #2e3440;
    --vg-divider: #20242c;
    --vg-text: #f2f4f8;
    --vg-muted: #8f9bb3;
    --vg-danger: #ff5a4f;
    --vg-chip: #1c212b;
    --vg-placeholder: #1c212b;
    --vg-scrim: rgba(0, 0, 0, 0.6);
    color-scheme: dark;
  }
  :host(.theme-ha) {
    --vg-bg: var(--card-background-color, var(--primary-background-color, #fff));
    --vg-surface: var(--secondary-background-color, #f2f4f7);
    --vg-raised: var(--card-background-color, #fff);
    --vg-line: var(--divider-color, #d6dae1);
    --vg-divider: var(--divider-color, #e3e6eb);
    --vg-text: var(--primary-text-color, #14171c);
    --vg-muted: var(--secondary-text-color, #5b6474);
    --vg-danger: var(--error-color, #db4437);
    --vg-chip: var(--secondary-background-color, #eef0f4);
    --vg-placeholder: var(--secondary-background-color, #e6e9ee);
    --vg-scrim: rgba(0, 0, 0, 0.45);
  }
  /* Light HA themes: badges keep their hue as a 15% tint with a darker icon (contrast >= 3:1). */
  :host(.theme-ha:not(.light)) {
    --vg-danger: #ff8a80; /* HA's red is under 4.5:1 on dark chips (axe, P13) */
  }
  :host(.theme-ha.light) {
    --vg-danger: #b3261e; /* HA's default red is under 4.5:1 on light chips (axe, P13) */
    --vg-person: #1f6fbf; --vg-person-bg: rgba(90, 169, 245, 0.18);
    --vg-car: #0f7a70; --vg-car-bg: rgba(79, 209, 197, 0.2);
    --vg-cat: #8a6d00; --vg-cat-bg: rgba(245, 197, 24, 0.22);
    --vg-package: #a8551a; --vg-package-bg: rgba(240, 160, 80, 0.2);
    --vg-visitor: #6b44b8; --vg-visitor-bg: rgba(183, 148, 246, 0.2);
    --vg-motion: #556070; --vg-motion-bg: rgba(160, 174, 192, 0.22);
    --vg-armed: #1c7a3c; --vg-armed-bg: rgba(111, 208, 140, 0.22);
    --vg-triggered: #b3261e; --vg-triggered-bg: rgba(255, 122, 112, 0.22);
  }
`;

export const styles = css`
  :host {
    display: block;
    font-family: var(--vg-font);
    color: var(--vg-text);
    -webkit-font-smoothing: antialiased;
  }
  * { box-sizing: border-box; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
  button:focus-visible, [tabindex]:focus-visible, img:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--vg-text) 60%, transparent);
    outline-offset: 2px;
  }
  .i { fill: currentColor; flex: none; display: block; }
  .card {
    background: var(--vg-bg);
    color: var(--vg-text); /* ha-card sets the theme's text colour: ours wins */
    font-family: var(--vg-font);
    height: var(--vg-height, 100%);
    min-height: 420px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    position: relative;
    border-radius: var(--ha-card-border-radius, 0);
  }

  /* ---------------------------------------------------------------- header */
  .header { padding: 18px var(--vg-gutter) 0; flex: none; }
  .titlebar { display: flex; align-items: center; gap: 4px; min-height: 48px; }
  h1 {
    font-size: 32px; line-height: 38px; font-weight: 700; margin: 0; flex: 1;
    letter-spacing: -0.2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .iconbtn {
    width: 44px; height: 44px; border-radius: 22px; display: grid; place-items: center;
    color: var(--vg-text);
  }
  .iconbtn:hover { background: color-mix(in srgb, var(--vg-text) 8%, transparent); }
  .chips {
    display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 12px 0 14px;
    margin: 0 calc(-1 * var(--vg-gutter)); padding-left: var(--vg-gutter); padding-right: var(--vg-gutter);
  }
  .chips::-webkit-scrollbar { display: none; }
  /* No title (default): the chips and the calendar/trash buttons share one bar. */
  .header.notitle { padding-top: 4px; }
  .titlebar .tools { display: flex; gap: 4px; }
  .filterbar { display: flex; align-items: flex-start; }
  .filterbar .chips {
    flex: 1; min-width: 0; margin-right: 0; padding-right: 24px;
    /* a soft edge before the buttons, so a cut chip reads as "scroll for more" */
    -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
    mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
  }
  .split .filterbar .chips { -webkit-mask-image: none; mask-image: none; padding-right: 8px; }
  .filterbar .tools { display: flex; flex: none; padding-top: 7px; margin-right: -6px; }
  /* Desktop (two panes): chips wrap, so every filter is visible without scrolling (user report). */
  .split .chips { flex-wrap: wrap; overflow-x: visible; }
  .split .chipsep { align-self: stretch; }
  /* A mouse but a narrow card: the wheel scrolls the row (see onChipsWheel); show a thin bar too. */
  @media (hover: hover) and (pointer: fine) {
    .chips { scrollbar-width: thin; scrollbar-color: var(--vg-line) transparent; }
    .chips::-webkit-scrollbar { display: block; height: 6px; }
    .chips::-webkit-scrollbar-thumb { background: var(--vg-line); border-radius: 3px; }
  }
  .chip {
    display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px 0 10px;
    border-radius: 17px; background: var(--vg-chip); color: var(--vg-text); white-space: nowrap;
    font-size: 14px; font-weight: 500; flex: none;
  }
  .chip[aria-pressed="true"] { background: var(--chip-bg); color: var(--chip-fg); }
  .chip.loc[aria-pressed="true"] { background: var(--vg-text); color: var(--vg-bg); }
  .chip .i { width: 18px; height: 18px; }
  .chipsep { width: 1px; background: var(--vg-line); margin: 6px 2px; flex: none; }
  /* One column: two dropdowns (cameras, detections) instead of a row of chips to scroll (user). */
  .dropdowns { display: flex; gap: 8px; padding: 12px 0 14px; flex: 1; min-width: 0; position: relative; }
  .dd {
    display: inline-flex; align-items: center; gap: 4px; height: 34px; padding: 0 8px 0 14px; min-width: 0;
    border-radius: 17px; background: var(--vg-chip); color: var(--vg-text); font-size: 14px; font-weight: 500;
  }
  .dd span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  .dd .i { width: 18px; height: 18px; flex: none; }
  .dd .i:last-child { opacity: 0.7; }
  .dd.on { background: var(--vg-text); color: var(--vg-bg); }
  .dd.on[class*="t-"] { background: var(--chip-bg); color: var(--chip-fg); }
  .dd[aria-expanded="true"] .i:last-child { transform: rotate(180deg); }
  .ddpanel {
    position: absolute; z-index: 20; top: calc(100% - 8px); left: 0;
    width: min(320px, 100%); max-height: min(420px, 60vh); overflow-y: auto;
    background: var(--vg-raised); border-radius: 14px; padding: 6px 0; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  }
  .ddpanel button {
    display: flex; align-items: center; gap: 14px; width: 100%; height: 50px; padding: 0 16px; font-size: 16px;
    text-align: left; color: var(--vg-text);
  }
  .ddpanel button:hover, .ddpanel button:focus-visible { background: color-mix(in srgb, var(--vg-text) 7%, transparent); }
  .ddpanel .all { border-bottom: 1px solid var(--vg-divider); }
  .ddi { width: 30px; height: 30px; border-radius: 15px; display: grid; place-items: center; flex: none;
         background: var(--chip-bg, var(--vg-chip)); color: var(--chip-fg, var(--vg-text)); }
  .ddi .i { width: 18px; height: 18px; }
  .ddl { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ddc { width: 20px; flex: none; display: grid; color: var(--vg-person); }
  .divider { height: 1px; background: var(--vg-divider); margin: 0 calc(-1 * var(--vg-gutter)); }

  /* ---------------------------------------------------------------- feed */
  .body { flex: 1; min-height: 0; display: flex; }
  .feed { flex: 1; min-width: 0; height: 100%; overflow-y: auto; overscroll-behavior: contain;
          scrollbar-width: thin; }
  .split .feed { flex: 0 0 420px; border-right: 1px solid var(--vg-divider); }
  /* Rows have 10 px of room at the top (--row-top) so the ⋮ circle fits inside the row and its
     highlight; the heading's padding moves by the same 10 px so the rhythm is unchanged. */
  .dayhead {
    font-size: 22px; line-height: 28px; font-weight: 600; padding: 36px var(--vg-gutter) 8px;
    width: 100%;
  }

  /* Windowing (src/window.ts): row heights are exact, so these values must match H_* there. */
  .spacer { position: relative; width: 100%; }
  .slot { position: absolute; top: 0; left: 0; right: 0; contain: layout style; }
  /* No paint containment or overflow clip: the ⋮ hover circle starts 10 px above the row and was
     cut off (user report, 2026-12-14). Heights stay fixed, so windowing is unaffected; the text is
     nowrap and the thumbnail strip clips itself. */
  .ev { --row-top: 10px; position: relative; width: 100%; padding: var(--row-top) 0 calc(18px - var(--row-top));
        outline: none; contain: layout style; }
  .ev:not(.expanded) { height: 162px; }
  .ev.bare:not(.expanded) { height: 66px; }
  .ev.hasdesc:not(.expanded) { height: 208px; } /* + H_DESC (window.ts) */
  .ev.bare.hasdesc:not(.expanded) { height: 112px; }
  .dayhead { height: 72px; contain: layout paint style; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ev.expanded, .ev.selected { background: var(--vg-surface); }
  .ev.menuopen { background: var(--vg-raised); }
  .ev.fresh { animation: fresh 1.6s ease-out; }
  @keyframes fresh { from { background: color-mix(in srgb, var(--vg-person) 22%, transparent); } }
  .spine {
    position: absolute; left: calc(var(--vg-gutter) + var(--vg-badge) / 2 - 1px); width: 2px;
    top: calc(var(--spine-top, 40px) + var(--row-top, 0px)); bottom: 0; background: var(--vg-line);
  }
  .ev.last .spine { display: none; }
  /* the bit of line above the badge, joining the previous row (not for a day's first row) */
  .spine-head { position: absolute; left: calc(var(--vg-gutter) + var(--vg-badge) / 2 - 1px); width: 2px;
                top: 0; height: var(--row-top); background: var(--vg-line); }
  .ev.first .spine-head { display: none; }
  /* Expanded (ref 03): the line joins badge and player, then resumes under the stills. */
  .ev.expanded .spine { bottom: auto; height: max(0px, calc(60px - var(--spine-top) - 4px)); }
  .spine-tail { position: absolute; left: calc(var(--vg-gutter) + var(--vg-badge) / 2 - 1px); width: 2px;
                bottom: 0; height: 12px; background: var(--vg-line); }
  .ev.last .spine-tail { display: none; }
  .badges {
    position: absolute; left: var(--vg-gutter); top: var(--row-top, 0px); display: flex; flex-direction: column;
    z-index: 1;
  }
  .badge {
    width: var(--vg-badge); height: var(--vg-badge); border-radius: 50%; display: grid; place-items: center;
    background: var(--b-bg) padding-box; color: var(--b-fg); border: 2px solid var(--vg-bg);
    margin: 0 -2px -2px; /* the ring sits outside the 33 px disc, like Netatmo's gap; not above the row */
  }
  .ev.expanded .badge, .ev.selected .badge { border-color: var(--vg-surface); }
  .badge + .badge { margin-top: -16px; }
  .badge .i { width: var(--vg-badge-icon); height: var(--vg-badge-icon); }
  .t-person { --b-bg: var(--vg-person-bg); --b-fg: var(--vg-person); --chip-bg: var(--vg-person-bg); --chip-fg: var(--vg-person); }
  .t-car { --b-bg: var(--vg-car-bg); --b-fg: var(--vg-car); --chip-bg: var(--vg-car-bg); --chip-fg: var(--vg-car); }
  .t-cat { --b-bg: var(--vg-cat-bg); --b-fg: var(--vg-cat); --chip-bg: var(--vg-cat-bg); --chip-fg: var(--vg-cat); }
  .t-package { --b-bg: var(--vg-package-bg); --b-fg: var(--vg-package); --chip-bg: var(--vg-package-bg); --chip-fg: var(--vg-package); }
  .t-visitor { --b-bg: var(--vg-visitor-bg); --b-fg: var(--vg-visitor); --chip-bg: var(--vg-visitor-bg); --chip-fg: var(--vg-visitor); }
  .t-motion { --b-bg: var(--vg-motion-bg); --b-fg: var(--vg-motion); --chip-bg: var(--vg-motion-bg); --chip-fg: var(--vg-motion); }
  .t-alarm, .a-armed { --b-bg: var(--vg-armed-bg); --b-fg: var(--vg-armed); --chip-bg: var(--vg-armed-bg); --chip-fg: var(--vg-armed); }
  .a-disarmed { --b-bg: var(--vg-motion-bg); --b-fg: var(--vg-motion); }
  .a-triggered { --b-bg: var(--vg-triggered-bg); --b-fg: var(--vg-triggered); }
  .chip[aria-pressed="false"] .i { color: var(--chip-fg, inherit); }

  .head { display: flex; align-items: flex-start; padding-left: var(--vg-text-x); min-height: 48px; }
  .titles { flex: 1; min-width: 0; padding-top: 1px; cursor: pointer; }
  .etitle { font-size: 17px; line-height: 22px; font-weight: 600; margin: 0;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .esub { font-size: 15px; line-height: 20px; color: var(--vg-muted); margin-top: 3px;
          font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .alarm .titles { cursor: default; }
  .alarm.a-triggered .etitle { color: var(--vg-triggered); }
  /* the AI's sentence: two lines on a closed row (fixed height), all of it when open */
  .desc { margin: 6px var(--vg-gutter) 0 var(--vg-text-x); font-size: 14px; line-height: 20px; overflow-wrap: anywhere; }
  .desc .i { display: inline-block; width: 14px; height: 14px; margin-right: 5px; vertical-align: -2px; color: var(--vg-muted); }
  .ev:not(.expanded) .desc { height: 40px; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .detail .desc { margin: 14px 0 0; font-size: 16px; line-height: 23px; max-width: 70ch; }
  .actions { display: flex; margin-top: -10px; margin-right: 2px; }
  .actions .iconbtn { color: var(--vg-text); }
  .actions .iconbtn .i { width: 24px; height: 24px; }

  .thumbs {
    display: flex; gap: var(--vg-gap); overflow: hidden;
    padding: 14px var(--vg-gutter) 0 var(--vg-text-x);
  }
  /* scroll-padding: snapping aligns the first still under the title, not at the strip's edge
     (it started 52 px left, over the timeline line). The strip paints above the line when scrolled. */
  .thumbs.scroll { overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none;
                   scroll-padding-left: var(--vg-text-x); position: relative; z-index: 1; }
  .ev.expanded .thumbs.scroll { scroll-padding-left: var(--vg-gutter); }
  .thumbs.scroll:focus-visible { outline: 2px solid var(--vg-person); outline-offset: -2px; border-radius: 8px; }
  .thumbs::-webkit-scrollbar { display: none; }
  .ev.expanded .thumbs { padding-left: var(--vg-gutter); padding-top: 10px; }
  .thumb {
    width: var(--vg-thumb); height: var(--vg-thumb); border-radius: var(--vg-thumb-r); flex: none;
    object-fit: cover; background: var(--vg-placeholder); scroll-snap-align: start; display: block;
    border: 0; padding: 0; overflow: hidden;
  }
  .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .thumb { position: relative; }
  /* smart-crop status badge (bottom right): quiet, readable on any picture */
  .cs {
    position: absolute; right: 5px; bottom: 5px; width: 20px; height: 20px; border-radius: 10px;
    display: grid; place-items: center; background: rgba(0, 0, 0, 0.6); color: #fff;
    pointer-events: none;
  }
  .cs .i { width: 13px; height: 13px; }
  .cs-pending { color: #ffd479; }
  .cs-error { color: #ff8a80; }
  .thumb.empty { display: grid; place-items: center; color: var(--vg-muted); }
  .player-wrap { padding: 12px var(--vg-gutter) 0; }
  /* a moment seen by several cameras: pick whose clip plays */
  .camsw { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  .camt { color: inherit; opacity: 0.7; font-variant-numeric: tabular-nums; }

  /* ---------------------------------------------------------------- detail pane (split) */
  .detail { flex: 1; min-width: 0; overflow-y: auto; padding: 20px 24px 32px; }
  .detail .etitle { font-size: 22px; line-height: 28px; }
  .detail .esub { font-size: 16px; }
  .detail .head { padding-left: 0; align-items: center; gap: 12px; }
  .detail .badges { position: static; flex-direction: row; gap: 6px; }
  .detail .badge + .badge { margin-top: 0; }
  .detail .stills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
  .detail .stills .thumb { width: 120px; height: 120px; }
  .detail .buttons { display: flex; gap: 10px; margin-top: 20px; }
  .btn {
    height: 40px; padding: 0 16px 0 12px; border-radius: 20px; display: inline-flex; align-items: center;
    gap: 8px; background: var(--vg-chip); font-size: 15px; font-weight: 500;
  }
  .btn.danger { color: var(--vg-danger); }
  .btn.primary { background: var(--vg-text); color: var(--vg-bg); }
  .detail vigie-player { max-width: 960px; }
  .ev.selected::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--vg-person); }
  .lightbox { padding: 16px; }
  .lightbox img { max-width: 100%; max-height: 100%; border-radius: 12px; object-fit: contain; }
  .lightbox .iconbtn { position: absolute; top: 50%; color: #fff; background: rgba(0, 0, 0, 0.45); }
  .lb-prev { left: 12px; } .lb-next { right: 12px; }
  .placeholder { color: var(--vg-muted); display: grid; place-items: center; height: 100%; font-size: 16px; }

  /* ---------------------------------------------------------------- overlays */
  .menu-catcher { position: absolute; inset: 0; z-index: 19; }
  .calsheet {
    position: absolute; z-index: 20; top: 70px; right: var(--vg-gutter); width: min(360px, calc(100% - 32px));
    background: var(--vg-raised); border-radius: 16px; padding: 12px 12px 14px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  }
  .daybar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 0 12px;
            font-size: 15px; font-weight: 600; }
  .daybar .btn { height: 34px; font-size: 14px; white-space: nowrap; flex: none; }
  .daybar > span { min-width: 0; }
  .daynote { display: block; font-size: 13px; font-weight: 400; color: var(--vg-muted); margin-top: 2px; }
  .menu {
    position: absolute; z-index: 20; min-width: 242px; background: var(--vg-raised); border-radius: 12px;
    padding: 6px 0; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  }
  .menu button {
    display: flex; align-items: center; gap: 16px; width: 100%; height: 56px; padding: 0 20px;
    font-size: 17px; text-align: left;
  }
  .menu button:hover, .menu button:focus-visible { background: color-mix(in srgb, var(--vg-text) 7%, transparent); }
  .menu .danger { color: var(--vg-danger); }
  .menu .i { width: 22px; height: 22px; }
  .scrim { position: absolute; inset: 0; z-index: 30; background: var(--vg-scrim); display: grid; place-items: center;
           padding: 24px; }
  .dialog { background: var(--vg-raised); border-radius: 16px; padding: 22px 22px 14px; max-width: 360px; width: 100%; }
  .dialog h2 { font-size: 19px; line-height: 24px; margin: 0 0 8px; font-weight: 600; }
  .dialog p { margin: 0; color: var(--vg-muted); font-size: 15px; line-height: 21px; }
  .dialog .row { display: flex; justify-content: flex-end; gap: 6px; margin-top: 18px; }
  .dialog .row button { height: 40px; padding: 0 14px; border-radius: 20px; font-weight: 600; font-size: 15px; }
  .dialog .row .danger { color: var(--vg-danger); }
  .toast {
    position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 25;
    background: var(--vg-text); color: var(--vg-bg); border-radius: 12px; padding: 0 8px 0 16px; height: 48px;
    display: flex; align-items: center; gap: 12px; font-size: 15px; white-space: nowrap;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }
  .toast button { font-weight: 700; padding: 0 10px; height: 40px; }
  .pill {
    position: absolute; top: 8px; left: 50%; transform: translateX(-50%); z-index: 15;
    background: var(--vg-text); color: var(--vg-bg); border-radius: 18px; height: 36px; padding: 0 16px;
    font-size: 14px; font-weight: 600; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
  }
  .banner {
    margin: 10px var(--vg-gutter) 0; padding: 10px 12px; border-radius: 10px; background: var(--vg-surface);
    color: var(--vg-muted); font-size: 14px; display: flex; flex-direction: column; gap: 8px;
  }
  .banner .bar { height: 4px; border-radius: 2px; background: var(--vg-line); overflow: hidden; }
  .banner .bar div { height: 100%; background: var(--vg-person); transition: width 0.4s; }
  .banner.warn { color: var(--vg-text); flex-direction: row; align-items: center; gap: 10px; }

  /* ---------------------------------------------------------------- states */
  .state { padding: 28px var(--vg-gutter) 0 var(--vg-text-x); position: relative; color: var(--vg-muted); }
  .state .spine { top: 0; bottom: auto; height: 120px; opacity: 0.5;
                  background: linear-gradient(var(--vg-line), transparent); }
  .state h2 { color: var(--vg-text); font-size: 17px; font-weight: 600; margin: 0 0 6px; line-height: 22px; }
  .state p { margin: 0 0 14px; font-size: 15px; line-height: 21px; }
  .skeleton .badge { background: var(--vg-placeholder); box-shadow: none; }
  .bone { background: var(--vg-placeholder); border-radius: 6px; height: 16px; }
  .shimmer { animation: shimmer 1.2s ease-in-out infinite alternate; }
  @keyframes shimmer { from { opacity: 0.55; } to { opacity: 1; } }
  .error-card { padding: 24px var(--vg-gutter); display: flex; gap: 12px; align-items: flex-start; }
  .error-card .etitle, .error-card .esub { white-space: normal; }

  .debug {
    position: absolute; z-index: 24; left: 8px; right: 8px; bottom: 8px; max-height: 58%; overflow: auto;
    background: rgba(8, 10, 14, 0.94); color: #e8ecf2; border: 1px solid #2e3440; border-radius: 12px;
    padding: 10px 12px; font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  .dbg-head { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
  .dbg-head strong { flex: 1; font: 600 14px var(--vg-font); }
  .dbg-head .btn { height: 32px; font: 500 13px var(--vg-font); }
  .debug dl { display: grid; grid-template-columns: max-content 1fr; gap: 2px 10px; margin: 0 0 6px; }
  .debug dt { color: #8f9bb3; } .debug dd { margin: 0; word-break: break-word; }
  .debug h3 { font: 600 12px var(--vg-font); color: #8f9bb3; margin: 8px 0 2px; }
  .dbg-list { margin: 0; padding: 0; list-style: none; }
  .dbg-list .bad { color: #ff8a80; }
  @media (prefers-reduced-motion: reduce) {
    .ev.fresh, .shimmer { animation: none; }
    .banner .bar div { transition: none; }
  }
`;
