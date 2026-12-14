/** Opt-in (PROFILE=1): which thumbnails load before the first scroll, and is any loaded twice? */
import { expect, test } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";

test("P7 detail", async ({ page }, info) => {
  test.skip(!process.env.PROFILE || !info.project.name.includes("phone"), "opt-in, phone");
  const seen: string[] = [];
  page.on("response", (r) => {
    const m = /\/api\/vigie\/(still|poster)\/([^?]+)/.exec(r.url());
    if (m && r.status() === 200) seen.push(`${m[1]}/${m[2]}`);
  });
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(2500);
  const rows = await card(page).evaluate((h) => [...h.shadowRoot!.querySelectorAll(".ev")].map((e) => {
    const r = e.getBoundingClientRect();
    return `${Math.round(r.top)}..${Math.round(r.bottom)} thumbs=${e.querySelectorAll(".thumb img").length}`;
  }));
  console.log("requests", seen.length, "unique", new Set(seen).size, JSON.stringify(seen));
  console.log("viewport", page.viewportSize()?.height, "rows", JSON.stringify(rows));
});
