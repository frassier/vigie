/** Diagnostic (not part of the suite's criteria): CPU profile of a fling scroll, top self-time. */
import { expect, test } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";

test("profile fling scroll", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium" || !process.env.PROFILE, "set PROFILE=1");
  test.setTimeout(120_000);
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
  await cdp.send("Profiler.start");
  await card(page).locator(".feed").evaluate(async (feed: HTMLElement) => {
    if (process.env.DEEP) {} // placeholder: replaced below
  }).catch(() => undefined);
  if (process.env.DEEP) {
    await card(page).locator(".feed").evaluate(async (feed: HTMLElement) => {
      const host = (feed.getRootNode() as ShadowRoot).host as any;
      while (host.events.length < 9000 && host.hasMore) {
        feed.scrollTop = feed.scrollHeight;
        await new Promise((r) => setTimeout(r, 40));
      }
      feed.scrollTop = feed.scrollHeight / 2;
      await new Promise((r) => setTimeout(r, 1000));
    });
  }
  await cdp.send("Profiler.stop").catch(() => undefined);
  await cdp.send("Profiler.start");
  await card(page).locator(".feed").evaluate(async (feed: HTMLElement) => {
    const t0 = performance.now();
    let last = t0;
    let v = 6;
    let pos = feed.scrollTop;
    await new Promise<void>((done) => {
      const step = (now: number) => {
        const dt = now - last;
        last = now;
        pos += v * dt;
        v *= Math.pow(0.998, dt);
        if (v < 0.3) v = 6;
        feed.scrollTop = pos;
        if (now - t0 > 15_000) return done();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  });
  const { profile } = await cdp.send("Profiler.stop");
  const byId = new Map(profile.nodes.map((n: any) => [n.id, n]));
  const self = new Map<string, number>();
  const dt = profile.timeDeltas as number[];
  (profile.samples as number[]).forEach((id, i) => {
    const n: any = byId.get(id);
    const f = n.callFrame;
    const url = (f.url || "").split("/").pop()?.split("?")[0];
    const k = `${f.functionName || "(anon)"} ${url}:${f.lineNumber}`;
    self.set(k, (self.get(k) ?? 0) + (dt[i] ?? 0));
  });
  const total = [...self.values()].reduce((a, b) => a + b, 0);
  const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25)
    .map(([k, v]) => `${(100 * v / total).toFixed(1).padStart(5)}%  ${k}`);
  console.log(top.join("\n"));
});
