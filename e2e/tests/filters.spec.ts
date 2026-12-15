/** Filters, "Seulement", calendar, persistence (ROADMAP 2.6). */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";
import { env, wsCall } from "./helpers/ha";

const STEP = process.env.STEP ?? "latest";
const URL = "/dashboard-cameras/fil-actualite";

// the server's events (rows fold a moment seen by several cameras into one)
const cardState = (page: import("@playwright/test").Page) => card(page).evaluate((c: any) => ({
  events: c.raw.map((e: any) => ({ day: e.day, location: e.location, types: e.types })),
  filters: c.filters,
}));

/** Ticks a location: its chip on two panes, its row in the "Caméras" dropdown on one column. */
async function pickLocation(page: import("@playwright/test").Page, name: string) {
  const c = card(page);
  if (await c.locator(".dropdowns").count()) {
    await c.locator(".dd").first().click();
    await c.locator(".ddpanel button", { hasText: name }).click();
    await page.keyboard.press("Escape");
  } else {
    await c.locator(".chip", { hasText: name }).click();
  }
}

const isPicked = (page: import("@playwright/test").Page, name: string) => {
  const c = card(page);
  return c.locator(".dropdowns").count().then((n) => n
    ? expect(c.locator(".dd").first()).toHaveText(new RegExp(name), { timeout: 20_000 })
    : expect(c.locator(".chip", { hasText: name })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 }));
};

test.beforeEach(async ({ page }) => {
  await openSignedIn(page, URL);
  await page.evaluate(() => localStorage.removeItem(`vigie.filters.${location.pathname}`));
  await page.goto(page.url().split("#")[0]);
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
});

test("location chip filters, writes the hash, survives a reload", async ({ page }) => {
  await pickLocation(page, "Sonnette");
  await isPicked(page, "Sonnette");
  await expect.poll(async () => (await cardState(page)).events.every((e) => e.location === "sonnette")).toBe(true);
  expect(page.url()).toContain("vigie=l:sonnette");
  await page.reload();
  await expect(card(page).locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await isPicked(page, "Sonnette");
  const s = await cardState(page);
  expect(s.events.length).toBeGreaterThan(0);
  expect(s.events.every((e) => e.location === "sonnette")).toBe(true);
});

test("right-click keeps only one type", async ({ page }, info) => {
  test.skip(!info.project.name.includes("desktop"), "chips: two panes only");
  const c = card(page);
  await c.locator(".chip", { hasText: "Véhicule" }).click({ button: "right" });
  await expect.poll(async () => (await cardState(page)).filters.types).toEqual(["car"]);
  await expect.poll(async () => (await cardState(page)).events.every((e) => e.types.includes("car"))).toBe(true);
  await expect(c.locator(".etitle").first()).toContainText("Véhicule");
});

test("calendar: per-day counts match the feed, jump and back", async ({ page }, info) => {
  const c = card(page);
  await c.locator('button[aria-label="Calendrier"]').click();
  await expect(c.locator("vigie-calendar .day .dot").first()).toBeVisible({ timeout: 10_000 });
  mkdirSync(`/work/docs/screens/${STEP}`, { recursive: true });
  await c.screenshot({ path: `/work/docs/screens/${STEP}/${info.project.name}-calendar.png` });
  // pick the second enabled day before today
  const days = c.locator("vigie-calendar .day:not([disabled])");
  const n = await days.count();
  const target = days.nth(Math.max(0, n - 3));
  const day = (await target.getAttribute("data-day"))!;
  await target.click();
  await expect(c.locator(".daybar")).toBeVisible();
  // the server's count for that day vs. what the feed holds for it (one Sonnette day fits a page)
  await pickLocation(page, "Sonnette");
  const { days: counts } = await wsCall<{ days: Record<string, number> }>(env().HA_TOKEN,
    { type: "vigie/days", from: day, to: day, locations: ["sonnette"] });
  await expect.poll(async () => (await cardState(page)).events.filter((e) => e.day === day).length,
                    { timeout: 10_000 }).toBe(counts[day] ?? 0);
  const s = await cardState(page);
  expect(s.events[0].day <= day).toBe(true);
  expect(page.url()).toContain(`d:${day}`);
  await c.locator(".daybar button").click();
  await expect(c.locator(".daybar")).toHaveCount(0);
  expect((await cardState(page)).filters.day_to).toBeUndefined();
});
