/**
 * Definition of polished, measured in the browser (SPEC §7). Results: /work/test-data/perf/card.json
 * Run: npx playwright test perf --project=chrome-phone
 */
import { expect, test } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const OUT = "/work/test-data/perf/card.json";

function save(name: string, data: unknown) {
  mkdirSync("/work/test-data/perf", { recursive: true });
  const all = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  all[name] = { ...(data as object), at: new Date().toISOString() };
  writeFileSync(OUT, JSON.stringify(all, null, 1));
  console.log(name, JSON.stringify(data));
}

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
  const max = Math.max(...thumbs.map((t) => t.bytes));
  const data = { requests: thumbs.length, max_kb: +(max / 1024).toFixed(1),
                 avg_kb: +(thumbs.reduce((a, t) => a + t.bytes, 0) / thumbs.length / 1024).toFixed(1),
                 all_width_320: thumbs.every((t) => t.url.includes("width=320")) };
  save("p7_thumbs", data);
  expect(data.all_width_320).toBe(true);
  expect(max).toBeLessThanOrEqual(25 * 1024);
  expect(thumbs.length).toBeLessThanOrEqual(12);
});
