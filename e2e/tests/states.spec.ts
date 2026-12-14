/** Every state, screenshotted at phone and desktop (ROADMAP 2.9, P9). States are injected into the
 *  live card (fault injection), so each one is rendered by the real component in the real dashboard. */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const STEP = process.env.STEP ?? "latest";
const DIR = `/work/docs/screens/${STEP}/states`;

const STATES: Record<string, string> = {
  loading: `c.load = "loading"; c.showSkeleton = true;`,
  indexing: `c.sc = { ...c.sc, index: { phase: "scanning", progress: 42 } };`,
  empty_none: `c.hasMore = false; c.events = []; c.filters = { locations: [], types: [] };`,
  empty_filters: `c.hasMore = false; c.events = []; c.filters = { locations: ["abri"], types: ["package"] };`,
  // jumped to a day that the current filters leave empty: older events follow, with a note
  empty_day: `c.hasMore = false; c.filters = { ...c.filters, day_to: "2026-12-01" };
              c.events = c.events.slice(0, 4).map(e => ({ ...e, day: "2026-11-30" }));`,
  connection_lost: `c.connLost = true;`,
  integration_missing: `c.load = "error"; c.loadError = "error.integration_missing";`,
  load_error: `c.load = "error"; c.loadError = "not_ready";`,
  toast: `c.showToast(c.t("move_failed"));`,
};

for (const [name, js] of Object.entries(STATES)) {
  test(`state: ${name}`, async ({ page }, info) => {
    mkdirSync(DIR, { recursive: true });
    await openSignedIn(page, "/dashboard-cameras/fil-actualite");
    const c = card(page);
    await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
    await c.evaluate((el: any, code: string) => {
      el.unsub?.(); // freeze: no live pushes while we stage the state
      new Function("c", code)(el);
    }, js);
    await page.waitForTimeout(400);
    const text = await c.evaluate((el: any) => el.shadowRoot.textContent as string);
    expect(text).not.toMatch(/Traceback|undefined|\[object Object\]|Error:/); // P10: no raw strings
    await c.screenshot({ path: `${DIR}/${info.project.name}-${name}.png` });
  });
}

test("state: media error in the player", async ({ page }, info) => {
  test.skip(info.project.name.includes("desktop"), "phone: inline player");
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  const row = c.locator(".ev:has(button.chev)").first();
  await row.locator("button.chev").click();
  await c.locator("vigie-player").evaluate((p: any) => p.fail("player.error", "injected"));
  await expect(c.locator("vigie-player .msg")).toContainText("Impossible de lire la vidéo");
  await expect(c.locator("vigie-player .msg button")).toHaveCount(2); // Réessayer + Télécharger
  await c.screenshot({ path: `${DIR}/${info.project.name}-media_error.png` });
});
