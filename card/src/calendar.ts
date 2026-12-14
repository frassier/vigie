import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import type { Api } from "./api";
import { monthLabel, todayIn } from "./format";
import type { Lang } from "./i18n";
import { I, icon } from "./icons";
import type { Filters } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Month grid where each day's dot is sized by its event count (DESIGN.md). */
export class VigieCalendar extends LitElement {
  @property({ attribute: false }) api!: Api;
  @property({ attribute: false }) filters!: Filters;
  @property({ attribute: false }) t!: (k: string, p?: Record<string, string | number>) => string;
  @property() tz = "Europe/Paris";
  @property() lang: Lang = "fr";
  @property() selected?: string;
  @state() private year = 0;
  @state() private month = 0; // 0-11
  @state() private counts: Record<string, number> = {};
  @state() private firstDay: string | null = null;
  @state() private focusDay = "";
  private today = "";

  static styles = css`
    :host { display: block; color: var(--vg-text); font-family: var(--vg-font); }
    .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
    .head h2 { font-size: 17px; font-weight: 600; margin: 0; }
    button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
    .nav { width: 40px; height: 40px; border-radius: 20px; display: grid; place-items: center; }
    .nav:disabled { opacity: 0.3; cursor: default; }
    .nav:not(:disabled):hover { background: color-mix(in srgb, var(--vg-text) 8%, transparent); }
    .i { fill: currentColor; display: block; }
    .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
    .dow { font-size: 12px; color: var(--vg-muted); text-align: center; padding: 4px 0; }
    .day {
      height: 46px; border-radius: 12px; display: flex; flex-direction: column; align-items: center;
      justify-content: flex-start; padding-top: 6px; gap: 4px; font-size: 14px; font-variant-numeric: tabular-nums;
    }
    .day:hover:not(:disabled) { background: color-mix(in srgb, var(--vg-text) 7%, transparent); }
    .day:disabled { color: var(--vg-muted); opacity: 0.45; cursor: default; }
    .day.sel { background: var(--vg-text); color: var(--vg-bg); }
    .day.today:not(.sel) { box-shadow: inset 0 0 0 1px var(--vg-line); }
    .dot { border-radius: 50%; background: var(--vg-person); }
    .day.sel .dot { background: var(--vg-bg); }
    button:focus-visible { outline: 2px solid color-mix(in srgb, var(--vg-text) 60%, transparent); outline-offset: 1px; }
  `;

  connectedCallback() {
    super.connectedCallback();
    this.today = todayIn(this.tz);
    const base = this.selected ?? this.today;
    this.year = Number(base.slice(0, 4));
    this.month = Number(base.slice(5, 7)) - 1;
    this.focusDay = base;
    void this.load();
  }

  private async load() {
    const last = new Date(Date.UTC(this.year, this.month + 1, 0)).getUTCDate();
    try {
      const r = await this.api.days(iso(this.year, this.month, 1), iso(this.year, this.month, last), this.filters);
      this.counts = r.days;
      this.firstDay = r.first_day;
    } catch {
      this.counts = {};
    }
  }

  private shift(n: number) {
    const d = new Date(Date.UTC(this.year, this.month + n, 1));
    this.year = d.getUTCFullYear();
    this.month = d.getUTCMonth();
    this.counts = {};
    void this.load();
  }

  private pick(day: string) {
    this.dispatchEvent(new CustomEvent("vg-day", { detail: { day }, bubbles: true, composed: true }));
  }

  private onKey(e: KeyboardEvent) {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(e.key in step)) return;
    e.preventDefault();
    const d = new Date(`${this.focusDay}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + step[e.key]);
    const next = d.toISOString().slice(0, 10);
    if (next > this.today) return;
    this.focusDay = next;
    if (d.getUTCMonth() !== this.month || d.getUTCFullYear() !== this.year) {
      this.year = d.getUTCFullYear();
      this.month = d.getUTCMonth();
      void this.load();
    }
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)?.focus());
  }

  protected render() {
    const t = this.t;
    const first = new Date(Date.UTC(this.year, this.month, 1));
    const lead = (first.getUTCDay() + 6) % 7; // weeks start on Monday
    const n = new Date(Date.UTC(this.year, this.month + 1, 0)).getUTCDate();
    const max = Math.max(1, ...Object.values(this.counts));
    const dows = Array.from({ length: 7 }, (_, i) =>
      new Intl.DateTimeFormat(this.lang === "fr" ? "fr-FR" : "en-GB", { weekday: "narrow", timeZone: "UTC" })
        .format(new Date(Date.UTC(2024, 0, 1 + i))));
    const atStart = !!this.firstDay && iso(this.year, this.month, 1) <= this.firstDay;
    const atEnd = iso(this.year, this.month, 1).slice(0, 7) >= this.today.slice(0, 7);
    return html`
      <div class="head">
        <button class="nav" aria-label=${t("calendar.prev")} ?disabled=${atStart} @click=${() => this.shift(-1)}>${icon(I.chevronLeft)}</button>
        <h2 aria-live="polite">${monthLabel(this.year, this.month, this.lang)}</h2>
        <button class="nav" aria-label=${t("calendar.next")} ?disabled=${atEnd} @click=${() => this.shift(1)}>${icon(I.chevronRight)}</button>
      </div>
      <div class="grid" role="grid" @keydown=${this.onKey}>
        ${dows.map((d) => html`<div class="dow" aria-hidden="true">${d}</div>`)}
        ${Array.from({ length: lead }, () => html`<div></div>`)}
        ${Array.from({ length: n }, (_, i) => {
          const day = iso(this.year, this.month, i + 1);
          const c = this.counts[day] ?? 0;
          const size = c ? Math.round(4 + 8 * Math.sqrt(c / max)) : 0;
          const future = day > this.today;
          return html`<button class="day ${day === this.selected ? "sel" : ""} ${day === this.today ? "today" : ""}"
              data-day=${day} ?disabled=${!c || future} tabindex=${day === this.focusDay ? 0 : -1}
              aria-label="${day}, ${t("calendar.events", { n: c })}" title=${c ? t("calendar.events", { n: c }) : ""}
              @click=${() => this.pick(day)}>
            <span>${i + 1}</span>
            ${size ? html`<span class="dot" style="width:${size}px;height:${size}px"></span>` : nothing}
          </button>`;
        })}
      </div>`;
  }
}

if (!customElements.get("vigie-calendar")) customElements.define("vigie-calendar", VigieCalendar);
