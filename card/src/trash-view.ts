import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import type { Api } from "./api";
import { dayLabel, eventTitle, shortDate, todayIn } from "./format";
import { errorKey, type Lang } from "./i18n";
import { I, TYPE_ICON, icon } from "./icons";
import { styles } from "./styles";
import type { ServerConfig, VgEvent } from "./types";

export interface ConfirmRequest {
  title: string;
  body: string;
  ok: string;
  danger?: boolean;
  run: () => Promise<void>;
}

/** The Corbeille (SPEC §6.4): deleted events with Restaurer / Supprimer définitivement / Vider. */
export class VigieTrash extends LitElement {
  @property({ attribute: false }) api!: Api;
  @property({ attribute: false }) sc!: ServerConfig;
  @property({ attribute: false }) t!: (k: string, p?: Record<string, string | number>) => string;
  @property() lang: Lang = "fr";
  @state() private events: VgEvent[] = [];
  @state() private loading = true;
  @state() private hasMore = false;
  @state() private busy = new Set<string>();
  private cursor: string | null = null;

  static styles = [styles, css`
    :host { display: block; height: 100%; overflow-y: auto; }
    .top { display: flex; justify-content: flex-end; padding: 12px var(--vg-gutter) 0; }
    .row { position: relative; padding: 14px var(--vg-gutter) 14px var(--vg-text-x); min-height: 92px; }
    .row + .row { border-top: 1px solid var(--vg-divider); }
    .row .badges { top: 14px; }
    .meta { color: var(--vg-muted); font-size: 13px; margin-top: 4px; }
    .acts { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
    .btn { height: 36px; font-size: 14px; }
    .more { display: flex; justify-content: center; padding: 16px; }
  `];

  connectedCallback() {
    super.connectedCallback();
    void this.load(true);
  }

  private async load(reset: boolean) {
    this.loading = true;
    try {
      const r = await this.api.call<{ events: VgEvent[]; next_cursor: string | null; has_more: boolean }>({
        type: "vigie/trash", limit: 40, ...(reset || !this.cursor ? {} : { before: this.cursor }),
      });
      this.events = reset ? r.events : [...this.events, ...r.events];
      this.cursor = r.next_cursor;
      this.hasMore = r.has_more;
    } catch (err) {
      this.toast(this.t(errorKey(err)));
    } finally {
      this.loading = false;
    }
  }

  private toast(msg: string) {
    this.dispatchEvent(new CustomEvent("vg-toast", { detail: { msg }, bubbles: true, composed: true }));
  }

  private confirm(req: ConfirmRequest) {
    this.dispatchEvent(new CustomEvent("vg-confirm", { detail: req, bubbles: true, composed: true }));
  }

  private async act(ev: VgEvent, what: "restore" | "purge") {
    const run = async () => {
      this.busy = new Set([...this.busy, ev.key]);
      try {
        await this.api.call({ type: what === "restore" ? "vigie/restore" : "vigie/purge", key: ev.key });
        this.events = this.events.filter((e) => e.key !== ev.key);
        if (what === "restore") {
          this.toast(this.t("toast.restored"));
          this.dispatchEvent(new CustomEvent("vg-restored", { detail: { key: ev.key }, bubbles: true, composed: true }));
        }
      } catch (err) {
        this.toast(this.t(errorKey(err)));
      } finally {
        const b = new Set(this.busy);
        b.delete(ev.key);
        this.busy = b;
      }
    };
    if (what === "restore") await run();
    else this.confirm({ title: this.t("trash.delete_forever"), body: this.t("trash.confirm_forever"),
                        ok: this.t("delete"), danger: true, run });
  }

  private emptyAll() {
    this.confirm({
      title: this.t("trash.empty"), body: this.t("trash.confirm_empty"), ok: this.t("trash.empty"), danger: true,
      run: async () => {
        try {
          await this.api.call({ type: "vigie/purge", all: true });
          this.events = [];
          this.hasMore = false;
        } catch (err) {
          this.toast(this.t(errorKey(err)));
        }
      },
    });
  }

  private loc(key: string) {
    return this.sc.locations.find((l) => l.key === key)?.name ?? key;
  }

  protected render() {
    const t = this.t;
    const today = todayIn(this.sc.time_zone);
    if (!this.loading && !this.events.length) {
      return html`<div class="state"><div class="spine"></div><h2>${t("trash.empty_state")}</h2></div>`;
    }
    return html`
      ${this.events.length ? html`<div class="top"><button class="btn danger" @click=${this.emptyAll}>
        ${icon(I.deleteForever, 20)}${t("trash.empty")}</button></div>` : nothing}
      ${this.events.map((ev) => html`<div class="row" data-key=${ev.key}>
        <div class="badges">${ev.types.map((k) => html`<span class="badge t-${k}">${icon(TYPE_ICON[k], 19)}</span>`)}</div>
        <p class="etitle">${eventTitle(ev.types, t)}</p>
        <div class="esub">${dayLabel(ev.day, today, this.lang, t)} • ${ev.time} • ${this.loc(ev.location)}</div>
        <div class="meta">${ev.purge_at
          ? t("trash.purge_on", { date: shortDate(ev.purge_at, this.sc.time_zone, this.lang) })
          : t("trash.never")}</div>
        <div class="acts">
          <button class="btn" ?disabled=${this.busy.has(ev.key)} @click=${() => this.act(ev, "restore")}>
            ${icon(I.restore, 20)}${t("trash.restore")}</button>
          <button class="btn danger" ?disabled=${this.busy.has(ev.key)} @click=${() => this.act(ev, "purge")}>
            ${icon(I.deleteForever, 20)}${t("trash.delete_forever")}</button>
        </div>
      </div>`)}
      ${this.hasMore ? html`<div class="more"><button class="btn" @click=${() => this.load(false)}>…</button></div>` : nothing}`;
  }
}

if (!customElements.get("vigie-trash")) customElements.define("vigie-trash", VigieTrash);
