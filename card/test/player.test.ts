import { describe, expect, it, vi } from "vitest";
import { Diag } from "../src/diag";
import { translator } from "../src/i18n";
import { VigiePlayer } from "../src/player";
import type { VgEvent } from "../src/types";

const ev: VgEvent = {
  key: "k1", ts: 0, day: "2026-12-14", time: "10:00", camera: "Garage", location: "cour",
  types: ["person"], has_clip: true, duration: 30, square: false, codec: "h264", thumbs: [],
  thumbs_exp: 0, flags: [],
};

async function mount() {
  const sign = vi.fn(async () => ({ url: `/api/vigie/clip/1?authSig=${Math.random()}`, expires_at: Date.now() / 1000 + 3600 }));
  const p = document.createElement("vigie-player") as VigiePlayer;
  Object.assign(p, { ev, api: { sign }, diag: new Diag(), t: translator("fr") });
  document.body.appendChild(p);
  await p.updateComplete;
  const video = p.shadowRoot!.querySelector("video")!;
  video.play = vi.fn(async () => undefined);
  video.load = vi.fn();
  return { p, sign, video };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("vigie-player", () => {
  it("signs on play, re-signs ONCE on a media error, then shows the error", async () => {
    const { p, sign, video } = await mount();
    await p.play();
    expect(sign).toHaveBeenCalledTimes(1);
    expect(video.getAttribute("src")).toContain("authSig=");
    video.dispatchEvent(new Event("error"));
    await flush();
    await flush();
    expect(sign).toHaveBeenCalledTimes(2); // one re-sign
    video.dispatchEvent(new Event("error"));
    await flush();
    await p.updateComplete;
    expect(sign).toHaveBeenCalledTimes(2); // never a loop (failed links count as failed logins)
    expect(p.shadowRoot!.querySelector(".msg")?.textContent).toContain("Impossible de lire la vidéo");
    p.remove();
  });

  it("only one player holds a video at a time", async () => {
    const a = await mount();
    const b = await mount();
    await a.p.play();
    expect(VigiePlayer.active).toBe(a.p);
    await b.p.play();
    expect(VigiePlayer.active).toBe(b.p);
    expect(a.video.getAttribute("src")).toBeNull(); // unloaded
    a.p.remove();
    b.p.remove();
  });

  it("a link that arrives after the clip changed never plays", async () => {
    const { p, video } = await mount();
    const answers: Record<string, (v: unknown) => void> = {};
    p.api = { sign: (key: string) => new Promise((r) => { answers[key] = r; }) } as never;
    const link = (k: string) => ({ url: `/api/vigie/clip/${k}`, expires_at: Date.now() / 1000 + 3600 });
    const first = p.play();
    p.ev = { ...ev, key: "k2" };
    await p.updateComplete;
    const second = p.play();
    answers.k2(link("k2"));
    await second;
    answers.k1(link("k1")); // the slow one, last
    await first;
    expect(video.getAttribute("src")).toBe("/api/vigie/clip/k2");
    p.remove();
  });

  it("offers the play button when the device refuses to start by itself", async () => {
    const { p, video } = await mount();
    video.play = vi.fn(async () => { throw new DOMException("tap first", "NotAllowedError"); });
    await p.play();
    await p.updateComplete;
    expect(p.shadowRoot!.querySelector(".play")).not.toBeNull();
    expect(p.shadowRoot!.querySelector(".spin")).toBeNull(); // no endless spinner
    p.remove();
  });

  it("unloads when removed from the page", async () => {
    const { p, video } = await mount();
    await p.play();
    p.remove();
    expect(video.getAttribute("src")).toBeNull();
    expect(VigiePlayer.active).toBeUndefined();
  });
});
