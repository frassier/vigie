import { virtualize } from "@lit-labs/virtualizer/virtualize.js";
import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { Api, type SubMessage } from "./api";
import { Diag } from "./diag";
import { dayLabel, eventTitle, todayIn } from "./format";
import { errorKey, pickLang, translator, type Lang } from "./i18n";
import { I, TYPE_ICON, icon, namedIcon } from "./icons";
import { styles, tokens } from "./styles";
import {
  TYPE_KEYS,
  type CardConfig,
  type FeedItem,
  type Filters,
  type Hass,
  type ServerConfig,
  type TypeKey,
  type VgEvent,
} from "./types";

const VERSION = "0.1.0";
const SPLIT_MIN = 720;
const SKELETON_DELAY = 150;
const THUMB_W = 320;

type LoadState = "init" | "loading" | "ready" | "error";

export class VigieCard extends LitElement {
  static styles = [tokens, styles];

  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) isPanel = false;
  @state() private config: CardConfig = { type: "custom:vigie-card" };
  @state() private sc?: ServerConfig;
  @state() private events: VgEvent[] = [];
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
  private unsub?: () => Promise<void>;
  private ro?: ResizeObserver;
  private started = false;
  private gen = 0; // bumps on every reload: late responses of older loads are dropped

  // ------------------------------------------------------------------ Lovelace API
  setConfig(config: CardConfig) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    for (const t of config.types ?? []) if (!TYPE_KEYS.includes(t)) throw new Error(`Unknown type: ${t}`);
    if (config.theme && !["netatmo", "ha"].includes(config.theme)) throw new Error("theme: netatmo | ha");
    if (config.layout && !["auto", "phone", "split"].includes(config.layout)) throw new Error("layout: auto | phone | split");
    if (config.page_size !== undefined && !(config.page_size >= 10 && config.page_size <= 200)) {
      throw new Error("page_size: 10-200");
    }
    const changed = JSON.stringify(this.config) !== JSON.stringify(config);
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

  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "theme", selector: { select: { mode: "dropdown", options: [
          { value: "netatmo", label: "Netatmo (sombre)" }, { value: "ha", label: "Thème Home Assistant" }] } } },
        { name: "layout", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto" }, { value: "phone", label: "Téléphone" }, { value: "split", label: "Deux volets" }] } } },
        { name: "types", selector: { select: { multiple: true, options: TYPE_KEYS.map((k) => ({ value: k, label: k })) } } },
        { name: "height", selector: { text: {} } },
        { name: "page_size", selector: { number: { min: 10, max: 200, mode: "box" } } },
        { name: "sync_url", selector: { boolean: {} } },
        { name: "show_motion", selector: { boolean: {} } },
        { name: "language", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto" }, { value: "fr", label: "Français" }, { value: "en", label: "English" }] } } },
        { name: "debug", selector: { boolean: {} } },
      ],
    };
  }

  // ------------------------------------------------------------------ lifecycle
  connectedCallback() {
    super.connectedCallback();
    performance.mark("vigie:connected");
    this.diag.mark("connected");
    this.ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w !== this.width) this.width = w;
    });
    this.ro.observe(this);
    if (this.hass && !this.started) void this.start();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.ro?.disconnect();
    void this.unsub?.().catch(() => undefined);
    this.unsub = undefined;
    this.started = false;
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("hass") && this.hass && !this.started && this.isConnected) void this.start();
    const theme = this.config.theme ?? "netatmo";
    this.classList.toggle("theme-netatmo", theme === "netatmo");
    this.classList.toggle("theme-ha", theme === "ha");
    this.classList.toggle("light", theme === "ha" && this.hass?.themes?.darkMode === false);
  }

  protected updated() {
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
    await this.reload();
  }

  private async reload() {
    const gen = ++this.gen;
    this.load = "loading";
    this.loadError = undefined;
    this.showSkeleton = false;
    const timer = window.setTimeout(() => { if (this.load === "loading") this.showSkeleton = true; }, SKELETON_DELAY);
    this.expanded = undefined;
    this.pending = 0;
    try {
      const [sc, page] = await Promise.all([this.sc ? Promise.resolve(this.sc) : this.api.config(),
                                            this.api.events(this.filters, this.pageSize)]);
      if (gen !== this.gen) return;
      this.sc = sc;
      this.events = page.events;
      this.cursor = page.next_cursor;
      this.hasMore = page.has_more;
      this.load = "ready";
      this.diag.mark("first_page");
      void this.resubscribe();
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
      const known = new Set(this.events.map((e) => e.key));
      this.events = [...this.events, ...page.events.filter((e) => !known.has(e.key))];
      this.cursor = page.next_cursor ?? this.cursor;
      this.hasMore = page.has_more;
    } catch (err) {
      this.diag.error("load_more", err);
    } finally {
      this.loadingMore = false;
    }
  }

  private async resubscribe() {
    const old = this.unsub;
    this.unsub = undefined;
    void old?.().catch(() => undefined);
    try {
      this.unsub = await this.api.subscribe(this.filters, (m) => this.onPush(m));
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
      if (!this.scrolled && !this.filters.day_to) void this.reload();
      else this.pending += 1;
      return;
    }
    if (m.kind === "removed" && m.key) {
      this.events = this.events.filter((e) => e.key !== m.key);
      if (this.expanded === m.key) this.expanded = undefined;
      return;
    }
    const ev = m.event;
    if (!ev) return;
    const i = this.events.findIndex((e) => e.key === ev.key);
    if (i >= 0) {
      const next = [...this.events];
      next[i] = ev;
      this.events = next;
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
    this.fresh = new Set([...this.fresh, ev.key]);
    window.setTimeout(() => {
      const f = new Set(this.fresh);
      f.delete(ev.key);
      this.fresh = f;
    }, 1700);
  }

  private insertSorted(ev: VgEvent) {
    const next = [...this.events];
    let i = 0;
    while (i < next.length && next[i].ts > ev.ts) i++;
    next.splice(i, 0, ev);
    this.events = next;
  }

  private showPending() {
    this.pending = 0;
    this.feed?.scrollTo({ top: 0 });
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

  private items(): FeedItem[] {
    const out: FeedItem[] = [];
    let day = "";
    for (const ev of this.events) {
      if (ev.day !== day) {
        day = ev.day;
        out.push({ kind: "day", id: `d-${day}`, day });
      }
      out.push({ kind: "event", id: `e-${ev.key}`, ev });
    }
    return out;
  }

  private locName(key: string) {
    return this.sc?.locations.find((l) => l.key === key)?.name ?? key;
  }

  private thumbSrc(src: string, w = THUMB_W) {
    return `${src}${src.includes("?") ? "&" : "?"}width=${w}`;
  }

  // ------------------------------------------------------------------ interactions
  private onFeedScroll = (e: Event) => {
    const top = (e.target as HTMLElement).scrollTop;
    const s = top > 4;
    if (s !== this.scrolled) this.scrolled = s;
    if (!s && this.pending) this.showPending();
  };

  private onVisibility = (e: Event) => {
    const { first, last } = e as unknown as { first: number; last: number };
    const items = this.items();
    const it = items[Math.max(0, first)];
    if (it) this.topDay = it.kind === "day" ? it.day : it.ev.day;
    if (last >= items.length - 8) void this.loadMore();
  };

  private toggle(ev: VgEvent) {
    if (this.split) {
      this.selected = ev.key;
      return;
    }
    this.expanded = this.expanded === ev.key ? undefined : ev.key;
  }

  private toggleLocation(key: string) {
    const l = this.filters.locations;
    this.filters = { ...this.filters, locations: l.includes(key) ? l.filter((x) => x !== key) : [...l, key] };
    void this.reload();
  }

  private toggleType(key: TypeKey) {
    const l = this.filters.types;
    this.filters = { ...this.filters, types: l.includes(key) ? l.filter((x) => x !== key) : [...l, key] };
    void this.reload();
  }

  private resetFilters() {
    this.filters = { locations: [], types: [] };
    void this.reload();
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
      <ha-card class="card ${this.split ? "split" : ""}" style="--vg-height:${height}">
        <header>
          <div class="titlebar">
            <h1>${title}</h1>
          </div>
          ${this.renderChips()}
          <div class="divider"></div>
        </header>
        ${this.renderBanner()}
        <div class="body">
          ${this.renderFeed(today)}
          ${this.split ? this.renderDetail() : nothing}
        </div>
        ${this.pending && this.load === "ready"
          ? html`<button class="pill" @click=${this.showPending}>
              ${this.pending === 1 ? t("new_event") : t("new_events", { n: this.pending })}</button>`
          : nothing}
      </ha-card>`;
  }

  private renderChips() {
    if (!this.sc) return html`<div class="chips"></div>`;
    const t = this.t;
    const locs = this.sc.locations.filter((l) => !this.config.locations || this.config.locations.includes(l.key));
    let types = (this.config.types ?? TYPE_KEYS) as TypeKey[];
    if (this.config.show_motion === false) types = types.filter((x) => x !== "motion");
    return html`<div class="chips" role="toolbar" aria-label=${t("filters.label")}>
      ${locs.map((l) => html`<button class="chip loc" aria-pressed=${this.filters.locations.includes(l.key)}
          @click=${() => this.toggleLocation(l.key)}>${namedIcon(l.icon, 18)}${l.name}</button>`)}
      <span class="chipsep"></span>
      ${types.map((k) => html`<button class="chip t-${k}" aria-pressed=${this.filters.types.includes(k)}
          @click=${() => this.toggleType(k)}>${icon(TYPE_ICON[k], 18)}${t(`type.${k}`)}</button>`)}
    </div>`;
  }

  private renderBanner() {
    const t = this.t;
    if (this.connLost) {
      return html`<div class="banner warn" role="status">${icon(I.alert, 20)}${t("error.connection")}</div>`;
    }
    const idx = this.sc?.index;
    if (idx && idx.phase === "scanning") {
      return html`<div class="banner" role="status"><span>${t("probing", { p: idx.progress })}</span>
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
    if (!this.events.length) {
      const filtered = this.filters.locations.length || this.filters.types.length;
      return html`<div class="feed"><div class="state"><div class="spine"></div>
        ${filtered
          ? html`<h2>${t("empty.filters.title")}</h2>
                 <button class="btn" @click=${this.resetFilters}>${t("filters.reset")}</button>`
          : html`<h2>${t("empty.none.title")}</h2><p>${t("empty.none.body")}</p>`}
      </div></div>`;
    }
    const items = this.items();
    const lastOfDay = new Set<string>();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.kind === "event" && (i === items.length - 1 || items[i + 1].kind === "day")) lastOfDay.add(it.ev.key);
    }
    return html`<div class="feed" role="feed" aria-busy=${this.loadingMore}
        @scroll=${this.onFeedScroll} @visibilityChanged=${this.onVisibility}>
      ${virtualize({
        scroller: true,
        items,
        keyFunction: (it: FeedItem) => it.id,
        renderItem: (it: FeedItem) => it.kind === "day"
          ? html`<div class="dayhead" role="heading" aria-level="2">${dayLabel(it.day, today, this.uiLang, t)}</div>`
          : this.renderEvent(it.ev, lastOfDay.has(it.ev.key)),
      })}
    </div>`;
  }

  private renderSkeleton() {
    return html`${[0, 1, 2, 3].map(() => html`<div class="ev skeleton shimmer" aria-hidden="true">
      <div class="badges"><span class="badge"></span></div>
      <div class="head"><div class="titles"><div class="bone" style="width:120px"></div>
        <div class="bone" style="width:160px;margin-top:10px"></div></div></div>
      <div class="thumbs"><div class="thumb"></div></div></div>`)}`;
  }

  private renderEvent(ev: VgEvent, last: boolean): TemplateResult {
    const t = this.t;
    const expanded = !this.split && this.expanded === ev.key;
    const selected = this.split && this.selected === ev.key;
    const n = ev.types.length;
    const spineTop = 33 + (n - 1) * 21 + 4;
    const title = eventTitle(ev.types, t);
    return html`<div class="ev ${expanded ? "expanded" : ""} ${selected ? "selected" : ""}
        ${last ? "last" : ""} ${this.fresh.has(ev.key) ? "fresh" : ""}"
        role="article" aria-label="${title}, ${ev.time}, ${this.locName(ev.location)}" data-key=${ev.key}>
      <div class="spine" style="--spine-top:${spineTop}px"></div>
      <div class="badges">${ev.types.map((k) => html`<span class="badge t-${k}">${icon(TYPE_ICON[k], 19)}</span>`)}</div>
      <div class="head">
        <div class="titles" @click=${() => this.toggle(ev)}>
          <p class="etitle">${title}</p>
          <div class="esub">${ev.time} • ${this.locName(ev.location)}</div>
        </div>
        <div class="actions">
          ${!this.split && ev.has_clip
            ? html`<button class="iconbtn" aria-expanded=${expanded} aria-label=${t(expanded ? "collapse" : "expand")}
                @click=${() => this.toggle(ev)}>${icon(expanded ? I.chevronUp : I.chevronDown)}</button>`
            : nothing}
          <button class="iconbtn" aria-label=${t("more")} aria-haspopup="menu">${icon(I.dots)}</button>
        </div>
      </div>
      ${this.renderThumbs(ev)}
    </div>`;
  }

  private renderThumbs(ev: VgEvent) {
    if (!ev.thumbs.length) return nothing;
    return html`<div class="thumbs">${ev.thumbs.map((th) => html`<div class="thumb">
        <img src=${this.thumbSrc(th.src)} alt="" loading="lazy" decoding="async" width="82" height="82"
          @error=${(e: Event) => this.onThumbError(e)} /></div>`)}</div>`;
  }

  private onThumbError(e: Event) {
    const img = e.target as HTMLImageElement;
    img.style.visibility = "hidden";
    this.diag.error("thumb", "image failed to load");
  }

  private renderDetail() {
    const ev = this.events.find((e) => e.key === this.selected);
    if (!ev) return html`<div class="detail"><div class="placeholder">${this.t("detail.empty")}</div></div>`;
    return html`<div class="detail"></div>`;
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
    documentationURL: "https://github.com/OWNER/vigie",
  });
  console.info(`%c VIGIE %c ${VERSION} `, "background:#0b0d12;color:#5aa9f5;font-weight:700", "color:inherit");
}
