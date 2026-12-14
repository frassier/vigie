/**
 * Screenshots for the visual review against the Netatmo references (docs/screens/<step>/).
 * STEP=2.2 npx playwright test screens --project=chrome-phone --project=chrome-desktop
 */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const STEP = process.env.STEP ?? "latest";
const DIR = `/work/docs/screens/${STEP}`;

test("timeline", async ({ page }, info) => {
  mkdirSync(DIR, { recursive: true });
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(1500); // thumbnails
  await c.screenshot({ path: `${DIR}/${info.project.name}-timeline.png` });
});
