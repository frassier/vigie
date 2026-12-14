/** Debug overlay (ROADMAP 2.11): 5 taps, contents, and a report safe to send. */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const STEP = process.env.STEP ?? "latest";

test.beforeEach(({}, info) => test.skip(!info.project.name.startsWith("chrome"), "clipboard permissions: Chrome"));

test("5 taps open it; the copied report has no links, tokens or file names", async ({ page }, info) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  // something interesting to report: open a clip
  if (!info.project.name.includes("desktop")) {
    await c.locator(".ev button.chev").first().click();
    await c.locator("vigie-player .play").click();
    await page.waitForTimeout(1500);
  }
  // the title is hidden by default (show_title): 5 taps on a day heading open the overlay
  for (let i = 0; i < 5; i++) await c.locator(".dayhead").first().click({ delay: 20 });
  const dbg = c.locator(".debug");
  await expect(dbg).toBeVisible();
  await expect(dbg).toContainText("first_events");
  await expect(dbg).toContainText("vigie/events");
  await expect(dbg).toContainText(/ready|probing|scanning/); // index status from vigie/status
  mkdirSync(`/work/docs/screens/${STEP}`, { recursive: true });
  await c.screenshot({ path: `/work/docs/screens/${STEP}/${info.project.name}-debug.png` });
  // http (not a secure context) has no Clipboard API: capture what the card copies
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true, value: { writeText: async (t: string) => { (window as any).__copied = t; } },
    });
  });
  await dbg.locator("button", { hasText: "Copier le rapport" }).click();
  await expect(c.locator(".toast")).toContainText("Rapport copié");
  const report = await page.evaluate(() => (window as any).__copied as string);
  expect(report).toContain("Vigie debug report");
  expect(report).toContain("first_events");
  expect(report).not.toMatch(/https?:|authSig|access_token|\/api\/|\/media\/|\.mp4|\.jpg|Garage|Terrasse_00|Doorbell/);
  // five more taps close it
  for (let i = 0; i < 5; i++) await c.locator(".dayhead").first().click({ delay: 20 });
  await expect(dbg).toHaveCount(0);
});
