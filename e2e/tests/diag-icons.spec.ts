/** Opt-in (PROFILE=1): screenshot of the icon candidates sheet written by tools/dev/icon_sheet.mjs. */
import { test } from "@playwright/test";

test("icon sheet", async ({ page }) => {
  test.skip(!process.env.PROFILE, "opt-in");
  await page.setViewportSize({ width: 900, height: 160 });
  await page.goto("file:///work/test-data/icons.html");
  await page.screenshot({ path: "/work/test-data/icons.png" });
});
