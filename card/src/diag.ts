// Debug log for the overlay and the user's reports (SPEC §6.10). Never stores URLs or tokens.

export interface CallLog { at: number; type: string; ms: number; bytes: number; ok: boolean; code?: string }
export interface ErrLog { at: number; where: string; msg: string }
export interface VideoLog { at: number; key: string; ev: string; detail?: string }

/** Reports leave the house: no links, tokens, paths or recording names (camera names are personal). */
export const strip = (s: string) => s
  .replace(/https?:\/\/\S+|\/api\/\S+|authSig=\S+|access_token\S*/g, "[url]")
  .replace(/(?:\/[\w.-]+)+\/?(?=\s|$|['"),;])/g, (m) => (m.split("/").length > 2 ? "[path]" : m))
  .replace(/[^\s/'"]*?_\d{2}_\d{14}[^\s'",;)]*/g, "[file]");

export class Diag {
  readonly t0 = performance.now();
  marks: Record<string, number> = {};
  calls: CallLog[] = [];
  errors: ErrLog[] = [];
  video: VideoLog[] = [];
  hevc: string | null = null;
  private listeners = new Set<() => void>();

  mark(name: string) {
    if (!(name in this.marks)) this.marks[name] = Math.round(performance.now() - this.t0);
    this.changed();
  }
  call(c: Omit<CallLog, "at">) {
    this.calls.push({ at: Date.now(), ...c });
    if (this.calls.length > 30) this.calls.shift();
    this.changed();
  }
  error(where: string, msg: unknown) {
    this.errors.push({ at: Date.now(), where, msg: strip(String((msg as Error)?.message ?? msg)) });
    if (this.errors.length > 20) this.errors.shift();
    this.changed();
  }
  videoEvent(key: string, ev: string, detail?: string) {
    this.video.push({ at: Date.now(), key, ev, detail: detail ? strip(detail) : undefined });
    if (this.video.length > 40) this.video.shift();
    this.changed();
  }
  onChange(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private changed() {
    for (const fn of this.listeners) fn();
  }

  report(extra: Record<string, unknown>): string {
    const time = (ms: number) => new Date(ms).toISOString().slice(11, 23);
    const lines = [
      "Vigie debug report",
      ...Object.entries(extra).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`),
      `user agent: ${navigator.userAgent}`,
      `marks (ms since card start): ${JSON.stringify(this.marks)}`,
      `hevc: ${this.hevc ?? "not probed"}`,
      "-- last calls",
      ...this.calls.map((c) => `${time(c.at)} ${c.type} ${c.ms}ms ${c.bytes}B ${c.ok ? "ok" : `ERR ${c.code ?? ""}`}`),
      "-- errors",
      ...this.errors.map((e) => `${time(e.at)} [${e.where}] ${e.msg}`),
      "-- video",
      ...this.video.map((v) => `${time(v.at)} ${v.key} ${v.ev}${v.detail ? ` ${v.detail}` : ""}`),
    ];
    return strip(lines.join("\n"));
  }
}
