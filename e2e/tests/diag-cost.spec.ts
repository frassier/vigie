/** What scrolling costs the card, in CPU time of the page's main thread per 1,000 frames. Unlike
 *  frames per second (perf.spec.ts, P2), it barely depends on what else the PC is doing, so it's the
 *  way to compare two builds: CARD_FILE=/path/vigie-card.js npx playwright test diag-cost */
import { expect, test } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";

test("scroll cost", async ({ page }, info) => {
  test.skip(!process.env.CARD_FILE || info.project.name !== "chrome-phone", "on request only");
  test.setTimeout(180_000);
  await page.route(/vigie-card\.js/, (rt) => rt.fulfill({ path: process.env.CARD_FILE!, contentType: "text/javascript" }));
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await c.evaluate(async (h: any) => {
    const feed = h.shadowRoot.querySelector(".feed");
    while (h.events.length < 3000 && h.hasMore) {
      feed.scrollTop = feed.scrollHeight;
      await new Promise((r) => setTimeout(r, 40));
    }
    feed.scrollTop = 100_000;
    await new Promise((r) => setTimeout(r, 1500));
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable", { timeDomain: "threadTicks" });
  const read = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const a = await read();
  // the same distance every time: 60 px per frame, 800 frames, whatever the frame rate
  await c.evaluate((h: any) => new Promise<void>((done) => {
    const feed = h.shadowRoot.querySelector(".feed");
    let n = 0;
    const step = () => { feed.scrollTop += 60; if (++n < 800) requestAnimationFrame(step); else done(); };
    requestAnimationFrame(step);
  }));
  const b = await read();
  const ms = (k: string) => Math.round(1000 * (b[k] - a[k]) / 0.8);
  console.log("cost", JSON.stringify({ task: ms("TaskDuration"), script: ms("ScriptDuration"),
                                       layout: ms("LayoutDuration"), style: ms("RecalcStyleDuration") }));
});
