/** Two-pane desktop + keyboard only (ROADMAP 2.8, P11). */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const STEP = process.env.STEP ?? "latest";

test.beforeEach(({}, info) => test.skip(!info.project.name.includes("desktop"), "desktop layout"));

const st = (page: import("@playwright/test").Page) => card(page).evaluate((c: any) => ({
  selected: c.selected, keys: c.events.slice(0, 50).map((e: any) => e.key), calOpen: c.calOpen,
  confirm: !!c.confirm, focused: (c.shadowRoot.activeElement as HTMLElement | null)?.dataset?.key ?? null,
  focusTag: c.shadowRoot.activeElement?.tagName ?? null,
}));

test("P11: everything with the keyboard; detail pane", async ({ page }, info) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".detail vigie-player")).toBeVisible({ timeout: 20_000 });
  let s = await st(page);
  expect(s.selected).toBe(s.keys[0]); // first event auto-selected
  await page.waitForTimeout(1200);
  mkdirSync(`/work/docs/screens/${STEP}`, { recursive: true });
  await c.screenshot({ path: `/work/docs/screens/${STEP}/${info.project.name}-split.png` });

  // Tab from the filters reaches the list (roving tabindex: exactly one row is tabbable)
  await expect(c.locator('.ev[tabindex="0"]')).toHaveCount(1);
  await c.locator('.ev[tabindex="0"]').focus();
  const outline = await c.locator('.ev[tabindex="0"]').evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none"); // visible focus

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("j");
  s = await st(page);
  expect(s.selected).toBe(s.keys[2]);
  expect(s.focused).toBe(s.keys[2]);
  await expect(c.locator(".detail .etitle")).toBeVisible();
  await page.keyboard.press("k");
  expect((await st(page)).selected).toBe(s.keys[1]);
  await page.keyboard.press("End");
  s = await st(page);
  expect(s.selected).not.toBe(s.keys[1]);
  await page.keyboard.press("Home");
  s = await st(page);
  expect(s.selected).toBe(s.keys[0]);

  // Enter focuses the player; Space toggles, m unmutes
  await page.keyboard.press("Enter");
  const video = c.locator(".detail vigie-player video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0.2), { timeout: 15_000 }).toBe(true);
  await page.keyboard.press(" ");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.keyboard.press("m");
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(false);

  // back to the list, then the shortcuts
  await c.locator('.ev[tabindex="0"]').focus();
  await page.keyboard.press("c");
  await expect(c.locator("vigie-calendar")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(c.locator("vigie-calendar")).toHaveCount(0);
  await page.keyboard.press("Delete");
  await expect(c.locator(".dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(c.locator(".dialog")).toHaveCount(0);
  const dl = page.waitForEvent("download");
  await page.keyboard.press("d");
  expect((await dl).suggestedFilename()).toMatch(/\.mp4$/);
});
