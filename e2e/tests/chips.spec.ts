/**
 * Every filter must be reachable without scrolling a row of chips (user reports 2026-12-14 and
 * 12-15): two panes show all chips (they wrap); one column shows two dropdowns, cameras and
 * detections, each a list where several can be ticked.
 */
import { expect, test, type Locator } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const STEP = process.env.STEP ?? "latest";
const URL = "/dashboard-cameras/fil-actualite";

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

const raw = (c: Locator) => c.evaluate((h: any) => h.raw.map((e: any) => ({ location: e.location, types: e.types })));

test("two panes: the chips wrap and are all visible", async ({ page }, info) => {
  test.skip(!info.project.name.includes("desktop"), "desktop layout");
  await page.setViewportSize({ width: 1100, height: 850 });
  await openSignedIn(page, URL);
  const c = card(page);
  await expect(c.locator(".chip").first()).toBeVisible({ timeout: 20_000 });
  await expect(c.locator("ha-card.split")).toHaveCount(1);
  await expect(c.locator(".dropdowns")).toHaveCount(0);
  expect(await c.locator(".chip").count()).toBeGreaterThanOrEqual(10);
  expect(await chipsOutside(c)).toEqual([]);
});

test("one column: two dropdowns, several cameras and detections at once", async ({ page }, info) => {
  if (info.project.name.includes("desktop")) await page.setViewportSize({ width: 700, height: 850 });
  await openSignedIn(page, URL);
  await page.evaluate(() => localStorage.removeItem(`vigie.filters.${location.pathname}`));
  await page.goto(page.url().split("#")[0]);
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await expect(c.locator("ha-card.split")).toHaveCount(0);
  await expect(c.locator(".chips")).toHaveCount(0);
  const [cams, dets] = [c.locator(".dd").nth(0), c.locator(".dd").nth(1)];
  await expect(cams).toHaveText(/Caméras/);
  await expect(dets).toHaveText(/Détections/);

  await cams.click();
  const panel = c.locator(".ddpanel");
  await expect(panel).toBeVisible();
  // every camera is listed and fully inside the card: nothing to scroll sideways
  const rows = panel.locator("button");
  expect(await rows.count()).toBeGreaterThanOrEqual(5);
  const cb = (await c.locator("ha-card").boundingBox())!;
  const pb = (await panel.boundingBox())!;
  expect(pb.x).toBeGreaterThanOrEqual(cb.x);
  expect(pb.x + pb.width).toBeLessThanOrEqual(cb.x + cb.width + 0.5);
  await expect(rows.first()).toBeFocused(); // keyboard users land in the list

  await panel.locator("button", { hasText: "Sonnette" }).click();
  await panel.locator("button", { hasText: "Cour" }).click();
  await expect(panel.locator("button", { hasText: "Sonnette" })).toHaveAttribute("aria-checked", "true");
  await expect(panel).toBeVisible(); // stays open for the next tick
  mkdirSync(`/work/docs/screens/${STEP}`, { recursive: true });
  await page.screenshot({ path: `/work/docs/screens/${STEP}/${info.project.name}-dropdown.png` });
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(cams).toBeFocused();
  await expect(cams).toHaveText(/Sonnette \+1|Cour \+1/);
  await expect.poll(async () => (await raw(c)).every((e: any) => ["sonnette", "cour"].includes(e.location))).toBe(true);
  expect(page.url()).toMatch(/vigie=l:[a-z,]*sonnette/);

  await dets.click();
  await panel.locator("button", { hasText: "Personne" }).click();
  await c.locator(".menu-catcher").click({ position: { x: 5, y: 600 } }); // a tap outside closes it
  await expect(panel).toHaveCount(0);
  await expect(dets).toHaveText(/Personne/);
  await expect.poll(async () => (await raw(c)).every((e: any) => e.types.includes("person"))).toBe(true);

  // "Toutes les caméras" clears that list only
  await cams.click();
  await panel.locator("button.all").click();
  await page.keyboard.press("Escape");
  await expect(cams).toHaveText(/Caméras/);
  await expect(dets).toHaveText(/Personne/);
});
