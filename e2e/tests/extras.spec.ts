/** Alarm changes and AI descriptions, end to end in the dev HA: its manual alarm panel and a fake
 *  AI (dev/ha-template). Both options are off for every other test. */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";
import { deliver, key, parisStamp, takeBack } from "./helpers/deliver";
import { callService, setOptions } from "./helpers/ha";

const PATH = "/dashboard-cameras/fil-actualite";
const PANEL = { entity_id: "alarm_control_panel.maison" };
const DIR = `/work/docs/screens/${process.env.STEP ?? "latest"}`;
const SENTENCE = "Une personne en manteau rouge, un sac noir à la main, traverse la cour vers la porte.";
const created: string[] = [];

test.beforeEach(({}, info) => test.skip(!info.project.name.includes("chrome-phone"), "server options: one browser at a time"));
test.afterAll(async ({}, info) => {
  if (!info.project.name.includes("chrome-phone")) return;
  takeBack(created);
  await setOptions({ alarm_entities: null, ai_entity: null });
});

test("alarm changes show up live; a new clip gets the AI's sentence", async ({ page }) => {
  test.setTimeout(120_000);
  mkdirSync(DIR, { recursive: true });
  await callService("alarm_control_panel/alarm_disarm", PANEL);
  await setOptions({ alarm_entities: [PANEL.entity_id], ai_entity: "ai_task.vigie_fake_ai" });
  await openSignedIn(page, PATH);
  const c = card(page);
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });

  await callService("alarm_control_panel/alarm_arm_night", PANEL);
  const top = c.locator(".ev").first();
  await expect(top.locator(".etitle")).toHaveText("Alarme activée (nuit)", { timeout: 5_000 });
  await expect(top.locator(".esub")).toContainText("Maison");
  await page.waitForTimeout(1100); // one second apart: a sure order
  await callService("alarm_control_panel/alarm_trigger", PANEL);
  await expect(top.locator(".etitle")).toHaveText("Alarme déclenchée", { timeout: 5_000 });

  const name = `Garage_00_${parisStamp(-1)}_cour_person.mp4`;
  created.push(name);
  deliver(name);
  const row = c.locator(`.ev[data-key="${key(name)}"]`);
  await expect(row).toBeVisible({ timeout: 5_000 });
  await expect(row.locator(".desc")).toContainText(SENTENCE, { timeout: 45_000 }); // 20 s to settle
  expect((await row.boundingBox())!.height).toBe(208); // what window.ts counts on
  await page.waitForTimeout(1900); // highlight over
  await c.screenshot({ path: `${DIR}/chrome-phone-extras.png` });
  await row.locator("button.chev").click();
  await expect(c.locator(".ev.expanded .desc")).toContainText(SENTENCE);
  await page.waitForTimeout(600);
  await c.screenshot({ path: `${DIR}/chrome-phone-extras-open.png` });

  // only the alarm
  await c.locator(".dd").nth(1).click();
  await c.locator(".ddpanel button", { hasText: "Alarme" }).click();
  await page.keyboard.press("Escape");
  await expect(c.locator(".ev:not(.alarm)")).toHaveCount(0);
  await expect(c.locator(".ev.alarm").first()).toBeVisible();
  // a camera: no alarm
  await c.evaluate((h: any) => h.setFilters({ locations: ["cour"], types: [] }));
  await expect(c.locator(".ev:not(.alarm)").first()).toBeVisible();
  await expect(c.locator(".ev.alarm")).toHaveCount(0);

  // two panes
  await c.evaluate((h: any) => h.setFilters({ locations: [], types: [] }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(c.locator(".detail .desc")).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(800);
  await c.screenshot({ path: `${DIR}/chrome-desktop-extras.png` });
  await callService("alarm_control_panel/alarm_disarm", PANEL);
  await expect(c.locator(".ev").first().locator(".etitle")).toHaveText("Alarme désactivée", { timeout: 5_000 });
});
