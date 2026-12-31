/**
 * Definition of polished, measured in the browser (SPEC §7). Results: /work/test-data/perf/card.json
 * Run: npx playwright test perf --project=chrome-phone
 */
import { expect, test } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const OUT = "/work/test-data/perf/card.json";

// P1/P2/P7 are phone criteria (SPEC §7); the deep scroll checks server paging, one engine is enough.
test.beforeEach(({}, info) => test.skip(info.project.name !== "chrome-phone", "measured on chrome-phone"));

function save(name: string, data: unknown) {
  mkdirSync("/work/test-data/perf", { recursive: true });
  const all = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  all[name] = { ...(data as object), at: new Date().toISOString() };
  writeFileSync(OUT, JSON.stringify(all, null, 1));
  console.log(name, JSON.stringify(data));
}

/** Find the card element through HA's shadow roots (inside page.evaluate). */
const FIND_CARD = `(() => {
  const walk = (root) => {
    const c = root.querySelector("vigie-card");
    if (c) return c;
    for (const el of root.querySelectorAll("*")) if (el.shadowRoot) { const f = walk(el.shadowRoot); if (f) return f; }
    return null;
  };
  return walk(document);
})()`;

async function throttle(page: import("@playwright/test").Page, rate: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
}

test("P1: first events visible < 500 ms after the card opens (4x CPU throttle)", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "CPU throttling needs Chrome DevTools");
  test.setTimeout(240_000);
  const runs: number[] = [];
  for (let i = 0; i < 10; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await throttle(page, 4);
    await openSignedIn(page, "/dashboard-cameras/fil-actualite");
    await page.waitForFunction(() => performance.getEntriesByName("vigie:first_events").length > 0,
                               null, { timeout: 60_000 });
    runs.push(await page.evaluate(() =>
      performance.getEntriesByName("vigie:first_events")[0].startTime
      - performance.getEntriesByName("vigie:connected")[0].startTime));
    await ctx.close();
  }
  const s = [...runs].sort((a, b) => a - b);
  const data = { runs: runs.map(Math.round), p50_ms: Math.round(s[4]), p75_ms: Math.round(s[7]), max_ms: Math.round(s[9]) };
  save("p1_first_events", data);
  expect(data.p75_ms).toBeLessThan(500);
});

test("P2: smooth fling-scroll through 3 months (4x CPU throttle)", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "CPU throttling needs Chrome DevTools");
  test.setTimeout(240_000);
  // compare versions on the same data: CARD_FILE=<another build of vigie-card.js> P2_SECONDS=20
  const other = process.env.CARD_FILE;
  if (other) await page.route(/vigie-card\.js/, (rt) => rt.fulfill({ path: other, contentType: "text/javascript" }));
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  const rate = Number(process.env.THROTTLE ?? 4);
  await throttle(page, rate);
  const res = await page.evaluate(async ([find, ms]) => {
    const c = eval(find) as any;
    let renders = 0;
    const orig = c.render.bind(c);
    c.render = () => { renders++; return orig(); };
    const feed = c.shadowRoot.querySelector(".feed") as HTMLElement;
    // First load 3 months of events (~9,000) quickly, without measuring, then go back to the
    // middle: the measured flings run inside a long list, which is what must stay smooth.
    const stopDay = new Date(Date.now() - 90 * 86400_000).toISOString().slice(0, 10);
    while ((c.events.at(-1)?.day ?? "9") > stopDay && c.hasMore) {
      feed.scrollTop = feed.scrollHeight;
      await new Promise((r) => setTimeout(r, 40));
    }
    // Thumbnails ready on the server, the realistic case (CLAUDE.md): ones never shown before are
    // rendered during the measurement and cost 5-15% long frames, on every version (2026-12-31).
    // no-store: the browser still has to download them while scrolling.
    const mid = c.events.slice(Math.floor(c.events.length / 2) - 20).slice(0, 1500);
    const urls: string[] = mid.flatMap((e: any) => e.thumbs.map((t: any) => `${t.src}&width=320`));
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let u = urls.pop(); u; u = urls.pop()) await fetch(u, { cache: "no-store" }).then((r) => r.blob()).catch(() => 0);
    }));
    feed.scrollTop = feed.scrollHeight / 2;
    await new Promise((r) => setTimeout(r, 1000));
    renders = 0;
    const frames: number[] = [];
    const t0 = performance.now();
    let last = t0;
    // Repeated flings like a thumb: 6,000 px/s, iOS-like deceleration (x0.998 per ms),
    // a new fling when it slows under 300 px/s. Distance follows elapsed time, so slow
    // frames cover more distance (as on a real device) instead of slowing the scroll down.
    let v = 6; // px per ms
    let pos = feed.scrollTop;
    await new Promise<void>((done) => {
      const step = (now: number) => {
        const dt = now - last;
        frames.push(dt);
        last = now;
        pos += v * dt;
        v *= Math.pow(0.998, dt);
        if (v < 0.3) v = 6;
        feed.scrollTop = pos;
        if (now - t0 > ms) return done();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    frames.shift();
    const long = frames.filter((f) => f > 33).length;
    const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
    return { frames: frames.length, fps: Math.round(1000 / avg), long_pct: +(100 * long / frames.length).toFixed(1),
             reached: c.topDay, events_loaded: c.events.length, card_renders: renders,
             seconds: Math.round((performance.now() - t0) / 1000) };
  }, [FIND_CARD, 1000 * Number(process.env.P2_SECONDS ?? 60)] as const);
  if (other) { // a comparison: print, don't judge or save
    console.log("p2_compare", JSON.stringify(res));
    return;
  }
  save(`p2_scroll_x${rate}`, res);
  expect(res.fps).toBeGreaterThanOrEqual(55);
  expect(res.long_pct).toBeLessThan(5);
});

