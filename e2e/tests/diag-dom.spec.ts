/** Diagnostic: how many elements does the feed hold, shallow vs deep in a long list? */
import { expect, test } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";

test("feed DOM size", async ({ page }) => {
  test.skip(!process.env.PROFILE, "set PROFILE=1");
  test.setTimeout(200_000);
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  const count = () => card(page).locator(".feed").evaluate((f: HTMLElement) => ({
    children: f.children.length,
    rows: f.querySelectorAll(".ev").length,
    all: f.querySelectorAll("*").length,
    hidden: [...f.children].filter((c) => (c as HTMLElement).style.display === "none"
      || (c as HTMLElement).style.visibility === "hidden").length,
  }));
  console.log("shallow", JSON.stringify(await count()));
  await card(page).locator(".feed").evaluate(async (feed: HTMLElement) => {
    const host = (feed.getRootNode() as ShadowRoot).host as any;
    while (host.events.length < 9000 && host.hasMore) {
      feed.scrollTop = feed.scrollHeight;
      await new Promise((r) => setTimeout(r, 40));
    }
    feed.scrollTop = feed.scrollHeight / 2;
    await new Promise((r) => setTimeout(r, 1000));
  });
  console.log("deep", JSON.stringify(await count()));
});
