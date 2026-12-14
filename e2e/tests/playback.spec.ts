/**
 * Signed playback with seeking through the real integration (replaces the Spike 1 test).
 * Long 30 s clips with a running clock come from tools/gen_testdata.py.
 */
import { expect, test, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { env, HA_URL, wsCall } from "./helpers/ha";

const manifest = JSON.parse(readFileSync("/media/.vigie-testpool/manifest.json", "utf8"));
const longClips: string[] = manifest.odd_cases.filter((c: any) => c.expect.long).map((c: any) => c.name);
const key = (name: string) => createHash("sha1").update(name).digest("hex").slice(0, 16);
const h264Long = key(longClips.find((n) => n.startsWith("Garage"))!);
const hevcLong = key(longClips.find((n) => n.startsWith("Reolink"))!);

async function sign(eventKey: string, what: "clip" | "download" = "clip"): Promise<string> {
  const r = await wsCall<{ url: string }>(env().HA_TOKEN, { type: "vigie/sign", key: eventKey, what });
  return HA_URL + r.url;
}

async function playAndSeek(page: Page, url: string, to: number) {
  await page.setContent(`<video id="v" muted playsinline preload="metadata" src="${url}"></video>`);
  return await page.evaluate(async (to) => {
    const v = document.getElementById("v") as HTMLVideoElement;
    const wait = (ev: string, ms = 15_000) =>
      new Promise<void>((res, rej) => {
        const t = setTimeout(() => rej(new Error(`timeout waiting for ${ev}`)), ms);
        v.addEventListener(ev, () => { clearTimeout(t); res(); }, { once: true });
        v.addEventListener("error", () => { clearTimeout(t); rej(new Error(`media error ${v.error?.code}`)); }, { once: true });
      });
    if (v.readyState < 1) await wait("loadedmetadata");
    await v.play();
    await new Promise((r) => setTimeout(r, 800));
    v.currentTime = to;
    await wait("seeked");
    await new Promise((r) => setTimeout(r, 1200));
    return { duration: v.duration, currentTime: v.currentTime, error: v.error?.code ?? null };
  }, to);
}

test("Range bytes=0-1 through a signed clip link gives 206", async ({ request }) => {
  const r = await request.get(await sign(h264Long), { headers: { Range: "bytes=0-1" } });
  expect(r.status()).toBe(206);
  expect((await r.body()).length).toBe(2);
});

test("download link sends Content-Disposition", async ({ request }) => {
  const r = await request.get(await sign(h264Long, "download"));
  expect(r.status()).toBe(200);
  expect(r.headers()["content-disposition"]).toContain("attachment;");
});

test("H.264 clip plays and seeks to 80%", async ({ page }) => {
  const s = await playAndSeek(page, await sign(h264Long), 24);
  expect(s.error).toBeNull();
  expect(Math.round(s.duration)).toBe(30);
  expect(s.currentTime).toBeGreaterThanOrEqual(24);
});

test("HEVC doorbell clip plays where HEVC is supported", async ({ page, browserName }) => {
  const supported = await page.evaluate(() =>
    !!document.createElement("video").canPlayType('video/mp4; codecs="hvc1.1.6.L150.90"'));
  test.skip(!supported, `${browserName} has no HEVC decoder here (the card shows the format message)`);
  const s = await playAndSeek(page, await sign(hevcLong), 24);
  expect(s.error).toBeNull();
  expect(s.currentTime).toBeGreaterThanOrEqual(24);
});
