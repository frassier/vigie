/**
 * Every filter chip must be reachable with a mouse (user report 2026-12-14: on a computer the
 * chips past the right edge couldn't be reached: no swipe, hidden scrollbar).
 */
import { expect, test, type Locator } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";

test.beforeEach(({}, info) => test.skip(!info.project.name.includes("desktop"), "mouse layouts"));

async function chipsOutside(c: Locator): Promise<string[]> {
  return c.evaluate((host) => {
    const root = host.shadowRoot!;
    const row = root.querySelector<HTMLElement>(".chips")!.getBoundingClientRect();
    return [...root.querySelectorAll<HTMLElement>(".chips .chip")]
      .filter((ch) => {
        const b = ch.getBoundingClientRect();
        return b.right > row.right + 0.5 || b.left < row.left - 0.5;
      })
      .map((ch) => ch.textContent!.trim());
  });
}

test("two panes: the chips wrap and are all visible", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".chip").first()).toBeVisible({ timeout: 20_000 });
  await expect(c.locator("ha-card.split")).toHaveCount(1);
  expect(await c.locator(".chip").count()).toBeGreaterThanOrEqual(10);
  expect(await chipsOutside(c)).toEqual([]);
});

test("one pane with a mouse: the wheel scrolls the chips to the last one", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 850 });
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".chip").first()).toBeVisible({ timeout: 20_000 });
  await expect(c.locator("ha-card.split")).toHaveCount(0);
  const hidden = await chipsOutside(c);
  expect(hidden.length).toBeGreaterThan(0); // the row overflows at this width
  const box = (await c.locator(".chips").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 200);
  await page.waitForTimeout(300);
  const last = c.locator(".chips .chip").last();
  const lb = (await last.boundingBox())!;
  expect(lb.x + lb.width).toBeLessThanOrEqual(box.x + box.width + 1);
  // the feed itself didn't scroll while the chips did
  expect(await c.evaluate((h) => h.shadowRoot!.querySelector(".feed")!.scrollTop)).toBe(0);
});
