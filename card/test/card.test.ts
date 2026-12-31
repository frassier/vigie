import { render } from "lit";
import { describe, expect, it, vi } from "vitest";
import "../src/vigie-card";

const make = () => document.createElement("vigie-card") as HTMLElement & {
  setConfig(c: unknown): void; getCardSize(): number; getGridOptions(): Record<string, unknown>;
};

describe("Lovelace API", () => {
  it("registers itself in the card picker", () => {
    const cards = (window as unknown as { customCards: { type: string }[] }).customCards;
    expect(cards.some((c) => c.type === "vigie-card")).toBe(true);
  });
  it("validates the config", () => {
    const c = make();
    expect(() => c.setConfig({ type: "custom:vigie-card" })).not.toThrow();
    expect(() => c.setConfig({ type: "custom:vigie-card", types: ["dragon"] })).toThrow(/Unknown type/);
    expect(() => c.setConfig({ type: "custom:vigie-card", theme: "pink" })).toThrow(/theme/);
    expect(() => c.setConfig({ type: "custom:vigie-card", page_size: 5 })).toThrow(/page_size/);
  });
  it("copies the report without the Clipboard API (plain-http dashboards)", async () => {
    const c = make() as any;
    c.setConfig({ type: "custom:vigie-card" });
    document.body.appendChild(c);
    await c.updateComplete;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    let copied = "";
    (document as any).execCommand = (cmd: string) => {
      if (cmd === "copy") copied = (c.renderRoot.querySelector("textarea") as HTMLTextAreaElement).value;
      return true;
    };
    await c.copyReport();
    expect(copied).toContain("Vigie debug report");
    expect(c.renderRoot.querySelector("textarea")).toBeNull(); // cleaned up
    c.remove();
  });
  it("bulk change notices never close an open event; otherwise one soft refresh per 5 s", async () => {
    vi.useFakeTimers();
    const c = make() as any;
    c.setConfig({ type: "custom:vigie-card" });
    const reloads: unknown[] = [];
    c.reload = (o: unknown) => { reloads.push(o); return Promise.resolve(); };
    c.load = "ready";
    c.raw = [{ key: "a", ts: 1, day: "2026-12-14", types: [], thumbs: [], flags: [] }];
    c.expanded = "a";
    c.onPush({ kind: "bulk" });
    c.onPush({ kind: "bulk" });
    expect(c.pending).toBe(2);
    expect(c.expanded).toBe("a");
    c.expanded = undefined;
    c.pending = 0;
    for (let i = 0; i < 5; i++) c.onPush({ kind: "bulk" });
    vi.advanceTimersByTime(100);
    expect(reloads).toEqual([{ soft: true }]); // five notices, one refresh
    c.onPush({ kind: "bulk" });
    vi.advanceTimersByTime(4000);
    expect(reloads.length).toBe(1); // not before 5 s
    vi.advanceTimersByTime(1100);
    expect(reloads.length).toBe(2);
    vi.useRealTimers();
  });
  it("keeps a recording that lands while the list is loading", async () => {
    const c = make() as any;
    c.setConfig({ type: "custom:vigie-card" });
    const ev = (key: string, ts: number) => ({ key, ts, day: "2026-12-22", time: "", camera: "a", location: "a",
      types: [], thumbs: [], flags: [], thumbs_exp: 0, has_clip: true, duration: 5 });
    let push: (m: unknown) => void = () => undefined;
    let answer: (p: unknown) => void = () => undefined;
    c.api = {
      config: async () => ({ locations: [], types: [], index: {} }),
      events: () => new Promise((r) => { answer = r; }),
      subscribe: async (_f: unknown, cb: typeof push) => { push = cb; return async () => undefined; },
    };
    const loading = c.reload();
    push({ kind: "added", event: ev("late", 2000) }); // after the server built the list
    answer({ events: [ev("old", 1000)], next_cursor: null, has_more: false });
    await loading;
    expect(c.raw.map((e: any) => e.key)).toEqual(["late", "old"]);
  });
  it("puts alarm changes between the events, under their own day", async () => {
    const c = make() as any;
    c.setConfig({ type: "custom:vigie-card", language: "fr" });
    document.body.appendChild(c);
    const ev = (key: string, ts: number, day: string, o = {}) => ({ key, ts, day, time: "", camera: "a", location: "a",
      types: ["person"], thumbs: [{ id: ts, kind: "still", src: "/x" }], flags: [], thumbs_exp: 9e9, has_clip: true, duration: 5, ...o });
    const al = (id: number, ts: number, day: string, state: string) => ({ id, ts, day, time: "22:31", state, name: "Maison", who: "Paul" });
    c.load = "ready";
    c.raw = [ev("n", 3000, "2026-12-22", { description: "Une personne en rouge" }), ev("o", 1000, "2026-12-21")];
    c.alarms = [al(3, 4000, "2026-12-22", "triggered"), al(2, 2000, "2026-12-21", "armed_night"), al(1, 500, "2026-12-20", "disarmed")];
    const m = c.feedModel();
    expect(m.items.map((i: any) => i.id)).toEqual(
      ["d-2026-12-22", "a-3", "e-n", "d-2026-12-21", "a-2", "e-o", "d-2026-12-20", "a-1"]);
    expect([...m.firstOfDay]).toEqual(["a-3", "a-2", "a-1"]);
    expect([...m.lastOfDay]).toEqual(["e-n", "e-o", "a-1"]);
    const h = (i: number) => m.offsets[i + 1] - m.offsets[i];
    expect([h(1), h(2), h(5)]).toEqual([66, 208, 162]); // alarm, event with a description, event
    c.range = { first: 0, last: 9 };
    await c.updateComplete;
    const row = c.renderRoot.querySelector(".alarm.a-armed")!;
    expect(row.textContent).toContain("Alarme activée (nuit)");
    expect(row.textContent).toContain("22:31 • Maison • Paul");
    expect(c.renderRoot.querySelector(".desc")!.textContent).toContain("Une personne en rouge");
    c.onPush({ kind: "alarm", alarm: al(4, 5000, "2026-12-22", "disarmed") });
    c.onPush({ kind: "alarm", alarm: al(4, 5000, "2026-12-22", "disarmed") }); // twice: once
    expect(c.alarms.map((a: any) => a.id)).toEqual([4, 3, 2, 1]);
    c.remove();
  });
  it("offers the alarm filter only when an alarm is set up", () => {
    const c = make() as any;
    c.setConfig({ type: "custom:vigie-card" });
    c.sc = { locations: [], types: [], index: {} };
    expect(c.offered().types).not.toContain("alarm");
    c.sc = { ...c.sc, alarm: true };
    expect(c.offered().types).toContain("alarm");
  });
  it("hides the title by default and puts the calendar into the filter bar", async () => {
    const c = make() as any;
    c.setConfig({ type: "custom:vigie-card" });
    document.body.appendChild(c);
    await c.updateComplete;
    const root = c.renderRoot as ShadowRoot;
    expect(root.querySelector("h1")).toBeNull();
    expect(root.querySelector(".filterbar .tools button[aria-expanded]")).not.toBeNull();
    c.setConfig({ type: "custom:vigie-card", show_title: true });
    await c.updateComplete;
    expect(root.querySelector(".titlebar h1")).not.toBeNull();
    expect(root.querySelector(".titlebar .tools button[aria-expanded]")).not.toBeNull();
    expect(root.querySelector(".filterbar")).toBeNull();
    c.remove();
  });
  it("shows a smart-crop status badge per thumbnail, unless turned off", () => {
    const c = make() as any;
    c.setConfig({ type: "custom:vigie-card" });
    const host = document.createElement("div");
    for (const state of ["pending", "crop", "none", "error"]) {
      render(c.renderCropStatus({ id: 1, kind: "still", src: "/x", crop: state }), host);
      const badge = host.querySelector(`.cs.cs-${state}`)!;
      expect(badge).not.toBeNull();
      expect(badge.getAttribute("aria-label")).toBeTruthy();
    }
    render(c.renderCropStatus({ id: 1, kind: "still", src: "/x" }), host); // smart crops off
    expect(host.querySelector(".cs")).toBeNull();
    c.setConfig({ type: "custom:vigie-card", show_crop_status: false });
    render(c.renderCropStatus({ id: 1, kind: "still", src: "/x", crop: "crop" }), host);
    expect(host.querySelector(".cs")).toBeNull();
  });
  it("asks for the full width", () => {
    const c = make();
    expect(c.getGridOptions().columns).toBe("full");
    expect(c.getCardSize()).toBeGreaterThan(5);
  });
});
