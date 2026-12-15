/** Live updates (ROADMAP 2.7): a file delivered like the pipeline does shows up in the open card. */
import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, renameSync, unlinkSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const POOL = "/media/.vigie-testpool";
const SORTED = "/media/reolink/sorted";
const STAGING = "/media/reolink/e2e-staging";
const key = (n: string) => createHash("sha1").update(n).digest("hex").slice(0, 16);

function parisStamp(offsetS = 0): string {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
    minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(Date.now() + offsetS * 1000));
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g("year")}${g("month")}${g("day")}${g("hour")}${g("minute")}${g("second")}`;
}

/** Deliver like the pipeline: copy elsewhere on the same volume, then an atomic rename. */
function deliver(name: string) {
  mkdirSync(STAGING, { recursive: true });
  const src = readdirSync(POOL).find((f) => f.startsWith("cour-day-") && f.endsWith("-h264-fs.mp4"))!;
  copyFileSync(`${POOL}/${src}`, `${STAGING}/${name}`);
  const t = Date.now();
  renameSync(`${STAGING}/${name}`, `${SORTED}/${name}`);
  return t;
}

const created: string[] = [];
test.afterAll(() => {
  for (const n of created) try { unlinkSync(`${SORTED}/${n}`); } catch { /* already gone */ }
});

test.beforeEach(({}, info) => test.skip(!info.project.name.includes("chrome-phone"), "one browser is enough: server-side behaviour"));

test("a new clip appears at the top in < 2 s, with a highlight", async ({ page }) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(500); // subscription in place
  const name = `Garage_00_${parisStamp(-2)}_cour_person_car.mp4`;
  created.push(name);
  const t0 = deliver(name);
  const row = c.locator(`.ev[data-key="${key(name)}"]`);
  await expect(row).toBeVisible({ timeout: 2_000 });
  const ms = Date.now() - t0;
  test.info().annotations.push({ type: "latency_ms", description: String(ms) });
  console.log("live_latency_ms", ms);
  await expect(row).toHaveClass(/fresh/);
  await expect(row.locator(".etitle")).toHaveText("Personne, Véhicule");
});

test("when scrolled down, a pill announces new events instead of moving the list", async ({ page }) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await c.locator(".feed").evaluate((f: HTMLElement) => { f.scrollTop = 2000; });
  await page.waitForTimeout(500);
  const firstVisible = await c.locator(".ev").first().getAttribute("data-key");
  const name = `Terrasse_00_${parisStamp(-1)}_terrasse_cat.mp4`;
  created.push(name);
  deliver(name);
  await expect(c.locator(".pill")).toHaveText(/1 nouvel événement/, { timeout: 3_000 });
  expect(await c.locator(".ev").first().getAttribute("data-key")).toBe(firstVisible); // the list didn't jump
  await c.locator(".pill").click();
  // the row holding it is on top: on its own, or in the same moment as the Garage clip delivered
  // seconds earlier by the test above (one row per moment across cameras, user 2026-12-15)
  await expect(c.locator(".ev").first().locator(".esub")).toContainText("Terrasse", { timeout: 5_000 });
  const inRow = await c.evaluate((h: any, k: string) =>
    (h.events[0].members ?? [h.events[0]]).some((m: any) => m.key === k), key(name));
  expect(inRow).toBe(true);
});

test("events that start together on several cameras are one row", async ({ page }) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(500);
  const stamp = parisStamp(-60); // a minute ago: clear of the two tests above
  const a = `Garage_00_${stamp}_cour_person.mp4`;
  const b = `Sonnette_00_${stamp}_sonnette_visitor.mp4`;
  created.push(a, b);
  deliver(a);
  deliver(b);
  const row = c.locator(`.ev[data-key="${key(a)}"], .ev[data-key="${key(b)}"]`);
  await expect(row).toHaveCount(1, { timeout: 5_000 });
  await expect(row.locator(".esub")).toContainText(/Cour, Sonnette|Sonnette, Cour/);
  await expect(row.locator(".etitle")).toHaveText("Personne, Visiteur");
  // open it: one button per camera's clip, switching what plays
  await row.locator("button.chev").click();
  const sw = c.locator(".ev.expanded .camsw button");
  await expect(sw).toHaveCount(2);
  await expect(sw.first()).toHaveAttribute("aria-pressed", "true");
  await sw.nth(1).click();
  await expect(sw.nth(1)).toHaveAttribute("aria-pressed", "true");
  const playing = await c.locator(".ev.expanded vigie-player").evaluate((p: any) => p.ev.key);
  expect([key(a), key(b)]).toContain(playing);
  await c.screenshot({ path: `/work/docs/screens/${process.env.STEP ?? "latest"}/chrome-phone-moment.png` });
});
