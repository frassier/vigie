/** Links from notifications: `#vigie=e:<key>` opens and plays that clip (user, 2026-12-22). */
import { expect, test, type Page } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";
import { env, wsCall } from "./helpers/ha";

const PATH = "/dashboard-cameras/fil-actualite";
type Ev = { key: string; codec: string; has_clip: boolean; location: string };

/** A playable clip far below the first page, and one near the top. */
async function clips(): Promise<{ deep: Ev; top: Ev }> {
  const { events } = await wsCall<{ events: Ev[] }>(env().HA_TOKEN, { type: "vigie/events", limit: 200 });
  const ok = (e: Ev) => e.has_clip && e.codec === "h264";
  return { deep: events.slice(150).find(ok)!, top: events.slice(2, 40).find(ok)! };
}

async function plays(page: Page, key: string) {
  const player = card(page).locator("vigie-player");
  await expect.poll(() => player.evaluate((p: any) => p.ev.key).catch(() => ""), { timeout: 20_000 }).toBe(key);
  await expect.poll(() => player.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 })
    .toBeGreaterThan(0.2);
  await expect(player).toBeInViewport({ ratio: 0.9 });
  expect(page.url()).not.toContain("e:"); // one shot: a reload doesn't open it again
}

test("a link opens and plays its clip, even filtered out and far down; then another, page open", async ({ page }) => {
  const { deep, top } = await clips();
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v),
    [`vigie.filters.${PATH}`, "l:nowhere"] as const); // a saved filter that hides everything
  await openSignedIn(page, `${PATH}#vigie=e:${deep.key}`);
  await plays(page, deep.key);
  expect(await page.evaluate((k) => localStorage.getItem(k), `vigie.filters.${PATH}`)).toBe("l:nowhere"); // kept
  // the way Home Assistant navigates when a notification is tapped with the page already open
  await page.evaluate((h) => {
    history.pushState(null, "", h);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }, `${PATH}#vigie=e:${top.key}`);
  await plays(page, top.key);
});

test("a link to a clip that is gone says so and shows the feed", async ({ page }) => {
  await openSignedIn(page, `${PATH}#vigie=e:0000000000000000`);
  const c = card(page);
  await expect(c.locator(".toast")).toContainText("n'est plus disponible", { timeout: 20_000 });
  await expect(c.locator(".ev").first()).toBeVisible();
});
