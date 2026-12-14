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
    const rows = [...root.querySelectorAll<HTMLElement>(".ev:not(.expanded)")].slice(0, 30);
    for (const row of rows) {
      // Inside the row's box = inside its highlight (selected/expanded/menu) and never clipped.
      const r = row.getBoundingClientRect();
      for (const el of row.querySelectorAll<HTMLElement>(".actions .iconbtn, .badge")) {
        const b = el.getBoundingClientRect();
        if (b.top < r.top - 0.5 || b.left < r.left - 0.5 || b.right > r.right + 0.5) {
          out.push(`${el.className} at ${Math.round(b.top - r.top)}px from the row top sticks out of the row`);
        }
      }
      // The first still lines up under the title (snap scrolling once shifted long strips left).
      const thumb = row.querySelector<HTMLElement>(".thumbs .thumb");
      const titles = row.querySelector<HTMLElement>(".titles");
      if (thumb && titles && Math.abs(thumb.getBoundingClientRect().left - titles.getBoundingClientRect().left) > 1) {
        out.push(`first still ${Math.round(thumb.getBoundingClientRect().left - titles.getBoundingClientRect().left)}px off the title`);
      }
      // The line joins the previous row, except on a day's first row.
      const head = row.querySelector<HTMLElement>(".spine-head");
      const shown = !!head && getComputedStyle(head).display !== "none" && head.getBoundingClientRect().height > 0;
      const first = row.classList.contains("first");
      if (shown === first) out.push(`line above the badge ${shown ? "shown on a day's first row" : "missing"}`);
    }
    return out;
  });
  expect(problems).toEqual([]);

  // Visual check: on desktop, select the second row (highlight) and hover its ⋮.
  if (info.project.name.includes("desktop")) await c.locator(".ev").nth(1).locator(".titles").click();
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
