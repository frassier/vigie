import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { property, query, state } from "lit/decorators.js";
import type { Api } from "./api";
import type { Diag } from "./diag";
import { I, icon } from "./icons";
import type { VgEvent } from "./types";

type Phase = "idle" | "loading" | "playing" | "paused" | "ended" | "error" | "unsupported";
const LOAD_TIMEOUT = 8000; // Spike 1: Chrome without HEVC never fires "error"
const RESIGN_BEFORE = 120; // s

let hevcProbe: Promise<boolean> | undefined;

/** HEVC support: canPlayType for both sample-entry tags, then MediaCapabilities (SPEC §6.4). */
export function hevcSupported(diag?: Diag): Promise<boolean> {
  hevcProbe ??= (async () => {
    const v = document.createElement("video");
    const hvc1 = v.canPlayType('video/mp4; codecs="hvc1.1.6.L150.90"');
    const hev1 = v.canPlayType('video/mp4; codecs="hev1.1.6.L150.90"');
    let mc = false;
    try {
      const r = await navigator.mediaCapabilities?.decodingInfo({
        type: "file",
        video: { contentType: 'video/mp4; codecs="hvc1.1.6.L150.90"', width: 2048, height: 2048,
                 bitrate: 4_000_000, framerate: 20 },
      });
      mc = !!r?.supported;
    } catch {
      mc = false;
    }
    if (diag) diag.hevc = `canPlayType hvc1="${hvc1}" hev1="${hev1}" mediaCapabilities=${mc}`;
    return !!(hvc1 || hev1) || mc;
  })();
  return hevcProbe;
}

export class VigiePlayer extends LitElement {
  static active?: VigiePlayer;

  @property({ attribute: false }) ev!: VgEvent;
  @property({ attribute: false }) api!: Api;
  @property({ attribute: false }) diag!: Diag;
  @property({ attribute: false }) t!: (k: string, p?: Record<string, string | number>) => string;
  @property() poster = "";
  @property({ type: Boolean }) autoplay = false;
  @state() private phase: Phase = "idle";
  @state() private muted = true;
  @state() private progress = 0;
  @state() private errKey = "player.error";
  @state() private pseudoFs = false;
  @query("video") private video!: HTMLVideoElement;
  @query(".box") private box!: HTMLElement;
  private url?: string;
  private exp = 0;
  private retried = false;
  private loadTimer?: number;
  private resumeAt = 0;

  static styles = css`
    :host { display: block; }
    .box {
      position: relative; width: 100%; border-radius: 20px; overflow: hidden; background: #000;
      max-height: 60vh; margin: 0 auto; outline: none;
    }
    .box.pfs { position: fixed; inset: 0; z-index: 9999; max-height: none; border-radius: 0; aspect-ratio: auto !important; }
    video { width: 100%; height: 100%; display: block; object-fit: contain; background: #000; }
    button { font: inherit; color: #fff; background: none; border: 0; padding: 0; cursor: pointer; }
    button:focus-visible, .box:focus-visible { outline: 2px solid rgba(255, 255, 255, 0.7); outline-offset: 2px; }
    .i { fill: currentColor; display: block; }
    .play {
      position: absolute; left: 50%; top: 50%; width: 64px; height: 64px; margin: -32px 0 0 -32px;
      border-radius: 50%; background: rgba(255, 255, 255, 0.18); display: grid; place-items: center;
      backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    }
    .play .i { width: 38px; height: 38px; margin-left: 3px; }
    .ctl {
      position: absolute; width: 40px; height: 40px; border-radius: 12px; background: rgba(255, 255, 255, 0.22);
      display: grid; place-items: center; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    }
    .ctl .i { width: 24px; height: 24px; }
    .mute { top: 12px; right: 12px; }
    .fs { bottom: 12px; right: 12px; }
    .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 18px; cursor: pointer; display: flex; align-items: flex-end; }
    .bar div { height: 3px; background: rgba(255, 255, 255, 0.9); }
    .bar::before { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgba(255, 255, 255, 0.25); }
    .spin {
      position: absolute; left: 50%; top: 50%; width: 40px; height: 40px; margin: -20px 0 0 -20px;
      border: 3px solid rgba(255, 255, 255, 0.25); border-top-color: #fff; border-radius: 50%;
      animation: spin 0.9s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .spin { animation-duration: 3s; } }
    .msg {
      position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 12px; padding: 20px; text-align: center; color: #fff; background: rgba(0, 0, 0, 0.72); font-size: 15px;
    }
    .msg .row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
    .msg button { height: 38px; padding: 0 14px 0 10px; border-radius: 19px; background: rgba(255, 255, 255, 0.18);
                  display: inline-flex; align-items: center; gap: 6px; font-weight: 600; font-size: 14px; }
    .msg .i { width: 20px; height: 20px; }
  `;

  // ------------------------------------------------------------------ lifecycle
  disconnectedCallback() {
    super.disconnectedCallback();
    window.clearTimeout(this.autoplayTimer);
    this.unload();
  }

  get isPlaying() {
    return this.phase === "playing";
  }

