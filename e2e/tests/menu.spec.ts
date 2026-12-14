/** ⋮ menu, download, delete + undo, Corbeille (ROADMAP 2.5). Uses the dev test data. */
import { expect, test, type Locator, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";

const manifest = JSON.parse(readFileSync("/media/.vigie-testpool/manifest.json", "utf8"));
const key = (n: string) => createHash("sha1").update(n).digest("hex").slice(0, 16);
const PROTECTED = new Set(manifest.odd_cases.filter((c: any) => c.expect.long).map((c: any) => key(c.name)));
const STEP = process.env.STEP ?? "latest";

test.beforeEach(({}, info) => test.skip(info.project.name.includes("desktop"), "phone layout"));
test.describe.configure({ mode: "serial" }); // they change the same data

async function pickEvent(c: Locator): Promise<string> {
  await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
  const keys = await c.locator(".ev[data-key]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.key!));
  // an ordinary event that has a clip (a chevron), never the long clips the player tests use
  for (const k of keys) {
    if (PROTECTED.has(k)) continue;
    if (await c.locator(`.ev[data-key="${k}"] button.chev`).count()) return k;
  }
  throw new Error("no suitable event");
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
  const k = await pickEvent(c);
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
  const k = await pickEvent(c);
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

test("a viewer can download but not delete", async ({ page }) => {
  await openSignedIn(page, "/dashboard-cameras/fil-actualite", "viewer");
  const c = card(page);
  const k = await pickEvent(c);
  await openMenu(c, k);
  // the viewer's profile language may differ: check structure, not words
  await expect(c.locator(".menu button")).toHaveCount(1);
  await expect(c.locator(".menu .danger")).toHaveCount(0);
  await expect(c.locator(".titlebar .iconbtn")).toHaveCount(1); // the calendar only: no Corbeille
});
