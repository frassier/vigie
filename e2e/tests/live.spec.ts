/** Live updates (ROADMAP 2.7): a file delivered like the pipeline does shows up in the open card. */
import { expect, test } from "@playwright/test";
import { card, openSignedIn } from "./helpers/auth";
import { deliver, key, parisStamp, takeBack } from "./helpers/deliver";

const created: string[] = [];
test.afterAll(() => takeBack(created));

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
  // close it, then tap each picture: its own camera's video opens and plays (user, 2026-12-22)
  await row.locator("button.chev").click();
  await expect(c.locator(".ev.expanded")).toHaveCount(0);
  const order: string[] = await c.evaluate((h: any, ks: string[]) =>
    h.events.find((e: any) => ks.includes(e.key)).members.map((m: any) => m.key), [key(a), key(b)]);
  for (const i of [1, 0]) {
    await row.locator(".thumbs button.thumb").nth(i).click();
    const player = c.locator(".ev.expanded vigie-player");
    await expect.poll(() => player.evaluate((p: any) => [p.ev.key, p.isPlaying].join()), { timeout: 10_000 })
      .toBe(`${order[i]},true`);
    await expect(sw.nth(i)).toHaveAttribute("aria-pressed", "true");
  }
});
