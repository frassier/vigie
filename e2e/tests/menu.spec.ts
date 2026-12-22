/** ⋮ menu, download, delete + undo, Corbeille (ROADMAP 2.5). Each test delivers its own clip. */
import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";
import { deliver, key, parisStamp, takeBack } from "./helpers/deliver";

const STEP = process.env.STEP ?? "latest";

test.beforeEach(({}, info) => test.skip(info.project.name.includes("desktop"), "phone layout"));
test.describe.configure({ mode: "serial" }); // they change the same data

const created: string[] = [];
test.afterAll(() => takeBack(created));

/** Each test brings its own clip: deleting shared test data for good ran the first screen dry. */
async function ownEvent(c: Locator, project: string): Promise<string> {
  // minutes apart, so no two of them (nor the other browser's) share a moment
  const ago = 300 + created.length * 120 + (project.startsWith("webkit") ? 1200 : 0);
  const name = `Garage_00_${parisStamp(-ago)}_cour_person.mp4`;
  created.push(name);
  deliver(name);
  await expect(c.locator(`.ev[data-key="${key(name)}"] button.chev`)).toBeVisible({ timeout: 20_000 });
  return key(name);
}

async function openMenu(c: Locator, k: string) {
  await c.locator(`.ev[data-key="${k}"] button[aria-haspopup="menu"]`).click();
  await expect(c.locator(".menu")).toBeVisible();
}

async function deleteViaMenu(page: Page, c: Locator, k: string) {
  await openMenu(c, k);
  await c.locator(".menu .danger").click();
  await expect(c.locator(".dialog")).toContainText(/corbeille|trash/i);
  await c.locator(".dialog .danger").click();
  await expect(c.locator(`.ev[data-key="${k}"]`)).toHaveCount(0);
  await expect(c.locator(".toast")).toBeVisible();
}

test("menu screenshot (ref 05), download", async ({ page }, info) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  const k = await ownEvent(c, info.project.name);
  await openMenu(c, k);
  await expect(c.locator(".menu button")).toHaveText([/Télécharger la vidéo/, /Supprimer l'événement/]);
  mkdirSync(`/work/docs/screens/${STEP}`, { recursive: true });
  await c.screenshot({ path: `/work/docs/screens/${STEP}/${info.project.name}-menu.png` });
  const dl = page.waitForEvent("download");
  await c.locator(".menu button", { hasText: "Télécharger" }).click();
  const d = await dl;
  expect(d.suggestedFilename()).toMatch(/\.mp4$/);
  await page.keyboard.press("Escape");
});

test("delete, undo; delete, restore from the Corbeille; delete forever", async ({ page }, info) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  const c = card(page);
  const k = await ownEvent(c, info.project.name);
  // delete + undo from the toast
  await deleteViaMenu(page, c, k);
  await c.locator(".toast button").click();
  await expect(c.locator(`.ev[data-key="${k}"]`)).toHaveCount(1);
  // delete, then restore from the Corbeille
  await deleteViaMenu(page, c, k);
  await c.locator(`button[aria-label="Corbeille"]`).click();
  const row = c.locator(`vigie-trash .row[data-key="${k}"]`);
  await expect(row).toBeVisible();
  await expect(row).toContainText(/Suppression le/);
  await c.screenshot({ path: `/work/docs/screens/${STEP}/${info.project.name}-trash.png` });
  await row.locator("button", { hasText: "Restaurer" }).click();
  await expect(row).toHaveCount(0);
  await c.locator(`button[aria-label="Retour"]`).click();
  await expect(c.locator(`.ev[data-key="${k}"]`)).toHaveCount(1, { timeout: 10_000 });
  // delete for good
  await deleteViaMenu(page, c, k);
  await c.locator(`button[aria-label="Corbeille"]`).click();
  await c.locator(`vigie-trash .row[data-key="${k}"] button`, { hasText: "Supprimer définitivement" }).click();
  await expect(c.locator(".dialog")).toContainText(/irréversible/);
  await c.locator(".dialog .danger").click();
  await expect(c.locator(`vigie-trash .row[data-key="${k}"]`)).toHaveCount(0);
});

test("a viewer can download but not delete", async ({ page }, info) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite", "viewer");
  const c = card(page);
  const k = await ownEvent(c, info.project.name);
  await openMenu(c, k);
  // the viewer's profile language may differ: check structure, not words
  await expect(c.locator(".menu button")).toHaveCount(1);
  await expect(c.locator(".menu .danger")).toHaveCount(0);
  await expect(c.locator(".tools .iconbtn")).toHaveCount(1); // the calendar only: no Corbeille
});
