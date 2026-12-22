/** A tap on a thumbnail opens and plays its video (user, 2026-12-22), on one and two panes. */
import { expect, test } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";

type Target = { key: string; clip: string; i: number };

/** The first rows of the feed whose picture leads to a playable H.264 clip. */
const targets = (h: any): Target[] => h.events.slice(0, 40).flatMap((e: any) => {
  const m = (e.members ?? [e]).find((x: any) => x.has_clip && x.codec === "h264" && x.thumbs.length);
  return m ? [{ key: e.key, clip: m.key, i: e.thumbs.findIndex((t: any) => t.id === m.thumbs[0].id) }] : [];
});

test("tapping a thumbnail plays its video, on screen", async ({ page }, info) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  const desktop = info.project.name.includes("desktop");
  const player = c.locator(desktop ? ".detail vigie-player" : ".ev.expanded vigie-player");
  const list = await c.evaluate(targets);
  expect(list.length).toBeGreaterThan(3);
  // the 4th comes while the 2nd is open above it: that one closes and the list moves up
  for (const t of [list[1], list[3]]) {
    const row = c.locator(`.ev[data-key="${t.key}"]`);
    // only rows near the screen exist: scroll there like a finger would
    await c.evaluate((h: any, k: string) => h.scrollToIndex(h.feedModel().index.get(k)), t.key);
    await row.locator(".thumbs button.thumb").nth(t.i).click();
    await expect.poll(() => player.evaluate((p: any) => p.ev.key)).toBe(t.clip);
    const video = player.locator("video");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.2);
    await expect(player).toBeInViewport({ ratio: 0.95 });
    await expect(row).toBeInViewport();
  }
  await expect(c.locator("vigie-player video[src]")).toHaveCount(1);
});

test("a picture without a video opens full size", async ({ page }) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  // turn the first row into a still-only event (the server's data stays as it is)
  await c.evaluate((h: any) => {
    const top = new Set((h.events[0].members ?? [h.events[0]]).map((m: any) => m.key));
    h.raw = h.raw.map((e: any) => (top.has(e.key) ? { ...e, has_clip: false } : e));
  });
  await c.locator(".ev").first().locator(".thumbs button.thumb").first().click();
  await expect(c.locator(".lightbox img")).toBeVisible();
  await expect(c.locator(".ev.expanded")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(c.locator(".lightbox")).toHaveCount(0);
});

test("detail pane: a picture plays the video, it never opens full size", async ({ page }, info) => {
  test.skip(!info.project.name.includes("desktop"), "two panes only");
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  const t = await c.evaluate((h: any) => {
    const e = h.events.find((x: any) => x.has_clip && x.codec === "h264" && x.thumbs[0]?.kind === "still");
    h.selected = e.key;
    return e.key as string;
  });
  const player = c.locator(".detail vigie-player");
  const video = player.locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5);
  await player.evaluate((p: any) => p.pause());
  await c.locator(".detail .stills button.thumb").first().click();
  await expect.poll(() => player.evaluate((p: any) => p.isPlaying), { timeout: 10_000 }).toBe(true);
  expect(await c.evaluate((h: any) => h.selected)).toBe(t);
  await expect(c.locator(".lightbox")).toHaveCount(0);
});
