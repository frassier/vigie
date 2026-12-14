/** P14: after following INSTALL.md on a fresh HA (tools/dev/fresh_install.ps1), the card works. */
import { expect, test } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";

test("fresh install: the view shows events and plays a clip", async ({ page }) => {
  test.skip(!process.env.HA_URL?.includes("ha-fresh"), "run by tools/dev/fresh_install.ps1");
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 60_000 });
  // default: no title; the calendar sits in the filter bar
  await expect(c.locator(".filterbar .tools .iconbtn").first()).toBeVisible();
  await c.locator(".ev button.chev").first().click();
  await c.locator("vigie-player .play").click();
  await expect.poll(() => c.locator("vigie-player video").evaluate((v: HTMLVideoElement) => v.currentTime),
                    { timeout: 20_000 }).toBeGreaterThan(0.3);
});
