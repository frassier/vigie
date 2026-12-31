import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { Api, type SubMessage } from "./api";
import { Diag } from "./diag";
import { dayLabel, eventTitle, todayIn } from "./format";
import { errorKey, pickLang, translator, type Lang } from "./i18n";
import { CROP_ICON, I, TYPE_ICON, alarmLook, icon, namedIcon } from "./icons";
import "./calendar";
import { encodeFilters, loadFilters, readEventLink, saveFilters, writeHash } from "./filters";
import { clipForThumb, clipMember, groupEvents, membersOf } from "./group";
import "./player";
import type { VigiePlayer } from "./player";
import "./trash-view";
import type { ConfirmRequest } from "./trash-view";
import { styles, tokens } from "./styles";
import { H_DAY, H_DESC, H_EVENT, H_EVENT_BARE, OVERSCAN, buildOffsets, indexAt, visibleRange } from "./window";
import {
  TYPE_KEYS,
  type CardConfig,
  type AlarmEntry,
  type FeedItem,
  type Filters,
  type Hass,
  type ServerConfig,
  type Thumb,
  type TypeKey,
  type VgEvent,
} from "./types";

const VERSION = "0.5.0";

const EDITOR = {
  fr: {
    title: "Titre", show_title: "Afficher le titre de la carte",
    show_title_help: "Masqué : le calendrier et la corbeille passent dans la barre des filtres (idéal quand la carte a sa propre page).",
    show_crop_status: "Indicateur d'analyse sur les miniatures",
    show_crop_status_help: "Sablier : pas encore analysée · cadre : recadrée sur le sujet · coche : rien à recadrer.",
    theme: "Thème", theme_netatmo: "Netatmo (sombre)", theme_ha: "Thème de Home Assistant",
    layout: "Disposition", auto: "Automatique", layout_phone: "Une colonne", layout_split: "Deux volets",
    layout_help: "Automatique : deux volets à partir de 720 px de large.",
    filter_style: "Filtres", filter_menus: "Deux listes (caméras, détections)", filter_chips: "Pastilles",
    filter_style_help: "Automatique : pastilles en deux volets, deux listes en une colonne.",
    locations: "Emplacements proposés", locations_help: "Vide : tous les emplacements configurés.",
    types: "Types proposés", types_help: "Vide : tous les types.",
    default_filters: "Filtres au premier affichage",
    height: "Hauteur", height_help: "Vide : toute la hauteur en vue Panneau, sinon 80vh. Ex. 800px.",
    page_size: "Événements par page", show_motion: "Afficher « Mouvement »",
    sync_url: "Garder les filtres dans l'adresse", language: "Langue", debug: "Mode débogage",
  },
  en: {
    title: "Title", show_title: "Show the card title",
    show_title_help: "Hidden: the calendar and trash buttons move into the filter bar (best when the card has its own page).",
    show_crop_status: "Analysis badge on thumbnails",
    show_crop_status_help: "Hourglass: not analysed yet · frame: cropped on the subject · check: nothing to crop on.",
    theme: "Theme", theme_netatmo: "Netatmo (dark)", theme_ha: "Home Assistant theme",
    layout: "Layout", auto: "Automatic", layout_phone: "One column", layout_split: "Two panes",
    layout_help: "Automatic: two panes from 720 px wide.",
    filter_style: "Filters", filter_menus: "Two lists (cameras, detections)", filter_chips: "Chips",
    filter_style_help: "Automatic: chips on two panes, two lists on one column.",
    locations: "Offered locations", locations_help: "Empty: every configured location.",
    types: "Offered types", types_help: "Empty: every type.",
    default_filters: "Filters on first display",
    height: "Height", height_help: "Empty: full height in a Panel view, else 80vh. E.g. 800px.",
    page_size: "Events per page", show_motion: "Show “Motion”",
    sync_url: "Keep filters in the address", language: "Language", debug: "Debug mode",
  },
};
const SPLIT_MIN = 720;
const SKELETON_DELAY = 150;
const BULK_MIN_GAP = 5000; // ms between soft refreshes caused by "bulk" change notices
const THUMB_W = 320;

/** The address changed while the card is on screen ("location-changed": HA's own navigation). */
const LOCATION_EVENTS = ["location-changed", "popstate", "hashchange"];
type LoadState = "init" | "loading" | "ready" | "error";