  /** Move keyboard focus to the player (card shortcut Enter on desktop). */
  focusPlayer() {
    this.box?.focus();
  }

  /** Autoplay waits this long, so arrowing through events doesn't start every clip. */
  @property({ type: Number }) autoplayDelay = 0;
  private autoplayTimer?: number;

  private scheduleAutoplay() {
    window.clearTimeout(this.autoplayTimer);
    if (!this.autoplay) return;
    this.autoplayTimer = window.setTimeout(() => void this.play(), this.autoplayDelay);
  }

  protected updated(changed: PropertyValues) {
    if (changed.has("ev") && changed.get("ev") && (changed.get("ev") as VgEvent).key !== this.ev.key) {
      this.unload();
      this.url = undefined;
      this.retried = false;
      this.resumeAt = 0;
      this.phase = "idle";
      this.scheduleAutoplay();
    }
  }

  protected firstUpdated() {
    this.scheduleAutoplay();
  }

  // ------------------------------------------------------------------ actions
  /** The clip changed, or the player left the page, while we were waiting. */
  private stale(key: string) {
    return this.ev.key !== key || !this.isConnected;
  }

  async play() {
    window.clearTimeout(this.autoplayTimer);
    const key = this.ev.key;
    if (VigiePlayer.active && VigiePlayer.active !== this) VigiePlayer.active.unload();
    VigiePlayer.active = this;
    this.log("play");
    if (this.ev.codec === "hevc" && !(await hevcSupported(this.diag))) {
      if (this.stale(key)) return;
      this.phase = "unsupported";
      this.log("unsupported", this.diag.hevc ?? "");
      return;
    }
    try {
      if (!this.url || this.exp - Date.now() / 1000 < RESIGN_BEFORE) await this.sign();
    } catch (err) {
      if (!this.stale(key)) this.fail("player.error", err);
      return;
    }
    if (this.stale(key)) return;
    const v = this.video;
    if (v.getAttribute("src") !== this.url) {
      v.src = this.url!;
      this.phase = "loading";
      this.startLoadTimer();
    }
    v.muted = this.muted;
    try {
      await v.play();
    } catch (err) {
      const e = err as DOMException;
      if (e?.name === "NotAllowedError" && !v.muted) {
        this.muted = true; // autoplay policy: play muted instead
        v.muted = true;
        await v.play().catch((e2) => this.fail("player.error", e2));
      } else if (e?.name !== "AbortError") {
        this.log("play-rejected", e?.name);
        if (e?.name === "NotAllowedError") {
          // the device wants a tap first (e.g. iPhone in low power mode): offer the play button
          window.clearTimeout(this.loadTimer);
          this.phase = "paused";
        }
      }
    }
  }

  /** Play from the start, also when this clip is already on screen. */
  restart() {
    const v = this.video;
    if (v?.getAttribute("src") && v.readyState > 0) v.currentTime = 0;
    return this.play();
  }

  pause() {
    this.video?.pause();
  }

  toggle() {
    if (this.phase === "playing") this.pause();
    else void this.play();
  }

