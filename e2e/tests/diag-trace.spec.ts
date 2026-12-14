/** Diagnostic: Chrome trace of a deep fling, time per rendering-pipeline event. PROFILE=1 [DEEP=1] */
import { chromium, expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

test("trace fling", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium" || !process.env.PROFILE, "set PROFILE=1");
  test.setTimeout(240_000);
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  const feed = card(page).locator(".feed");
  if (process.env.DEEP) {
    await feed.evaluate(async (f: HTMLElement) => {
      const host = (f.getRootNode() as ShadowRoot).host as any;
      while (host.events.length < 9000 && host.hasMore) {
        f.scrollTop = f.scrollHeight;
        await new Promise((r) => setTimeout(r, 40));
      }
      f.scrollTop = f.scrollHeight / 2;
      await new Promise((r) => setTimeout(r, 1000));
    });
  }
  const browser = page.context().browser()!;
  await browser.startTracing(page, { path: "/tmp/trace.json", categories: ["devtools.timeline", "blink", "cc", "gpu"] });
  await feed.evaluate(async (f: HTMLElement) => {
    const t0 = performance.now();
    let last = t0, v = 6, pos = f.scrollTop;
    await new Promise<void>((done) => {
      const step = (now: number) => {
        const dt = now - last; last = now; pos += v * dt; v *= Math.pow(0.998, dt); if (v < 0.3) v = 6;
        f.scrollTop = pos;
        if (now - t0 > 10_000) return done();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  });
  await browser.stopTracing();
  const trace = JSON.parse(readFileSync("/tmp/trace.json", "utf8"));
  const evs = (trace.traceEvents ?? trace) as any[];
  const sum = new Map<string, { ms: number; n: number; max: number }>();
  for (const e of evs) {
    if (e.ph !== "X" || !e.dur) continue;
    const s = sum.get(e.name) ?? { ms: 0, n: 0, max: 0 };
    s.ms += e.dur / 1000; s.n++; s.max = Math.max(s.max, e.dur / 1000);
    sum.set(e.name, s);
  }
  const wanted = ["UpdateLayoutTree", "Layout", "Paint", "PrePaint", "Layerize", "Commit", "RasterTask",
                  "FunctionCall", "EventDispatch", "HitTest", "ScrollLayer", "UpdateLayer", "IntersectionObserverController::computeIntersections",
                  "Decode Image", "ImageDecodeTask", "ParseHTML", "TimerFire", "FireAnimationFrame", "ResizeObserver"];
  for (const [k, v] of [...sum.entries()].filter(([k]) => wanted.some((w) => k.includes(w)))
       .sort((a, b) => b[1].ms - a[1].ms).slice(0, 18)) {
    console.log(`${k.padEnd(52)} ${v.ms.toFixed(0).padStart(6)} ms  n=${v.n}  max=${v.max.toFixed(1)}`);
  }
  void chromium;
});
