import type { Diag } from "./diag";
import type { AlarmEntry, EventsPage, Filters, Hass, ServerConfig, VgEvent } from "./types";

export interface SubMessage {
  kind: "added" | "updated" | "removed" | "index" | "bulk" | "alarm";
  event?: VgEvent;
  alarm?: AlarmEntry;
  key?: string;
  phase?: string;
  progress?: number;
}

/** WebSocket calls with timing for the debug overlay. */
export class Api {
  constructor(private hass: () => Hass | undefined, private diag: Diag) {}

  async call<T>(msg: Record<string, unknown>): Promise<T> {
    const h = this.hass();
    if (!h) throw new Error("no connection");
    const t = performance.now();
    try {
      const r = await h.connection.sendMessagePromise<T>(msg);
      this.diag.call({ type: String(msg.type), ms: Math.round(performance.now() - t),
                       bytes: JSON.stringify(r ?? null).length, ok: true });
      return r;
    } catch (err) {
      const e = err as { code?: string; message?: string };
      this.diag.call({ type: String(msg.type), ms: Math.round(performance.now() - t), bytes: 0,
                       ok: false, code: e?.code });
      throw err;
    }
  }

  config() {
    return this.call<ServerConfig>({ type: "vigie/config" });
  }

  events(f: Filters, limit: number, before?: string | null) {
    return this.call<EventsPage>({
      type: "vigie/events", limit, ...filterArgs(f),
      ...(f.day_to ? { day_to: f.day_to } : {}), ...(before ? { before } : {}),
    });
  }

  /** Fresh signed thumbnails for specific events. */
  refresh(keys: string[]) {
    return this.call<EventsPage>({ type: "vigie/events", keys });
  }

  event(key: string) {
    return this.call<VgEvent>({ type: "vigie/event", key });
  }

  days(from: string, to: string, f: Filters) {
    return this.call<{ days: Record<string, number>; first_day: string | null; last_day: string | null }>(
      { type: "vigie/days", from, to, ...filterArgs(f) });
  }

  sign(key: string, what: "clip" | "download") {
    return this.call<{ url: string; expires_at: number }>({ type: "vigie/sign", key, what });
  }

  async subscribe(f: Filters, cb: (m: SubMessage) => void): Promise<() => Promise<void>> {
    const h = this.hass();
    if (!h) throw new Error("no connection");
    return h.connection.subscribeMessage<SubMessage>(cb, { type: "vigie/subscribe", ...filterArgs(f) });
  }
}

export function filterArgs(f: Filters): Record<string, unknown> {
  return {
    ...(f.locations.length ? { locations: f.locations } : {}),
    ...(f.types.length ? { types: f.types } : {}),
  };
}