export class VigieCard extends LitElement {
  static styles = [tokens, styles];

  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) isPanel = false;
  @state() private config: CardConfig = { type: "custom:vigie-card" };
  @state() private sc?: ServerConfig;
  /** Events as the server sends them (one per camera clip or still burst), newest first. */
  @state() private raw: VgEvent[] = [];
  /** Alarm changes over the same span as `raw`, newest first. */
  @state() private alarms: AlarmEntry[] = [];
  private grouped?: { raw: VgEvent[]; rows: VgEvent[] };
  /** The rows: events that start together on several cameras are one moment (group.ts). */
  private get events(): VgEvent[] {
    if (this.grouped?.raw !== this.raw) this.grouped = { raw: this.raw, rows: groupEvents(this.raw) };
    return this.grouped.rows;
  }
  /** Which camera's clip plays in a moment (row key -> member key). */
  @state() private clipPick = new Map<string, string>();
  @state() private hasMore = false;
  @state() private load: LoadState = "init";
  @state() private loadError?: string;
  @state() private showSkeleton = false;
  @state() private filters: Filters = { locations: [], types: [] };
  @state() private expanded?: string;
  @state() private selected?: string;
  @state() private scrolled = false;
  @state() private topDay?: string;
  @state() private width = 0;
  @state() private fresh = new Set<string>();
  @state() private pending = 0;
  @state() private connLost = false;

  readonly diag = new Diag();
  private api = new Api(() => this.hass, this.diag);
  private cursor: string | null = null;
  private loadingMore = false;
  private bulkTimer?: number;
  private lastBulk = 0;
  private unsub?: () => Promise<void>;
  private ro?: ResizeObserver;
  private started = false;
  private everScrolled = false; // overscan only after the first scroll (see updateRange)
  private gen = 0; // bumps on every reload: late responses of older loads are dropped

  // ------------------------------------------------------------------ Lovelace API
  setConfig(config: CardConfig) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    for (const t of config.types ?? []) if (!TYPE_KEYS.includes(t)) throw new Error(`Unknown type: ${t}`);
    if (config.theme && !["netatmo", "ha"].includes(config.theme)) throw new Error("theme: netatmo | ha");
    if (config.layout && !["auto", "phone", "split"].includes(config.layout)) throw new Error("layout: auto | phone | split");
    if (config.filter_style && !["auto", "menus", "chips"].includes(config.filter_style)) {
      throw new Error("filter_style: auto | menus | chips");
    }
    if (config.page_size !== undefined && !(config.page_size >= 10 && config.page_size <= 200)) {
      throw new Error("page_size: 10-200");
    }
    const changed = JSON.stringify(this.config) !== JSON.stringify(config);
    if (!!config.debug !== !!this.config.debug && this.isConnected) this.setDebug(!!config.debug);
    else if (config.debug) this.debugOpen = true;
    this.config = config;
    const df = config.default_filters ?? {};
    this.filters = { locations: [...(df.locations ?? [])], types: [...(df.types ?? [])] };
    if (changed && this.started) void this.reload();
  }

  getCardSize() {
    return 12;
  }

  getGridOptions() {
    return { columns: "full", rows: "auto", min_rows: 8 };
  }

  static getStubConfig() {
    return {};
  }

  /** Visual editor (HA renders it with ha-form). Labels follow HA's language. */
  static getConfigForm() {
    const lang = pickLang(undefined, document.documentElement.lang || navigator.language);
    const t = translator(lang);
    const L = EDITOR[lang];
    return {
      schema: [
        { name: "show_title", selector: { boolean: {} } },
        { name: "title", selector: { text: {} } },
        { type: "grid", name: "", schema: [
          { name: "theme", selector: { select: { mode: "dropdown", options: [
            { value: "netatmo", label: L.theme_netatmo }, { value: "ha", label: L.theme_ha }] } } },
          { name: "layout", selector: { select: { mode: "dropdown", options: [
            { value: "auto", label: L.auto }, { value: "phone", label: L.layout_phone }, { value: "split", label: L.layout_split }] } } },
        ] },
        { name: "filter_style", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: L.auto }, { value: "menus", label: L.filter_menus }, { value: "chips", label: L.filter_chips }] } } },
        { name: "locations", selector: { select: { multiple: true, custom_value: true, options:
          ["cour", "abri", "terrasse", "sonnette"].map((k) => ({ value: k, label: k })) } } },
        { name: "types", selector: { select: { multiple: true, options:
          TYPE_KEYS.map((k) => ({ value: k, label: t(`type.${k}`) })) } } },
        { type: "expandable", name: "default_filters", title: L.default_filters, schema: [
          { name: "locations", selector: { select: { multiple: true, custom_value: true, options:
            ["cour", "abri", "terrasse", "sonnette"].map((k) => ({ value: k, label: k })) } } },
          { name: "types", selector: { select: { multiple: true, options:
            TYPE_KEYS.map((k) => ({ value: k, label: t(`type.${k}`) })) } } },
        ] },
        { type: "grid", name: "", schema: [
          { name: "height", selector: { text: {} } },
          { name: "page_size", selector: { number: { min: 10, max: 200, mode: "box" } } },
        ] },
        { type: "grid", name: "", schema: [
          { name: "show_motion", selector: { boolean: {} } },
          { name: "sync_url", selector: { boolean: {} } },
        ] },
        { type: "grid", name: "", schema: [
          { name: "show_crop_status", selector: { boolean: {} } },
        ] },
        { type: "grid", name: "", schema: [
          { name: "language", selector: { select: { mode: "dropdown", options: [
            { value: "auto", label: L.auto }, { value: "fr", label: "Français" }, { value: "en", label: "English" }] } } },
          { name: "debug", selector: { boolean: {} } },
        ] },
      ],
      computeLabel: (s: { name: string }) => (L as Record<string, string>)[s.name] ?? s.name,
      computeHelper: (s: { name: string }) => (L as Record<string, string>)[`${s.name}_help`],
    };
  }

  // ------------------------------------------------------------------ lifecycle
  constructor() {
    super();
    this.addEventListener("vg-download", (e) => void this.download((e as CustomEvent).detail.key));
    this.addEventListener("vg-toast", (e) => this.showToast((e as CustomEvent).detail.msg));
    this.addEventListener("vg-confirm", (e) => { this.confirm = (e as CustomEvent).detail as ConfirmRequest; });
    this.addEventListener("vg-restored", () => { this.staleFeed = true; });
    this.addEventListener("keydown", (e) => this.onKeyDown(e));
  }

  // ------------------------------------------------------------------ menu, confirm, delete (SPEC §6.4)
  @state() private menu?: { key: string; top: number; right: number };
  @state() private confirm?: ConfirmRequest;
  @state() private view: "feed" | "trash" = "feed";
  private staleFeed = false;
  private menuOpener?: HTMLElement;
  private menuScrollTop = 0;

  /** Keyboard (SPEC §6.5). Only while focus is inside the card: never steals keys from HA. */
  private onKeyDown(e: KeyboardEvent) {
    const tgt = e.composedPath()[0] as HTMLElement | undefined;
    const tag = tgt?.tagName ?? "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tgt?.isContentEditable) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === "Escape") {
      if (this.confirm) this.confirm = undefined;
      else if (this.lightbox) this.lightbox = undefined;
      else if (this.menu) this.closeMenu();
      else if (this.dd) this.closeDropdown(true);
      else if (this.calOpen) this.calOpen = false;
      else if (this.expanded) { this.expanded = undefined; this.focusSelected(); }
      else return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (this.confirm || this.menu || this.dd || this.calOpen || this.view !== "feed") return;
    if (this.lightbox) {
      if (k === "ArrowLeft" || k === "ArrowRight") this.stepLightbox(k === "ArrowRight" ? 1 : -1);
      else return;
      e.preventDefault();
      return;
    }
    const onButton = tag === "BUTTON";
    const sel = this.events.find((x) => x.key === this.selected);
    switch (k) {
      case "ArrowDown": case "j": this.moveSel(1); break;
      case "ArrowUp": case "k": this.moveSel(-1); break;
      case "Home": this.selectAt(0); break;
      case "End": this.selectAt(this.events.length - 1); break;
      case "Enter":
        if (onButton || !sel) return;
        if (this.split) this.player()?.focusPlayer();
        else if (sel.has_clip) this.toggle(sel);
        break;
      case " ":
        if (onButton) return;
        if (this.player()) this.player()!.toggle();
        else if (sel?.has_clip && !this.split) {
          this.expanded = sel.key;
          void this.updateComplete.then(() => this.player()?.play());
        } else return;
        break;
      case "m": this.player()?.toggleMute(); break;
      case "f": void this.player()?.fullscreen(); break;
      case "t": this.backToLatest(); break;
      case "c": this.calOpen = true; break;
      case "Delete": if (sel && this.canDelete()) this.askDelete(sel.key); else return; break;
      case "d": if (sel?.has_clip) void this.download(this.clipOf(sel).key); else return; break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  private player(): VigiePlayer | null {
    const sel = this.split ? ".detail vigie-player" : `.ev.expanded vigie-player`;
    return this.renderRoot.querySelector(sel);
  }

  private moveSel(delta: number) {
    const i = this.events.findIndex((x) => x.key === this.selected);
    this.selectAt(i < 0 ? 0 : Math.max(0, Math.min(this.events.length - 1, i + delta)));
    if (i >= this.events.length - 6) void this.loadMore();
  }

  private selectAt(i: number) {
    const ev = this.events[i];
    if (!ev) return;
    if (!this.split && this.expanded && this.expanded !== ev.key) this.expanded = undefined;
    this.selected = ev.key;
    const idx = this.feedModel().index.get(ev.key);
    if (idx !== undefined) {
      this.scrollToIndex(idx);
      // render the new window now: the focused row may just have left it (focus would fall
      // back to <body> and the next key would never reach the card)
      this.updateRange();
    }
    this.focusSelected();
  }

  private async focusSelected(tries = 3) {
    await this.updateComplete;
    const row = this.renderRoot.querySelector<HTMLElement>(`.ev[data-key="${this.selected}"]`);
    if (row) row.focus({ preventScroll: true });
    else if (tries > 0) requestAnimationFrame(() => void this.focusSelected(tries - 1));
  }

  // ------------------------------------------------------------------ debug overlay (SPEC §6.10)
  @state() private debugOpen = false;
  @state() private status?: Record<string, unknown>;
  private taps: number[] = [];
  private statusTimer?: number;
  private diagUnsub?: () => void;

  /** 5 taps on the title within 3 s opens the overlay (for reports from a phone). */
  private onTitleTap() {
    const now = Date.now();
    this.taps = [...this.taps.filter((t) => now - t < 3000), now];
    if (this.taps.length >= 5) {
      this.taps = [];
      this.setDebug(!this.debugOpen);
    }
  }

  private setDebug(open: boolean) {
    this.debugOpen = open;
    window.clearInterval(this.statusTimer);
    window.clearTimeout(this.bulkTimer);
    this.bulkTimer = undefined;
    this.diagUnsub?.();
    this.diagUnsub = undefined;
    if (!open) return;
    const poll = async () => {
      try {
        this.status = await this.api.call<Record<string, unknown>>({ type: "vigie/status" });
      } catch (err) {
        this.diag.error("status", err);
      }
    };
    void poll();
    this.statusTimer = window.setInterval(poll, 5000);
    this.diagUnsub = this.diag.onChange(() => this.requestUpdate()) as unknown as () => void;
  }

  private reportText() {
    const idx = (this.status?.index ?? {}) as Record<string, unknown>;
    return this.diag.report({
      card: VERSION,
      backend: this.sc?.version ?? "?",
      layout: this.split ? "split" : "phone",
      width: this.width,
      language: this.uiLang,
      theme: this.config.theme ?? "netatmo",
      events_loaded: this.events.length,
      filters: encodeFilters(this.filters) || "none",
      index: { phase: idx.phase, progress: idx.progress, files: idx.files_indexed, timings: idx.timings },
      stats: this.status?.stats ?? {},
      watch_mode: this.status?.watch_mode ?? "?",
      backend_errors: this.status?.errors ?? [],
    });
  }

  private async copyReport() {
    const text = this.reportText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // older WebViews: select a textarea and copy
      const ta = document.createElement("textarea");
      ta.value = text;
      this.renderRoot.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    this.showToast(this.t("debug.copied"), undefined, 2500);
  }

  private renderDebug() {
    if (!this.debugOpen) return nothing;
    const d = this.diag;
    const time = (ms: number) => new Date(ms).toISOString().slice(11, 19);
    const idx = (this.status?.index ?? {}) as Record<string, unknown>;
    return html`<aside class="debug" aria-label=${this.t("debug.title")}>
      <div class="dbg-head"><strong>${this.t("debug.title")}</strong>
        <button class="btn" @click=${() => void this.copyReport()}>${icon(I.copy, 18)}${this.t("debug.copy")}</button>
        <button class="iconbtn" aria-label="×" @click=${() => this.setDebug(false)}>${icon(I.close)}</button></div>
      <dl>
        <dt>versions</dt><dd>card ${VERSION} · backend ${this.sc?.version ?? "?"}</dd>
        <dt>layout</dt><dd>${this.split ? "split" : "phone"} · ${this.width}px · ${this.uiLang}</dd>
        <dt>timings</dt><dd>${Object.entries(d.marks).map(([k, v]) => `${k} ${v}ms`).join(" · ")}</dd>
        <dt>index</dt><dd>${idx.phase ?? "?"} ${idx.progress ?? ""}% · ${this.status?.watch_mode ?? ""}</dd>
        <dt>hevc</dt><dd>${d.hevc ?? "—"}</dd>
      </dl>
      <h3>API</h3>
      <ol class="dbg-list">${[...d.calls].reverse().map((c) => html`<li class=${c.ok ? "" : "bad"}>
        ${time(c.at)} ${c.type} ${c.ms}ms ${c.bytes}B ${c.ok ? "" : `ERR ${c.code ?? ""}`}</li>`)}</ol>
      ${d.errors.length ? html`<h3>Errors</h3><ol class="dbg-list">${[...d.errors].reverse().map((e) =>
        html`<li class="bad">${time(e.at)} [${e.where}] ${e.msg}</li>`)}</ol>` : nothing}
      ${d.video.length ? html`<h3>Video</h3><ol class="dbg-list">${[...d.video].reverse().map((v) =>
        html`<li>${time(v.at)} ${v.ev} ${v.detail ?? ""}</li>`)}</ol>` : nothing}
    </aside>`;
  }

  // ------------------------------------------------------------------ lightbox (detail stills)
  @state() private lightbox?: { key: string; i: number };

  private stepLightbox(d: number) {
    const lb = this.lightbox;
    const ev = this.events.find((x) => x.key === lb?.key);
    if (!lb || !ev) return;
    this.lightbox = { ...lb, i: (lb.i + d + ev.thumbs.length) % ev.thumbs.length };
  }

  private canDownload(ev: VgEvent) {
    return ev.has_clip;
  }

  /** The event whose clip a row plays (a moment can hold several cameras' clips). */
  private clipOf(ev: VgEvent): VgEvent {
    return clipMember(ev, this.clipPick.get(ev.key));
  }

  private canDelete() {
    return !!this.sc?.can_delete;
  }

  private openMenu(ev: VgEvent, e: Event) {
    e.stopPropagation();
    const btn = e.currentTarget as HTMLElement;
    const card = this.renderRoot.querySelector(".card")!.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    this.menuOpener = btn;
    this.menuScrollTop = this.feed?.scrollTop ?? 0;
    this.menu = { key: ev.key, top: r.bottom - card.top + 2, right: Math.max(8, card.right - r.right) };
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector<HTMLButtonElement>(".menu button")?.focus());
  }

  private closeMenu() {
    this.menu = undefined;
    this.menuOpener?.focus();
  }

  private askDelete(key: string) {
    this.menu = undefined;
    const days = this.sc?.retention_days ?? 30;
    this.confirm = {
      title: this.t("confirm.title"),
      body: days > 0 ? this.t("confirm.body", { days }) : this.t("confirm.body_never"),
      ok: this.t("delete"),
      danger: true,
      run: () => this.deleteEvent(key),
    };
  }

  /** Deleting a row deletes every camera's event of that moment (each one goes to the trash). */
  private async deleteEvent(key: string) {
    const row = this.events.find((e) => e.key === key);
    const members = row ? membersOf(row) : [];
    const done: VgEvent[] = [];
    let failure: unknown;
    for (const m of members) {
      try {
        await this.api.call({ type: "vigie/delete", key: m.key });
        done.push(m);
      } catch (err) {
        failure = err;
        break;
      }
    }
    if (done.length) {
      const gone = new Set(done.map((m) => m.key));
      this.raw = this.raw.filter((e) => !gone.has(e.key));
      if (this.expanded === key) this.expanded = undefined;
      if (this.selected === key) this.selected = undefined;
    }
    if (failure) {
      this.showToast(this.t(errorKey(failure)));
      return;
    }
    this.showToast(this.t("toast.deleted"), { label: this.t("undo"), run: () => void this.undoDelete(done) });
  }

  private async undoDelete(evs: VgEvent[]) {
    try {
      for (const ev of evs) await this.api.call({ type: "vigie/restore", key: ev.key });
      const fresh = new Map((await this.api.refresh(evs.map((e) => e.key))).events.map((e) => [e.key, e]));
      for (const ev of evs) {
        const x = fresh.get(ev.key) ?? ev;
        if (!this.raw.some((e) => e.key === x.key)) this.insertSorted(x);
      }
      this.showToast(this.t("toast.restored"));
    } catch (err) {
      this.showToast(this.t(errorKey(err)));
    }
  }

  private async runConfirm() {
    const c = this.confirm;
    this.confirm = undefined;
    await c?.run();
  }

  private openTrash() {
    this.menu = undefined;
    this.expanded = undefined;
    this.view = "trash";
  }

  private closeTrash() {
    this.view = "feed";
    if (this.staleFeed) {
      this.staleFeed = false;
      void this.reload();
    }
  }

  private renderMenu() {
    const m = this.menu;
    if (!m) return nothing;
    const ev = this.events.find((e) => e.key === m.key);
    if (!ev) return nothing;
    const t = this.t;
    return html`<div class="menu-catcher" @click=${() => this.closeMenu()}></div>
      <div class="menu" role="menu" style="top:${m.top}px;right:${m.right}px"
          @keydown=${(e: KeyboardEvent) => this.menuKeys(e)}>
        ${this.canDownload(ev) ? html`<button role="menuitem" @click=${() => { this.menu = undefined; void this.download(this.clipOf(ev).key); }}>
          ${icon(I.download)}${t("menu.download")}</button>` : nothing}
        ${this.canDelete() ? html`<button role="menuitem" class="danger" @click=${() => this.askDelete(ev.key)}>
          ${icon(I.delete)}${t("menu.delete")}</button>` : nothing}
      </div>`;
  }

  private menuKeys(e: KeyboardEvent) {
    const items = [...this.renderRoot.querySelectorAll<HTMLButtonElement>(".menu button")];
    const i = items.indexOf((this.renderRoot as ShadowRoot).activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") items[(i + 1) % items.length]?.focus();
    else if (e.key === "ArrowUp") items[(i - 1 + items.length) % items.length]?.focus();
    else if (e.key === "Tab") this.menu = undefined;
    else return;
    e.preventDefault();
  }

  private renderConfirm() {
    const c = this.confirm;
    if (!c) return nothing;
    const t = this.t;
    return html`<div class="scrim" @click=${(e: Event) => { if (e.target === e.currentTarget) this.confirm = undefined; }}>
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="vg-dlg-t" aria-describedby="vg-dlg-b">
        <h2 id="vg-dlg-t">${c.title}</h2>
        <p id="vg-dlg-b">${c.body}</p>
        <div class="row">
          <button class="cancel" @click=${() => { this.confirm = undefined; }}>${t("cancel")}</button>
          <button class=${c.danger ? "danger" : ""} @click=${() => void this.runConfirm()}>${c.ok}</button>
        </div>
      </div></div>`;
  }

  connectedCallback() {
    super.connectedCallback();
    performance.mark("vigie:connected");
    this.diag.mark("connected");
    this.ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w !== this.width) this.width = w;
    });
    this.ro.observe(this);
    for (const e of LOCATION_EVENTS) window.addEventListener(e, this.onLocation);
    if (this.hass && !this.started) void this.start();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    for (const e of LOCATION_EVENTS) window.removeEventListener(e, this.onLocation);
    this.ro?.disconnect();
    this.feedRO?.disconnect();
    this.rowRO?.disconnect();
    this.observedFeed = undefined;
    window.clearInterval(this.statusTimer);
    window.clearTimeout(this.bulkTimer);
    this.bulkTimer = undefined;
    this.diagUnsub?.();
    void this.unsub?.().catch(() => undefined);
    this.unsub = undefined;
    this.started = false;
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("hass") && this.hass && !this.started && this.isConnected) void this.start();
    // desktop: the detail pane always shows something
    if (this.split && this.events.length && !this.events.some((e) => e.key === this.selected)) {
      this.selected = this.events[0].key;
    }
    const theme = this.config.theme ?? "netatmo";
    this.classList.toggle("theme-netatmo", theme === "netatmo");
    this.classList.toggle("theme-ha", theme === "ha");
    this.classList.toggle("light", theme === "ha" && this.hass?.themes?.darkMode === false);
  }

  protected updated(changed: PropertyValues) {
    this.observeFeed();
    if (changed.has("raw") || changed.has("alarms") || changed.has("load")) this.updateRange();
    if (changed.has("expanded")) this.observeExpanded();
    if (!this.diag.marks.first_events && this.events.length && this.renderRoot.querySelector(".ev")) {
      requestAnimationFrame(() => {
        if (this.diag.marks.first_events) return;
        performance.mark("vigie:first_events");
        this.diag.mark("first_events");
      });
    }
  }

  // ------------------------------------------------------------------ data
  private get uiLang(): Lang {
    return pickLang(this.config.language, this.hass?.locale?.language ?? this.hass?.language);
  }

  private get t() {
    return translator(this.uiLang);
  }

  private get tz() {
    return this.sc?.time_zone ?? this.hass?.config?.time_zone ?? "Europe/Paris";
  }

  private get pageSize() {
    return this.config.page_size ?? 40;
  }

  private async start() {
    this.started = true;
    const conn = this.hass?.connection as unknown as EventTarget & { addEventListener?: EventTarget["addEventListener"] };
    conn?.addEventListener?.("disconnected", () => { this.connLost = true; });
    conn?.addEventListener?.("ready", () => { if (this.connLost) { this.connLost = false; void this.reload(); } });
    if (this.config.debug) this.setDebug(true);
    this.homePath = window.location.pathname;
    const link = readEventLink(window.location.hash);
    const df = this.config.default_filters ?? {};
    this.filters = loadFilters({
      hash: link ? "" : window.location.hash, storage: window.localStorage, path: this.storePath,
      syncUrl: this.config.sync_url !== false,
      defaults: { locations: [...(df.locations ?? [])], types: [...(df.types ?? [])] },
    });
    if (link) await this.openLink(link);
    else await this.reload();
  }

  // ------------------------------------------------------------------ links to one event
  private homePath = "";
  private linkSeq = 0;

  /** A notification tapped while the dashboard is already open only changes the address. */
  private onLocation = () => {
    // on its way to another page: that page's own card handles the link
    if (!this.started || window.location.pathname !== this.homePath) return;
    const key = readEventLink(window.location.hash);
    if (key) void this.openLink(key);
  };

  private rowOf(key: string) {
    return this.events.find((r) => membersOf(r).some((m) => m.key === key));
  }

  /** Open and play one event, wherever it is in the feed (`#vigie=e:<key>`, SPEC §6.4). */
  private async openLink(key: string) {
    const seq = ++this.linkSeq;
    // one shot: reloading the page must not open it again
    const rest = writeHash(window.location.hash, { locations: [], types: [] });
    history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}${rest}`);
    this.menu = this.confirm = this.dd = this.lightbox = undefined;
    this.calOpen = false;
    this.view = "feed";
    let ev: VgEvent;
    try {
      ev = await this.api.event(key);
    } catch (err) {
      this.diag.error("link", err);
      if (this.load !== "ready") await this.reload();
      if (this.load === "ready") {
        this.showToast(this.t((err as { code?: string })?.code === "not_found" ? "link.gone" : errorKey(err)));
      }
      return;
    }
    if (!this.rowOf(key)) {
      // hidden by a filter, or further down: show everything, from that day (not saved as a choice)
      this.filters = { locations: [], types: [], ...(ev.day === todayIn(this.tz) ? {} : { day_to: ev.day }) };
      await this.reload();
      for (let i = 0; i < 60 && seq === this.linkSeq && this.load === "ready" && !this.rowOf(key)
           && this.hasMore && this.raw[this.raw.length - 1]?.ts >= ev.ts; i++) {
        if (this.loadingMore) await new Promise((r) => window.setTimeout(r, 50));
        else await this.loadMore();
      }
    }
    // the layout (one or two panes) is known once the card has been measured
    for (let i = 0; i < 20 && !this.width; i++) await new Promise((r) => window.setTimeout(r, 50));
    await this.updateComplete;
    const row = this.rowOf(key);
    if (seq !== this.linkSeq || !row) return;
    const at = this.feedModel().index.get(row.key);
    if (at !== undefined) this.scrollToIndex(at);
    this.updateRange();
    const own = membersOf(row).find((m) => m.key === key)!;
    if (own.has_clip) await this.openClip(row, own);
    else if (own.thumbs.length) this.openThumb(row, own.thumbs[0]);
  }

  /** Load the first page. `soft`: a background refresh that keeps the list on screen and the
   *  open event open (used for "bulk" change notices, e.g. during the first indexing). */
  private async reload(opts: { soft?: boolean } = {}) {
    const gen = ++this.gen;
    const soft = !!opts.soft && this.load === "ready";
    this.loadError = undefined;
    let timer: number | undefined;
    if (!soft) {
      this.load = "loading";
      this.showSkeleton = false;
      timer = window.setTimeout(() => { if (this.load === "loading") this.showSkeleton = true; }, SKELETON_DELAY);
      this.expanded = undefined;
    }
    this.pending = 0;
    // Listen before asking for the list: a recording that lands in between would be in neither.
    // What arrives early waits for the list (applying a change twice is harmless).
    const early: SubMessage[] = [];
    this.early = early;
    void this.resubscribe(gen);
    try {
      const [sc, page] = await Promise.all([this.sc ? Promise.resolve(this.sc) : this.api.config(),
                                            this.api.events(this.filters, this.pageSize)]);
      if (gen !== this.gen) return;
      this.sc = sc;
      this.raw = page.events;
      this.alarms = page.alarms ?? [];
      if (soft && this.expanded && !this.events.some((e) => e.key === this.expanded)) this.expanded = undefined;
      this.cursor = page.next_cursor;
      this.hasMore = page.has_more;
      this.load = "ready";
      this.diag.mark("first_page");
      this.early = undefined;
      for (const m of early) this.onPush(m);
    } catch (err) {
      if (gen !== this.gen) return;
      const e = err as { code?: string };
      this.loadError = e?.code === "unknown_command" ? "error.integration_missing" : errorKey(err);
      this.load = "error";
      this.diag.error("load", err);
    } finally {
      window.clearTimeout(timer);
    }
  }

  private async loadMore() {
    if (!this.hasMore || this.loadingMore || this.load !== "ready") return;
    this.loadingMore = true;
    const gen = this.gen;
    try {
      const page = await this.api.events(this.filters, this.pageSize, this.cursor);
      if (gen !== this.gen) return;
      const known = new Set(this.raw.map((e) => e.key));
      this.raw = [...this.raw, ...page.events.filter((e) => !known.has(e.key))];
      if (page.alarms?.length) {
        const had = new Set(this.alarms.map((a) => a.id));
        this.alarms = [...this.alarms, ...page.alarms.filter((a) => !had.has(a.id))];
      }
      this.cursor = page.next_cursor ?? this.cursor;
      this.hasMore = page.has_more;
    } catch (err) {
      this.diag.error("load_more", err);
    } finally {
      this.loadingMore = false;
    }
  }

  private early?: SubMessage[];

  private async resubscribe(gen: number) {
    const old = this.unsub;
    this.unsub = undefined;
    void old?.().catch(() => undefined);
    try {
      const unsub = await this.api.subscribe(this.filters, (m) => {
        if (gen !== this.gen) return; // a newer list (other filters) has its own subscription
        if (this.early) this.early.push(m);
        else this.onPush(m);
      });
      if (gen === this.gen) this.unsub = unsub;
      else void unsub().catch(() => undefined);
    } catch (err) {
      this.diag.error("subscribe", err);
    }
  }

  private onPush(m: SubMessage) {
    if (m.kind === "index") {
      if (this.sc) this.sc = { ...this.sc, index: { phase: m.phase ?? "", progress: m.progress ?? 0 } };
      return;
    }
    if (m.kind === "bulk") {
      // Many changes at once (first indexing, a big delivery). Never pull the list from under
      // the user: while they're watching or acting, just announce. Otherwise refresh softly,
      // at most every 5 s (indexing sends one notice per batch).
      if (this.scrolled || this.filters.day_to || this.expanded || this.menu || this.confirm
          || this.lightbox || (this.split && this.player()?.isPlaying)) {
        this.pending += 1;
        return;
      }
      if (this.bulkTimer === undefined) {
        const wait = Math.max(0, BULK_MIN_GAP - (Date.now() - this.lastBulk));
        this.bulkTimer = window.setTimeout(() => {
          this.bulkTimer = undefined;
          this.lastBulk = Date.now();
          void this.reload({ soft: true });
        }, wait);
      }
      return;
    }
    if (m.kind === "alarm") {
      const al = m.alarm;
      if (!al || this.alarms.some((a) => a.id === al.id)) return;
      if (this.scrolled || this.filters.day_to) {
        this.pending += 1;
        return;
      }
      this.alarms = [al, ...this.alarms].sort((a, b) => b.ts - a.ts || b.id - a.id);
      this.markFresh(`a-${al.id}`);
      return;
    }
    if (m.kind === "removed" && m.key) {
      this.raw = this.raw.filter((e) => e.key !== m.key);
      if (this.expanded && !this.events.some((e) => e.key === this.expanded)) this.expanded = undefined;
      return;
    }
    const ev = m.event;
    if (!ev) return;
    const i = this.raw.findIndex((e) => e.key === ev.key);
    if (i >= 0) {
      const next = [...this.raw];
      next[i] = ev;
      this.raw = next;
      return;
    }
    if (m.kind !== "added" || this.filters.day_to) {
      if (m.kind === "added") this.pending += 1;
      return;
    }
    if (this.scrolled) {
      this.pending += 1;
      return;
    }
    this.insertSorted(ev);
    this.markFresh(ev.key);
  }

  /** Highlight a row that has just arrived, for a moment. */
  private markFresh(id: string) {
    this.fresh = new Set([...this.fresh, id]);
    window.setTimeout(() => {
      const f = new Set(this.fresh);
      f.delete(id);
      this.fresh = f;
    }, 1700);
  }

  private insertSorted(ev: VgEvent) {
    const next = [...this.raw];
    let i = 0;
    while (i < next.length && next[i].ts > ev.ts) i++;
    next.splice(i, 0, ev);
    this.raw = next;
  }

  private showPending() {
    this.pending = 0;
    this.scrollToIndex(0, "start");
    void this.reload();
  }

  // ------------------------------------------------------------------ derived
  private get feed(): HTMLElement | null {
    return this.renderRoot.querySelector(".feed");
  }

  private get split(): boolean {
    const l = this.config.layout ?? "auto";
    return l === "split" || (l === "auto" && this.width >= SPLIT_MIN);
  }

  private memo?: {
    events: VgEvent[]; alarms: AlarmEntry[]; expanded?: string; measured: number; split: boolean;
    items: FeedItem[]; lastOfDay: Set<string>; firstOfDay: Set<string>; offsets: Float64Array;
    index: Map<string, number>; evPos: Map<string, number>;
  };
  private expandedH = 0; // measured height of the expanded row (0 = not measured yet)
  private measuredVersion = 0;

  private rowHeight(it: FeedItem): number {
    if (it.kind === "day") return H_DAY;
    if (it.kind === "alarm") return H_EVENT_BARE;
    if (!this.split && it.ev.key === this.expanded) return this.expandedH || 560;
    return (it.ev.thumbs.length ? H_EVENT : H_EVENT_BARE) + (it.ev.description ? H_DESC : 0);
  }

  /** Day headers + events + exact offsets; rebuilt only when inputs change (O(n)). */
  private feedModel() {
    const m = this.memo;
    if (m && m.events === this.events && m.alarms === this.alarms && m.expanded === this.expanded
        && m.measured === this.measuredVersion && m.split === this.split) return m;
    const items: FeedItem[] = [];
    const lastOfDay = new Set<string>();
    const firstOfDay = new Set<string>();
    let day = "";
    let prev = "";
    const push = (d: string, it: FeedItem) => {
      if (d !== day) {
        if (prev) lastOfDay.add(prev);
        firstOfDay.add(it.id);
        day = d;
        items.push({ kind: "day", id: `d-${day}`, day });
      }
      items.push(it);
      prev = it.id;
    };
    const al = this.alarms;
    let a = 0;
    const alarmsFrom = (ts: number) => {
      for (; a < al.length && al[a].ts >= ts; a++) push(al[a].day, { kind: "alarm", id: `a-${al[a].id}`, al: al[a] });
    };
    for (const ev of this.events) {
      alarmsFrom(ev.ts);
      push(ev.day, { kind: "event", id: `e-${ev.key}`, ev });
    }
    alarmsFrom(-Infinity);
    if (prev) lastOfDay.add(prev);
    const offsets = buildOffsets(items.map((it) => this.rowHeight(it)));
    const index = new Map<string, number>();
    const evPos = new Map<string, number>();
    items.forEach((it, i) => { if (it.kind === "event") { index.set(it.ev.key, i); evPos.set(it.ev.key, evPos.size + 1); } });
    this.memo = { events: this.events, alarms: this.alarms, expanded: this.expanded, measured: this.measuredVersion,
                  split: this.split, items, lastOfDay, firstOfDay, offsets, index, evPos };
    return this.memo;
  }

  // ------------------------------------------------------------------ windowing
  @state() private range = { first: 0, last: 12 };
  private viewH = 800;
  private rafPending = false;
  private feedRO?: ResizeObserver;
  private rowRO?: ResizeObserver;

  private onScroll = () => {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      this.updateRange();
    });
  };

  /** One scrollTop read per frame, before any DOM write of the frame: no layout thrash. */
  private updateRange() {
    const feed = this.feed;
    if (!feed) return;
    const top = feed.scrollTop;
    // the menu is anchored to a row: close it once the feed has really moved
    if (this.menu && Math.abs(top - this.menuScrollTop) > 24) this.menu = undefined;
    const { items, offsets } = this.feedModel();
    // No overscan before the first scroll: only rows on screen load their thumbnails, which saves
    // mobile data on every opening (P7). Once the feed moves, render ahead for smooth scrolling.
    if (top > 0) this.everScrolled = true;
    const r = visibleRange(offsets, top, this.viewH, this.everScrolled ? OVERSCAN : 0);
    if (r.first !== this.range.first || r.last !== this.range.last) this.range = r;
    const s = top > 4;
    if (s !== this.scrolled) this.scrolled = s;
    if (!s && this.pending) this.showPending();
    const at = items[indexAt(offsets, top + 1)];
    if (at) {
      const d = at.kind === "day" ? at.day : at.kind === "alarm" ? at.al.day : at.ev.day;
      if (d !== this.topDay) this.topDay = d;
    }
    if (r.last >= items.length - 8) void this.loadMore();
    const first = indexAt(offsets, top);
    const last = indexAt(offsets, top + this.viewH);
    const visible: VgEvent[] = [];
    for (let i = first; i <= last; i++) {
      const x = items[i];
      if (x?.kind === "event") visible.push(x.ev);
    }
    void this.refreshThumbs(visible);
  }

  /** Scroll so that row i is visible (keyboard, calendar, live insert). */
  private scrollToIndex(i: number, align: "start" | "nearest" = "nearest") {
    const feed = this.feed;
    if (!feed) return;
    const { offsets } = this.feedModel();
    const top = offsets[i];
    const bottom = offsets[i + 1];
    if (align === "start" || top < feed.scrollTop) feed.scrollTop = top;
    else if (bottom > feed.scrollTop + this.viewH) feed.scrollTop = bottom - this.viewH;
  }

  private observeFeed() {
    const feed = this.feed;
    if (!feed || feed === this.observedFeed) return;
    this.observedFeed = feed;
    this.feedRO?.disconnect();
    this.feedRO = new ResizeObserver((e) => {
      this.viewH = Math.round(e[0].contentRect.height) || this.viewH;
      this.updateRange();
    });
    this.feedRO.observe(feed);
  }
  private observedFeed?: HTMLElement;

  /** Measure the expanded row (the only row whose height isn't known in advance). */
  private observeExpanded() {
    this.rowRO?.disconnect();
    if (!this.expanded || this.split) return;
    const el = this.renderRoot.querySelector<HTMLElement>(`.slot[data-key="${this.expanded}"] > .ev`);
    if (!el) return;
    this.rowRO = new ResizeObserver(() => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h && Math.abs(h - this.expandedH) > 1) {
        this.expandedH = h;
        this.measuredVersion++;
        this.requestUpdate();
      }
    });
    this.rowRO.observe(el);
  }

  private refreshing = false;

  /** Signed thumbnail links expire: refresh the visible ones a few minutes before. */
  private async refreshThumbs(visible: VgEvent[]) {
    const soon = Date.now() / 1000 + 300;
    const keys = visible.filter((e) => e.thumbs.length && e.thumbs_exp < soon)
      .flatMap((e) => membersOf(e).map((m) => m.key));
    if (!keys.length || this.refreshing) return;
    this.refreshing = true;
    try {
      const page = await this.api.refresh(keys.slice(0, 200));
      const fresh = new Map(page.events.map((e) => [e.key, e]));
      this.raw = this.raw.map((e) => fresh.get(e.key) ?? e);
    } catch (err) {
      this.diag.error("refresh_thumbs", err);
    } finally {
      this.refreshing = false;
    }
  }

  private locName(key: string) {
    return this.sc?.locations.find((l) => l.key === key)?.name ?? key;
  }

  private thumbSrc(src: string, w = THUMB_W) {
    return `${src}${src.includes("?") ? "&" : "?"}width=${w}`;
  }

  // ------------------------------------------------------------------ interactions
  private toggle(ev: VgEvent) {
    if (this.split) {
      this.selected = ev.key;
      return;
    }
    this.expandedH = 0;
    this.expanded = this.expanded === ev.key ? undefined : ev.key;
  }

  /** A tap on a picture plays its video, in the feed and in the detail pane (user, 2026-12-22:
   *  never the picture full size). Only a row without any video shows the picture itself. */
  private openThumb(row: VgEvent, th: Thumb) {
    const clip = clipForThumb(row, th);
    if (clip) {
      void this.openClip(row, clip);
      return;
    }
    this.selected = row.key;
    this.lightbox = { key: row.key, i: row.thumbs.indexOf(th) };
  }

  private async openClip(row: VgEvent, clip: VgEvent) {
    this.selected = row.key;
    this.clipPick = new Map(this.clipPick).set(row.key, clip.key);
    if (!this.split && this.expanded !== row.key) {
      this.expandedH = 0;
      this.expanded = row.key;
      // an open row above just closed: this one moved up, maybe out of the rendered window
      const top = this.rowTop(row.key);
      if (this.feed && top !== undefined && top < this.feed.scrollTop) {
        this.feed.scrollTop = top;
        this.updateRange();
      }
    }
    await this.updateComplete;
    const p = this.player();
    await p?.updateComplete; // its own reset for a new clip runs first
    if (p?.ev.key !== clip.key) return; // another one was opened meanwhile
    void p.restart();
    if (!this.split) this.showWholeRow(row.key);
  }

  private rowTop(key: string): number | undefined {
    const { index, offsets } = this.feedModel();
    const i = index.get(key);
    return i === undefined ? undefined : offsets[i];
  }

  /** Scroll just enough to see the whole open row; if it's taller than the feed, its top. */
  private showWholeRow(key: string) {
    const feed = this.feed;
    const top = this.rowTop(key);
    const el = this.renderRoot.querySelector<HTMLElement>(`.slot[data-key="${key}"] > .ev`);
    if (!feed || !el || top === undefined) return;
    const need = Math.min(top, top + el.offsetHeight - this.viewH);
    if (need > feed.scrollTop) feed.scrollTop = need;
  }

  // ------------------------------------------------------------------ filters (SPEC §6.4)
  private get storePath() {
    return window.location.pathname;
  }

  private setFilters(f: Filters) {
    this.filters = f;
    saveFilters(f, { storage: window.localStorage, path: this.storePath });
    if (this.config.sync_url !== false) {
      const h = writeHash(window.location.hash, f);
      history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}${h}`);
    }
    this.feed?.scrollTo({ top: 0 });
    void this.reload();
  }

  private toggleLocation(key: string) {
    if (this.longPressed) return;
    const l = this.filters.locations;
    this.setFilters({ ...this.filters, locations: l.includes(key) ? l.filter((x) => x !== key) : [...l, key] });
  }

  private toggleType(key: TypeKey) {
    if (this.longPressed) return;
    const l = this.filters.types;
    this.setFilters({ ...this.filters, types: l.includes(key) ? l.filter((x) => x !== key) : [...l, key] });
  }

  /** "Seulement": right-click or long-press keeps only this chip. */
  private only(kind: "location" | "type", key: string, e?: Event) {
    e?.preventDefault();
    if (kind === "location") this.setFilters({ ...this.filters, locations: [key] });
    else this.setFilters({ ...this.filters, types: [key as TypeKey] });
    this.showToast(`${this.t("filters.only")} : ${kind === "location" ? this.locName(key) : this.t(`type.${key}`)}`, undefined, 2500);
  }

  private longPressTimer?: number;
  private longPressed = false;

  private pressStart(kind: "location" | "type", key: string, e: PointerEvent) {
    if (e.pointerType === "mouse") return; // mouse users have the right-click
    this.longPressed = false;
    window.clearTimeout(this.longPressTimer);
    this.longPressTimer = window.setTimeout(() => {
      this.longPressed = true;
      this.only(kind, key);
      window.setTimeout(() => { this.longPressed = false; }, 400);
    }, 550);
  }

  private pressEnd() {
    window.clearTimeout(this.longPressTimer);
  }

  private resetFilters() {
    this.setFilters({ locations: [], types: [] });
  }

  @state() private calOpen = false;

  private pickDay(day: string) {
    this.calOpen = false;
    this.setFilters({ ...this.filters, day_to: day });
  }

  private backToLatest() {
    this.setFilters({ ...this.filters, day_to: undefined });
  }

  // ------------------------------------------------------------------ render
  protected render() {
    const t = this.t;
    const today = todayIn(this.tz);
    const title = this.scrolled && this.topDay
      ? dayLabel(this.topDay, today, this.uiLang, t)
      : this.config.title ?? t("title");
    const height = this.config.height ?? (this.isPanel ? "calc(100dvh - var(--header-height, 56px))" : "80vh");
    return html`
      <ha-card class="card ${this.split ? "split" : ""}" style="--vg-height:${height}" role="region" aria-label=${this.config.title ?? t("title")}>
        <div class="header ${this.showTitle ? "" : "notitle"}">
          ${this.view === "trash"
            ? html`<div class="titlebar">
                <button class="iconbtn" aria-label=${t("back")} @click=${this.closeTrash}>${icon(I.chevronLeft)}</button>
                <h1>${t("trash.title")}</h1></div>`
            : this.showTitle
              ? html`<div class="titlebar"><h1 @click=${this.onTitleTap}>${title}</h1>${this.renderTools()}</div>`
              : nothing}
          ${this.view === "feed"
            ? html`${this.showTitle ? this.renderFilters()
                : html`<div class="filterbar">${this.renderFilters()}${this.renderTools()}</div>`}
                ${this.renderDaybar()}`
            : html`<div style="height:12px"></div>`}
          <div class="divider"></div>
        </div>
        ${this.renderBanner()}
        <div class="body">
          ${this.view === "trash"
            ? html`<vigie-trash class="feed" .api=${this.api} .sc=${this.sc} .t=${t} .lang=${this.uiLang}></vigie-trash>`
            : html`${this.renderFeed(today)}${this.split ? this.renderDetail() : nothing}`}
        </div>
        ${this.calOpen && this.sc
          ? html`<div class="menu-catcher" @click=${() => { this.calOpen = false; }}></div>
              <div class="calsheet" role="dialog" aria-label=${t("calendar")}>
                <vigie-calendar .api=${this.api} .filters=${{ ...this.filters, day_to: undefined }} .t=${t}
                  tz=${this.tz} lang=${this.uiLang} selected=${this.filters.day_to ?? nothing}
                  @vg-day=${(e: CustomEvent) => this.pickDay(e.detail.day)}></vigie-calendar></div>`
          : nothing}
        ${this.dd && this.useMenus && this.view === "feed" ? html`<div class="menu-catcher" @click=${() => this.closeDropdown()}></div>` : nothing}
        ${this.renderMenu()}
        ${this.renderDebug()}
        ${this.renderLightbox()}
        ${this.renderConfirm()}
        ${this.toast
          ? html`<div class="toast" role="status">${this.toast.msg}
              ${this.toast.action ? html`<button @click=${() => { const a = this.toast?.action; this.toast = undefined; a?.run(); }}>
                ${this.toast.action.label}</button>` : nothing}</div>`
          : nothing}
        ${this.pending && this.load === "ready"
          ? html`<button class="pill" @click=${this.showPending}>
              ${this.pending === 1 ? t("new_event") : t("new_events", { n: this.pending })}</button>`
          : nothing}
      </ha-card>`;
  }

  /** The title is off by default (show_title): the card usually has its own page, whose
   *  toolbar already names it, so the calendar and trash buttons join the filter bar. */
  private get showTitle(): boolean {
    return this.config.show_title === true;
  }

  private renderTools() {
    const t = this.t;
    return html`<div class="tools">
      <button class="iconbtn" aria-label=${t("calendar")} title=${t("calendar")} aria-expanded=${this.calOpen}
        @click=${() => { this.calOpen = !this.calOpen; }}>${icon(I.calendar)}</button>
      ${this.canDelete() ? html`<button class="iconbtn" aria-label=${t("trash.open")} title=${t("trash.open")}
        @click=${this.openTrash}>${icon(I.delete)}</button>` : nothing}</div>`;
  }

  /** A mouse wheel scrolls the chip row sideways when it overflows (no swipe on a computer). */
  private onChipsWheel = (e: WheelEvent) => {
    const row = e.currentTarget as HTMLElement;
    if (row.scrollWidth <= row.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const max = row.scrollWidth - row.clientWidth;
    const next = Math.max(0, Math.min(max, row.scrollLeft + e.deltaY));
    if (next === row.scrollLeft) return; // at an end: let the page scroll
    row.scrollLeft = next;
    e.preventDefault();
  };

  /** The locations and types the filters offer (an empty list in the editor means "all"). */
  private offered() {
    const locs = (this.sc?.locations ?? []).filter((l) => !this.config.locations?.length || this.config.locations.includes(l.key));
    let types = (this.config.types?.length ? this.config.types : TYPE_KEYS) as TypeKey[];
    if (this.config.show_motion === false) types = types.filter((x) => x !== "motion");
    if (!this.sc?.alarm) types = types.filter((x) => x !== "alarm");
    return { locs, types };
  }

  /** Dropdowns or chips (filter_style). Auto: chips on two panes, where every chip fits without
   *  scrolling; two dropdowns (cameras, detections) on one column, where chips had to scroll (user). */
  private get useMenus(): boolean {
    const s = this.config.filter_style ?? "auto";
    return s === "menus" || (s === "auto" && !this.split);
  }

  private renderFilters() {
    return this.useMenus ? this.renderMenus() : this.renderChips();
  }

  // ------------------------------------------------------------------ filter dropdowns
  @state() private dd?: "loc" | "type";
  private ddOpener?: HTMLElement;

  private openDropdown(which: "loc" | "type", e: Event) {
    if (this.dd === which) { this.closeDropdown(); return; }
    this.ddOpener = e.currentTarget as HTMLElement;
    this.dd = which;
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(".ddpanel button")?.focus());
  }

  private closeDropdown(refocus = false) {
    this.dd = undefined;
    if (refocus) this.ddOpener?.focus();
  }

  /** Arrow keys move between the list's rows; Tab leaves (and closes) it. */
  private onDropdownKey = (e: KeyboardEvent) => {
    const items = [...this.renderRoot.querySelectorAll<HTMLElement>(".ddpanel button")];
    const i = items.indexOf(e.composedPath()[0] as HTMLElement);
    let next = -1;
    if (e.key === "ArrowDown") next = Math.min(items.length - 1, i + 1);
    else if (e.key === "ArrowUp") next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    else if (e.key === "Tab") { this.closeDropdown(); return; }
    else return;
    items[next]?.focus();
    e.preventDefault();
    e.stopPropagation();
  };

  /** "Garage", "Garage +2", or the category's name when nothing is picked (= all). */
  private ddLabel(picked: string[], name: (k: string) => string, none: string) {
    if (!picked.length) return none;
    return picked.length === 1 ? name(picked[0]) : `${name(picked[0])} +${picked.length - 1}`;
  }

  private renderMenus() {
    const t = this.t;
    const f = this.filters;
    const typ = (f.types.length === 1 ? f.types[0] : undefined) as TypeKey | undefined;
    // label + chevron only: with icons, "Détections" didn't fit beside the calendar on a phone
    return html`<div class="dropdowns" role="toolbar" aria-label=${t("filters.label")}>
      <button class="dd ${f.locations.length ? "on" : ""}" aria-haspopup="menu" aria-expanded=${this.dd === "loc"}
        aria-label="${t("filters.cameras")} : ${this.ddLabel(f.locations, (k) => this.locName(k), t("filters.all_cameras"))}"
        @click=${(e: Event) => this.openDropdown("loc", e)}>
        <span>${this.ddLabel(f.locations, (k) => this.locName(k), t("filters.cameras"))}</span>
        ${icon(I.chevronDown, 18)}</button>
      <button class="dd ${f.types.length ? "on" : ""} ${typ ? `t-${typ}` : ""}" aria-haspopup="menu" aria-expanded=${this.dd === "type"}
        aria-label="${t("filters.types")} : ${this.ddLabel(f.types, (k) => t(`type.${k}`), t("filters.all_types"))}"
        @click=${(e: Event) => this.openDropdown("type", e)}>
        <span>${this.ddLabel(f.types, (k) => t(`type.${k}`), t("filters.types"))}</span>
        ${icon(I.chevronDown, 18)}</button>
      ${this.renderDropdown()}
    </div>`;
  }

  /** The open list: several can be ticked; changes apply at once, the list stays open. */
  private renderDropdown() {
    if (!this.dd || !this.sc || this.view !== "feed") return nothing;
    const t = this.t;
    const { locs, types } = this.offered();
    const row = (checked: boolean, cls: string, ic: unknown, label: string, run: () => void) =>
      html`<button role="menuitemcheckbox" aria-checked=${checked} class=${cls} @click=${run}>
        <span class="ddi">${ic}</span><span class="ddl">${label}</span>
        <span class="ddc">${checked ? icon(I.check, 20) : nothing}</span></button>`;
    const isLoc = this.dd === "loc";
    const picked = isLoc ? this.filters.locations : this.filters.types;
    return html`<div class="ddpanel" role="menu" aria-label=${t(isLoc ? "filters.cameras" : "filters.types")} @keydown=${this.onDropdownKey}>
        ${row(!picked.length, "all", icon(isLoc ? I.cctv : I.eye, 20), t(isLoc ? "filters.all_cameras" : "filters.all_types"),
          () => this.setFilters(isLoc ? { ...this.filters, locations: [] } : { ...this.filters, types: [] }))}
        ${isLoc
          ? locs.map((l) => row(picked.includes(l.key), "loc", namedIcon(l.icon, 20), l.name, () => this.toggleLocation(l.key)))
          : types.map((k) => row(picked.includes(k), `t-${k}`, icon(TYPE_ICON[k], 20), t(`type.${k}`), () => this.toggleType(k)))}
      </div>`;
  }

  private renderChips() {
    if (!this.sc) return html`<div class="chips"></div>`;
    const t = this.t;
    const { locs, types } = this.offered();
    return html`<div class="chips" role="toolbar" aria-label=${t("filters.label")} @wheel=${this.onChipsWheel}>
      ${locs.map((l) => html`<button class="chip loc" aria-pressed=${this.filters.locations.includes(l.key)}
          @click=${() => this.toggleLocation(l.key)} @contextmenu=${(e: Event) => this.only("location", l.key, e)}
          @pointerdown=${(e: PointerEvent) => this.pressStart("location", l.key, e)}
          @pointerup=${this.pressEnd} @pointerleave=${this.pressEnd}>${namedIcon(l.icon, 18)}${l.name}</button>`)}
      <span class="chipsep"></span>
      ${types.map((k) => html`<button class="chip t-${k}" aria-pressed=${this.filters.types.includes(k)}
          @click=${() => this.toggleType(k)} @contextmenu=${(e: Event) => this.only("type", k, e)}
          @pointerdown=${(e: PointerEvent) => this.pressStart("type", k, e)}
          @pointerup=${this.pressEnd} @pointerleave=${this.pressEnd}>${icon(TYPE_ICON[k], 18)}${t(`type.${k}`)}</button>`)}
    </div>`;
  }

  private renderDaybar() {
    const t = this.t;
    return html`${this.filters.day_to
      ? html`<div class="daybar"><span>${dayLabel(this.filters.day_to, todayIn(this.tz), this.uiLang, t)}
            ${this.load === "ready" && this.feedModel().items[0]?.id !== `d-${this.filters.day_to}`
              ? html`<span class="daynote">${t("empty.day.title")}</span>` : nothing}</span>
          <button class="btn" @click=${this.backToLatest}>${icon(I.chevronUp, 20)}${t("newer")}</button></div>`
      : nothing}`;
  }

  private renderBanner() {
    const t = this.t;
    if (this.connLost) {
      return html`<div class="banner warn" role="status">${icon(I.alert, 20)}${t("error.connection")}</div>`;
    }
    const idx = this.sc?.index;
    if (idx && idx.phase === "scanning") {
      return html`<div class="banner" role="status"><span>${t("indexing", { p: idx.progress })}</span>
        <div class="bar"><div style="width:${idx.progress}%"></div></div></div>`;
    }
    return nothing;
  }

  private renderFeed(today: string) {
    const t = this.t;
    if (this.load === "error") {
      return html`<div class="feed"><div class="error-card" role="alert">${icon(I.alert, 24)}
        <div><div class="etitle">${t(this.loadError === "error.integration_missing" ? "error.integration_missing" : "error.load")}</div>
        ${this.loadError && this.loadError !== "error.integration_missing"
          ? html`<div class="esub">${t(this.loadError)}</div>` : nothing}
        <button class="btn" style="margin-top:14px" @click=${() => this.reload()}>${icon(I.refresh, 20)}${t("retry")}</button>
        </div></div></div>`;
    }
    if (this.load !== "ready") {
      return html`<div class="feed" aria-busy="true">${this.showSkeleton ? this.renderSkeleton() : nothing}</div>`;
    }
    if (!this.events.length && !this.alarms.length) {
      const filtered = this.filters.locations.length || this.filters.types.length;
      return html`<div class="feed"><div class="state"><div class="spine"></div>
        ${filtered
          ? html`<h2>${t("empty.filters.title")}</h2>
                 <button class="btn" @click=${this.resetFilters}>${t("filters.reset")}</button>`
          : html`<h2>${t("empty.none.title")}</h2><p>${t("empty.none.body")}</p>`}
      </div></div>`;
    }
    const { items, lastOfDay, firstOfDay, offsets } = this.feedModel();
    const first = Math.min(this.range.first, items.length - 1);
    const last = Math.min(this.range.last, items.length - 1);
    const win = first <= last ? items.slice(first, last + 1) : [];
    return html`<div class="feed" role="region" aria-label=${t("feed.label")} aria-busy=${this.loadingMore} @scroll=${this.onScroll}>
      <div class="spacer" style="height:${offsets[items.length]}px">
        ${repeat(win, (it) => it.id, (it, j) => html`<div class="slot"
            style="transform:translateY(${offsets[first + j]}px)" data-key=${it.kind === "event" ? it.ev.key : nothing}>
          ${it.kind === "day"
            ? html`<div class="dayhead" role="heading" aria-level="2"
                @click=${this.showTitle ? nothing : this.onTitleTap}>${dayLabel(it.day, today, this.uiLang, t)}</div>`
            : it.kind === "alarm"
              ? this.renderAlarm(it.al, lastOfDay.has(it.id), firstOfDay.has(it.id))
              : this.renderEvent(it.ev, lastOfDay.has(it.id), firstOfDay.has(it.id))}</div>`)}
      </div>
    </div>`;
  }

  private renderSkeleton() {
    return html`${[0, 1, 2, 3].map(() => html`<div class="ev skeleton shimmer" aria-hidden="true">
      <div class="badges"><span class="badge"></span></div>
      <div class="head"><div class="titles"><div class="bone" style="width:120px"></div>
        <div class="bone" style="width:160px;margin-top:10px"></div></div></div>
      <div class="thumbs"><div class="thumb"></div></div></div>`)}`;
  }

  /** "Alarme activée (nuit)", "22:31 • Maison • Paul": information only, nothing to open. */
  private renderAlarm(al: AlarmEntry, last: boolean, first: boolean): TemplateResult {
    const look = alarmLook(al.state);
    const title = this.t(`alarm.${al.state}`);
    const sub = [al.time, al.name, al.who].filter(Boolean).join(" • ");
    return html`<div class="ev bare alarm ${look.cls} ${last ? "last" : ""} ${first ? "first" : ""} ${this.fresh.has(`a-${al.id}`) ? "fresh" : ""}"
        role="article" aria-label="${title}, ${dayLabel(al.day, todayIn(this.tz), this.uiLang, this.t)}, ${sub}">
      <div class="spine-head"></div>
      <div class="spine" style="--spine-top:37px"></div>
      <div class="badges"><span class="badge ${look.cls}">${icon(look.icon, 19)}</span></div>
      <div class="head"><div class="titles"><p class="etitle">${title}</p><div class="esub">${sub}</div></div></div>
    </div>`;
  }

  /** The AI's sentence, marked as such: it can be wrong. */
  private renderDesc(text: string | undefined) {
    if (!text) return nothing;
    const label = this.t("desc.ai");
    return html`<p class="desc"><span role="img" aria-label=${label} title=${label}>${icon(I.ai, 14)}</span>${text}</p>`;
  }

  private renderEvent(ev: VgEvent, last: boolean, first = false): TemplateResult {
    const t = this.t;
    const expanded = !this.split && this.expanded === ev.key;
    const selected = this.split && this.selected === ev.key;
    const n = ev.types.length;
    const spineTop = 33 + (n - 1) * 21 + 4;
    const title = eventTitle(ev.types, t);
    // roving tabindex: one row is in the Tab order (the selected one, else the first)
    const tabbable = (this.selected ?? this.events[0]?.key) === ev.key;
    const pos = this.feedModel().evPos.get(ev.key) ?? 0;
    return html`<div class="ev ${expanded ? "expanded" : ""} ${selected ? "selected" : ""} ${ev.thumbs.length ? "" : "bare"} ${ev.description ? "hasdesc" : ""}
        ${this.menu?.key === ev.key ? "menuopen" : ""}
        ${last ? "last" : ""} ${first ? "first" : ""} ${membersOf(ev).some((m) => this.fresh.has(m.key)) ? "fresh" : ""}"
        role="article" tabindex=${tabbable ? 0 : -1} aria-posinset=${pos} aria-setsize=${this.hasMore ? -1 : this.events.length}
        aria-label="${title}, ${dayLabel(ev.day, todayIn(this.tz), this.uiLang, t)}, ${ev.time}, ${this.locText(ev)}"
        @focus=${(e: FocusEvent) => { if (e.target === e.currentTarget && this.selected !== ev.key) this.selected = ev.key; }}
        data-key=${ev.key}>
      <div class="spine-head"></div>
      <div class="spine" style="--spine-top:${spineTop}px"></div>
      <div class="badges">${ev.types.map((k) => html`<span class="badge t-${k}">${icon(TYPE_ICON[k], 19)}</span>`)}</div>
      <div class="head">
        <div class="titles" @click=${() => this.toggle(ev)}>
          <p class="etitle">${title}</p>
          <div class="esub">${ev.time} • ${this.locText(ev)}</div>
        </div>
        <div class="actions">
          ${!this.split && ev.has_clip
            ? html`<button class="iconbtn chev" aria-expanded=${expanded} aria-label=${t(expanded ? "collapse" : "expand")}
                @click=${() => this.toggle(ev)}>${icon(expanded ? I.chevronUp : I.chevronDown)}</button>`
            : nothing}
          ${this.canDownload(ev) || this.canDelete()
            ? html`<button class="iconbtn" aria-label=${t("more")} aria-haspopup="menu"
                aria-expanded=${this.menu?.key === ev.key} @click=${(e: Event) => this.openMenu(ev, e)}>${icon(I.dots)}</button>`
            : nothing}
        </div>
      </div>
      ${this.renderDesc(expanded ? this.clipOf(ev).description ?? ev.description : ev.description)}
      ${expanded ? html`<div class="player-wrap">${this.renderPlayer(ev, false)}</div>` : nothing}
      ${this.renderThumbs(ev)}
      ${expanded ? html`<div class="spine-tail"></div>` : nothing}
    </div>`;
  }

  private renderPlayer(row: VgEvent, autoplay: boolean, posterW = 640) {
    if (!row.has_clip) return html`<div class="placeholder" style="height:120px">${this.t("no_video")}</div>`;
    const ev = this.clipOf(row);
    const poster = ev.thumbs[0] ? this.thumbSrc(ev.thumbs[0].src, posterW) : "";
    return html`${this.renderCamSwitch(row, ev)}<vigie-player .ev=${ev} .api=${this.api} .diag=${this.diag} .t=${this.t}
      poster=${poster} ?autoplay=${autoplay} autoplayDelay="350"></vigie-player>`;
  }

  /** A moment with clips from several cameras: one button per clip, the playing one pressed. */
  private renderCamSwitch(row: VgEvent, playing: VgEvent) {
    const clips = membersOf(row).filter((m) => m.has_clip);
    if (clips.length < 2) return nothing;
    const loc = (key: string) => this.sc?.locations.find((l) => l.key === key);
    // the same camera twice in a moment: tell its clips apart by time
    const twice = new Set(clips.map((c) => c.location)).size < clips.length;
    return html`<div class="camsw" role="group" aria-label=${this.t("filters.cameras")}>${clips.map((c) => html`
      <button class="chip loc" aria-pressed=${c.key === playing.key}
        @click=${() => { this.clipPick = new Map(this.clipPick).set(row.key, c.key); }}>
        ${namedIcon(loc(c.location)?.icon, 18)}${this.locName(c.location)}${twice ? html` <span class="camt">${c.time}</span>` : nothing}
      </button>`)}</div>`;
  }

  /** "Garage" or, for a moment seen by several cameras, "Garage, Entrée". */
  private locText(ev: VgEvent) {
    return (ev.locations ?? [ev.location]).map((k) => this.locName(k)).join(", ");
  }

  private async download(key: string) {
    try {
      const r = await this.api.sign(key, "download");
      const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
      const iosMajor = Number(/OS (\d+)_/.exec(navigator.userAgent)?.[1] ?? 99);
      if (ios && iosMajor < 17) {
        window.open(r.url, "_blank", "noopener"); // older iOS app: let the browser handle it
        return;
      }
      const a = document.createElement("a");
      a.href = r.url;
      a.download = "";
      a.rel = "noopener";
      this.renderRoot.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      this.diag.error("download", err);
      this.showToast(this.t(errorKey(err)));
    }
  }

  // toasts (SPEC §6.4): one at a time, optional action
  @state() private toast?: { msg: string; action?: { label: string; run: () => void } };
  private toastTimer?: number;

  private showToast(msg: string, action?: { label: string; run: () => void }, ms = 8000) {
    window.clearTimeout(this.toastTimer);
    this.toast = { msg, action };
    this.toastTimer = window.setTimeout(() => { this.toast = undefined; }, ms);
  }

  private renderThumbs(ev: VgEvent) {
    if (!ev.thumbs.length) return nothing;
    // only a strip that overflows is a scroll container (each one costs compositing)
    // A strip that scrolls must be reachable by keyboard (axe: scrollable-region-focusable): it
    // takes focus, and ←/→ scroll it natively.
    const scroll = ev.thumbs.length > 3;
    return html`<div class="thumbs ${scroll ? "scroll" : ""}" tabindex=${scroll ? 0 : nothing}
        role=${scroll ? "group" : nothing} aria-label=${scroll ? this.t("thumbs.label", { n: ev.thumbs.length }) : nothing}
        >${ev.thumbs.map((th) => html`<button class="thumb" tabindex="-1" aria-label=${this.thumbLabel(ev, th)}
          @click=${() => this.openThumb(ev, th)}>
        <img src=${this.thumbSrc(th.src)} alt="" loading="lazy" decoding="async" width="82" height="82"
          @error=${(e: Event) => this.onThumbError(e, ev.key)} />${this.renderCropStatus(th)}</button>`)}</div>`;
  }

  /** Not a Tab stop (a busy day would have hundreds): with the keyboard, the chevron and the camera
   *  buttons reach the same videos. */
  private thumbLabel(ev: VgEvent, th: Thumb) {
    const clip = clipForThumb(ev, th);
    const of = clip ?? ev;
    return this.t(clip ? "thumbs.play" : "thumbs.open", { place: this.locName(of.location), time: of.time });
  }

  /** Smart-crop status badge: hourglass = not analysed yet, frame = cropped on the subject,
   *  full image = analysed, nothing to crop on, alert = the image couldn't be analysed. */
  private renderCropStatus(th: Thumb) {
    if (!th.crop || this.config.show_crop_status === false) return nothing;
    const label = this.t(`crop.${th.crop}`);
    return html`<span class="cs cs-${th.crop}" role="img" aria-label=${label} title=${label}>${icon(
      CROP_ICON[th.crop], 13)}</span>`;
  }

  private thumbRetried = new Set<string>();

  /** A thumbnail link can die (HA restart): re-sign that event's links ONCE, then give up. */
  private onThumbError(e: Event, key: string) {
    const img = e.target as HTMLImageElement;
    if (!this.thumbRetried.has(key)) {
      this.thumbRetried.add(key);
      this.diag.error("thumb", "image failed: re-signing once");
      const row = this.events.find((x) => x.key === key);
      const keys = row ? membersOf(row).map((m) => m.key) : [key];
      void this.api.refresh(keys).then((page) => {
        const fresh = new Map(page.events.map((x) => [x.key, x]));
        if (fresh.size) this.raw = this.raw.map((x) => fresh.get(x.key) ?? x);
      }).catch((err) => this.diag.error("thumb", err));
      return;
    }
    img.style.visibility = "hidden";
    this.diag.error("thumb", "image failed after re-signing");
  }

  /** Desktop/tablet right pane (SPEC §6.3). */
  private renderDetail() {
    const t = this.t;
    const ev = this.events.find((e) => e.key === this.selected);
    if (!ev) return html`<div class="detail"><div class="placeholder">${t("detail.empty")}</div></div>`;
    const today = todayIn(this.tz);
    return html`<section class="detail" aria-label=${eventTitle(ev.types, t)}>
      ${this.renderPlayer(ev, true, 1280)}
      <div class="head" style="margin-top:18px">
        <div class="badges">${ev.types.map((k) => html`<span class="badge t-${k}">${icon(TYPE_ICON[k], 19)}</span>`)}</div>
        <div class="titles">
          <p class="etitle">${eventTitle(ev.types, t)}</p>
          <div class="esub">${dayLabel(ev.day, today, this.uiLang, t)} • ${ev.time} • ${this.locText(ev)}</div>
        </div>
      </div>
      ${this.renderDesc(this.clipOf(ev).description ?? ev.description)}
      ${ev.thumbs.length > (ev.thumbs[0]?.kind === "poster" ? 1 : 0)
        ? html`<div class="stills">${ev.thumbs.map((th, i) => th.kind !== "still" ? nothing : html`
            <button class="thumb" aria-label="${this.thumbLabel(ev, th)} (${i + 1} / ${ev.thumbs.length})" @click=${() => this.openThumb(ev, th)}>
              <img src=${this.thumbSrc(th.src)} alt="" loading="lazy" decoding="async" width="120" height="120" /></button>`)}</div>`
        : nothing}
      <div class="buttons">
        ${ev.has_clip ? html`<button class="btn" @click=${() => this.download(this.clipOf(ev).key)}>${icon(I.download, 20)}${t("download")}</button>` : nothing}
        ${this.canDelete() ? html`<button class="btn danger" @click=${() => this.askDelete(ev.key)}>${icon(I.delete, 20)}${t("delete")}</button>` : nothing}
      </div>
    </section>`;
  }

  private renderLightbox() {
    const lb = this.lightbox;
    const ev = this.events.find((x) => x.key === lb?.key);
    if (!lb || !ev?.thumbs[lb.i]) return nothing;
    return html`<div class="scrim lightbox" role="dialog" aria-modal="true" @click=${() => { this.lightbox = undefined; }}>
      <img src=${this.thumbSrc(ev.thumbs[lb.i].src, 1280)} alt="" />
      ${ev.thumbs.length > 1 ? html`
        <button class="iconbtn lb-prev" aria-label="‹" @click=${(e: Event) => { e.stopPropagation(); this.stepLightbox(-1); }}>${icon(I.chevronLeft)}</button>
        <button class="iconbtn lb-next" aria-label="›" @click=${(e: Event) => { e.stopPropagation(); this.stepLightbox(1); }}>${icon(I.chevronRight)}</button>` : nothing}
    </div>`;
  }
}

if (!customElements.get("vigie-card")) {
  customElements.define("vigie-card", VigieCard);
  (window as unknown as { customCards?: unknown[] }).customCards ??= [];
  (window as unknown as { customCards: unknown[] }).customCards.push({
    type: "vigie-card",
    name: "Vigie",
    description: "Fil d'actualité des caméras (clips Reolink), style Netatmo",
    preview: false,
    documentationURL: "https://github.com/frassier/vigie",
  });
  console.info(`%c VIGIE %c ${VERSION} `, "background:#0b0d12;color:#5aa9f5;font-weight:700", "color:inherit");
}
