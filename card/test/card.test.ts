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
