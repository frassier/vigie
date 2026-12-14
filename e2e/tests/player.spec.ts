/** Expand + player (ROADMAP 2.4): play, seek, mute, one video at a time (P8), HEVC handling. */
import { expect, test, type Locator } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const manifest = JSON.parse(readFileSync("/media/.vigie-testpool/manifest.json", "utf8"));
const long: string[] = manifest.odd_cases.filter((c: any) => c.expect.long).map((c: any) => c.name);
const key = (n: string) => createHash("sha1").update(n).digest("hex").slice(0, 16);
const H264 = key(long.find((n) => n.startsWith("Garage"))!);
const HEVC = key(long.find((n) => n.startsWith("Reolink"))!);
const STEP = process.env.STEP ?? "latest";

// Inline expansion is the phone layout; on desktop events open in the side pane (detail.spec.ts).
test.beforeEach(({}, info) => test.skip(info.project.name.includes("desktop"), "phone layout only"));

async function expand(c: Locator, k: string) {
  const row = c.locator(`.ev[data-key="${k}"]`);
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.locator("button[aria-expanded]").click();
  await expect(row.locator("vigie-player")).toBeVisible();
  return row;
}

test("expand, play, seek, mute; screenshot vs refs 03/04", async ({ page }, info) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  const row = await expand(c, H264);
  await page.waitForTimeout(800);
  mkdirSync(`/work/docs/screens/${STEP}`, { recursive: true });
  await c.screenshot({ path: `/work/docs/screens/${STEP}/${info.project.name}-expanded.png` });
  await row.locator("vigie-player .play").click();
  const video = row.locator("vigie-player video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5);
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true); // muted by default
  // seek by clicking the progress bar at 80%
  const bar = row.locator("vigie-player .bar");
  const box = (await bar.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 10_000 }).toBeGreaterThan(22);
  await row.locator("vigie-player .mute").click();
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(false);
  await page.waitForTimeout(500);
  await c.screenshot({ path: `/work/docs/screens/${STEP}/${info.project.name}-playing.png` });
});

test("P8: at most one video loaded at a time", async ({ page }) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  const keys = await c.locator(".ev").evaluateAll((els) =>
    els.map((e) => (e as HTMLElement).dataset.key!).filter(Boolean).slice(0, 5));
  let maxLoaded = 0;
  for (const k of keys) {
    const row = c.locator(`.ev[data-key="${k}"]`);
    if (!(await row.locator("button[aria-expanded]").count())) continue;
    await row.locator("button[aria-expanded]").click();
    const play = row.locator("vigie-player .play");
    if (await play.count()) await play.click();
    await page.waitForTimeout(700);
    maxLoaded = Math.max(maxLoaded, await c.locator("vigie-player video[src]").count());
  }
  expect(maxLoaded).toBeLessThanOrEqual(1);
});

test("HEVC doorbell clip: plays where supported, clear message otherwise", async ({ page, browserName }) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  const row = await expand(c, HEVC);
  await row.locator("vigie-player .play").click();
  const supported = await page.evaluate(() =>
    !!document.createElement("video").canPlayType('video/mp4; codecs="hvc1.1.6.L150.90"'));
  if (supported) {
    const video = row.locator("vigie-player video");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5);
  } else {
    await expect(row.locator("vigie-player .msg")).toContainText(/Format non pris en charge|can't play this format/);
    await expect(row.locator("vigie-player .msg button", { hasText: /Télécharger|Download/ })).toBeVisible();
  }
  test.info().annotations.push({ type: "hevc", description: `${browserName}: ${supported}` });
});