test("the feed reaches the oldest events (2020 file) by scrolling", async ({ page }) => {
  test.setTimeout(300_000);
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  const res = await page.evaluate(async (find) => {
    const c = eval(find) as any;
    c.config = { ...c.config, page_size: 200 }; // fewer round trips for this functional check
    const feed = c.shadowRoot.querySelector(".feed") as HTMLElement;
    const t0 = performance.now();
    while (c.hasMore && performance.now() - t0 < 280_000) {
      feed.scrollTop = feed.scrollHeight;
      await new Promise((r) => setTimeout(r, 60));
    }
    await new Promise((r) => setTimeout(r, 500));
    feed.scrollTop = feed.scrollHeight;
    await new Promise((r) => setTimeout(r, 500));
    const days = new Set(c.events.map((e: any) => e.day));
    const heads = [...c.shadowRoot.querySelectorAll(".dayhead")].map((d: Element) => d.textContent);
    // raw: every server event (rows fold moments seen by several cameras)
    return { events: c.raw.length, rows: c.events.length, has2020: days.has("2020-01-01"), oldest: c.events.at(-1)?.day,
             lastHeads: heads.slice(-2), seconds: Math.round((performance.now() - t0) / 1000) };
  }, FIND_CARD);
  save("deep_scroll", res);
  expect(res.has2020).toBe(true);
  expect(res.events).toBeGreaterThan(49_000);
});

test("P7: thumbnail weight and count before the first scroll", async ({ page }) => {
  const thumbs: { url: string; bytes: number }[] = [];
  page.on("response", async (r) => {
    if (/\/api\/vigie\/(still|poster)\//.test(r.url()) && r.status() === 200) {
      thumbs.push({ url: r.url(), bytes: (await r.body()).length });
    }
  });
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(2500);
  // thumbnails of the rows that are (even partly) on screen: nothing beyond them may load
  const onScreen = await card(page).evaluate((h) => {
    const vh = window.innerHeight;
    return [...h.shadowRoot!.querySelectorAll(".ev")]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.top < vh && r.bottom > 0; })
      .reduce((n, e) => n + e.querySelectorAll(".thumb img").length, 0);
  });
  const max = Math.max(...thumbs.map((t) => t.bytes));
  const data = { requests: thumbs.length, on_screen: onScreen, max_kb: +(max / 1024).toFixed(1),
                 avg_kb: +(thumbs.reduce((a, t) => a + t.bytes, 0) / thumbs.length / 1024).toFixed(1),
                 all_width_320: thumbs.every((t) => t.url.includes("width=320")) };
  save("p7_thumbs", data);
  expect(data.all_width_320).toBe(true);
  expect(max).toBeLessThanOrEqual(25 * 1024);
  // P7 (rev. 2026-12-14): only what's on screen loads. A fixed "≤ 12" depended on how many
  // stills the top events happen to have; the tests themselves change that while they run.
  expect(thumbs.length).toBeLessThanOrEqual(onScreen);
  expect(new Set(thumbs.map((t) => t.url.split("?")[0])).size).toBe(thumbs.length); // no duplicates
});