  seekBy(s: number) {
    const v = this.video;
    if (!v || !Number.isFinite(v.duration)) return;
    v.currentTime = Math.max(0, Math.min(v.duration - 0.1, v.currentTime + s));
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.video) this.video.muted = this.muted;
  }

  async fullscreen() {
    if (this.pseudoFs) {
      this.pseudoFs = false;
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
      return;
    }
    const box = this.box as HTMLElement & { webkitRequestFullscreen?: () => void };
    if (box.requestFullscreen) {
      try {
        await box.requestFullscreen();
        return;
      } catch {
        /* fall through */
      }
    }
    const v = this.video as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (v?.webkitEnterFullscreen && this.phase !== "idle") {
      v.webkitEnterFullscreen(); // iPhone: native player
      return;
    }
    this.pseudoFs = true;
  }

  /** Stop and free the decoder (one video at a time, SPEC §6.4). */
  unload() {
    window.clearTimeout(this.loadTimer);
    const v = this.video;
    if (v && v.getAttribute("src")) {
      v.pause();
      v.removeAttribute("src");
      v.load();
      this.log("unload");
    }
    if (VigiePlayer.active === this) VigiePlayer.active = undefined;
    if (this.phase !== "unsupported" && this.phase !== "error") this.phase = "idle";
    this.progress = 0;
  }

  // ------------------------------------------------------------------ internals
  private async sign() {
    const key = this.ev.key;
    const r = await this.api.sign(key, "clip");
    if (this.stale(key)) return; // a late link must never play under another clip's name
    this.url = r.url;
    this.exp = r.expires_at;
  }

  private startLoadTimer() {
    window.clearTimeout(this.loadTimer);
    this.loadTimer = window.setTimeout(() => {
      if (this.video && this.video.readyState < 1) {
        this.fail(this.ev.codec === "hevc" ? "player.unsupported" : "player.error", "load timeout");
      }
    }, LOAD_TIMEOUT);
  }

  private fail(key: string, err: unknown) {
    window.clearTimeout(this.loadTimer);
    this.errKey = key;
    this.phase = key === "player.unsupported" ? "unsupported" : "error";
    this.diag.error("player", err);
    this.log("fail", String((err as Error)?.message ?? err));
    const v = this.video;
    if (v?.getAttribute("src")) {
      v.removeAttribute("src");
      v.load();
    }
  }

  private async onError() {
    const v = this.video;
    const code = v.error?.code;
    this.log("error", `code ${code} ${v.error?.message ?? ""}`);
    if (!v.getAttribute("src")) return; // our own unload
    if (!this.retried) {
      // the link may have expired or HA restarted: sign again, ONCE (failed links count as
      // failed logins in HA's IP ban)
      this.retried = true;
      this.resumeAt = v.currentTime || 0;
      const key = this.ev.key;
      try {
        await this.sign();
        if (this.stale(key)) return;
        v.src = this.url!;
        this.startLoadTimer();
        await v.play().catch(() => undefined);
        return;
      } catch (err) {
        this.fail("player.error", err);
        return;
      }
    }
    this.fail(code === 4 && this.ev.codec === "hevc" ? "player.unsupported" : "player.error", `media error ${code}`);
  }

  private log(ev: string, detail?: string) {
    this.diag?.videoEvent(this.ev.key, ev, detail);
  }

  private onBarClick(e: MouseEvent) {
    const v = this.video;
    if (!v || !Number.isFinite(v.duration)) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration;
    e.stopPropagation();
  }

  private onKey(e: KeyboardEvent) {
    const k = e.key;
    if (k === " " || k === "k") this.toggle();
    else if (k === "ArrowLeft") this.seekBy(-5);
    else if (k === "ArrowRight") this.seekBy(5);
    else if (k === "m") this.toggleMute();
    else if (k === "f") void this.fullscreen();
    else if (k === "Escape" && this.pseudoFs) this.pseudoFs = false;
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  private download() {
    this.dispatchEvent(new CustomEvent("vg-download", { detail: { key: this.ev.key }, bubbles: true, composed: true }));
  }

  // ------------------------------------------------------------------ render
  protected render() {
    const t = this.t;
    const ratio = this.ev.square ? "1 / 1" : "16 / 9";
    const busy = this.phase === "loading";
    const showPlay = this.phase === "idle" || this.phase === "paused" || this.phase === "ended";
    const failed = this.phase === "error" || this.phase === "unsupported";
    return html`<div class="box ${this.pseudoFs ? "pfs" : ""}" style="aspect-ratio:${ratio}" tabindex="0"
        @keydown=${this.onKey} aria-label=${t("player.play")}>
      <video playsinline preload="none" poster=${this.poster || nothing} .muted=${this.muted}
        @click=${() => this.toggle()}
        @loadstart=${() => this.log("loadstart")}
        @loadedmetadata=${() => { window.clearTimeout(this.loadTimer); this.log("loadedmetadata");
                                   if (this.resumeAt) { this.video.currentTime = this.resumeAt; this.resumeAt = 0; } }}
        @canplay=${() => this.log("canplay")}
        @playing=${() => { this.phase = "playing"; this.log("playing"); }}
        @pause=${() => { if (this.phase === "playing") this.phase = "paused"; }}
        @ended=${() => { this.phase = "ended"; }}
        @waiting=${() => this.log("waiting")}
        @stalled=${() => this.log("stalled")}
        @seeking=${() => this.log("seeking", String(Math.round(this.video.currentTime)))}
        @timeupdate=${() => { const v = this.video; this.progress = v.duration ? v.currentTime / v.duration : 0; }}
        @error=${() => void this.onError()}></video>
      ${busy ? html`<div class="spin" role="progressbar" aria-label="…"></div>` : nothing}
      ${showPlay && !failed
        ? html`<button class="play" aria-label=${t("player.play")} @click=${() => void this.play()}>${icon(I.play)}</button>`
        : nothing}
      ${failed
        ? html`<div class="msg" role="alert">${icon(I.alert, 28)}
            <div>${t(this.phase === "unsupported" ? "player.unsupported" : this.errKey)}</div>
            <div class="row">
              ${this.phase === "error" ? html`<button @click=${() => { this.retried = false; this.phase = "idle";
                                                                        this.url = undefined; void this.play(); }}>
                ${icon(I.refresh)}${t("retry")}</button>` : nothing}
              <button @click=${this.download}>${icon(I.download)}${t("download")}</button>
            </div></div>`
        : html`
          <button class="ctl mute" aria-label=${t(this.muted ? "player.unmute" : "player.mute")} aria-pressed=${!this.muted}
            @click=${this.toggleMute}>${icon(this.muted ? I.volumeOff : I.volumeOn)}</button>
          <button class="ctl fs" aria-label=${t("player.fullscreen")} @click=${() => void this.fullscreen()}>
            ${icon(this.pseudoFs ? I.fullscreenExit : I.fullscreen)}</button>
          ${this.phase !== "idle"
            ? html`<div class="bar" @click=${this.onBarClick}><div style="width:${(this.progress * 100).toFixed(2)}%"></div></div>`
            : nothing}`}
    </div>`;
  }
}

if (!customElements.get("vigie-player")) customElements.define("vigie-player", VigiePlayer);
