/**
 * Collapsed rows have a fixed height; nothing round at their top edge may be cut off
 * (user report 2026-12-14: the ⋮ hover circle and the badge ring were clipped).
 */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const STEP = process.env.STEP ?? "latest";

test("row edges don't clip the ⋮ circle or the badges", async ({ page }, info) => {
  test.skip(info.project.name.startsWith("webkit"), "layout is engine-independent; one engine is enough");
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").nth(3)).toBeVisible({ timeout: 20_000 });

  const problems = await c.evaluate((host) => {
    const root = host.shadowRoot!;
    const out: string[] = [];
    const rows = [...root.querySelectorAll<HTMLElement>(".ev:not(.expanded)")].slice(0, 12);
    for (const row of rows) {
      const cs = getComputedStyle(row);
      const clips = cs.overflow !== "visible" || /paint|strict|content/.test(cs.contain);
      if (!clips) continue;
      const r = row.getBoundingClientRect();
      for (const el of row.querySelectorAll<HTMLElement>(".actions .iconbtn, .badge")) {
        const b = el.getBoundingClientRect();
        if (b.top < r.top - 0.5 || b.left < r.left - 0.5 || b.right > r.right + 0.5) {
          out.push(`${el.className} at ${Math.round(b.top - r.top)}px from the row top is clipped`);
        }
      }
    }
    return out;
  });
  expect(problems).toEqual([]);

  // Visual check: hover the ⋮ of the second row (its circle reaches above the row).
  const btn = c.locator(".ev").nth(1).locator(".actions .iconbtn").first();
  await btn.hover();
  await page.waitForTimeout(300);
  mkdirSync(`/work/docs/screens/${STEP}`, { recursive: true });
  const box = await c.locator(".ev").nth(1).boundingBox();
  if (box) {
    await page.screenshot({
      path: `/work/docs/screens/${STEP}/${info.project.name}-row-hover.png`,
      clip: { x: box.x, y: Math.max(0, box.y - 24), width: Math.min(box.width, 700), height: box.height + 48 },
    });
  }
});
