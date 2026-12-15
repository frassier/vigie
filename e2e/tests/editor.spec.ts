/** Visual editor through Home Assistant's real card editor (ROADMAP 2.10). */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { openSignedIn } from "./helpers/auth";

const STEP = process.env.STEP ?? "latest";

const DEEP = `(sel, root = document) => {
  const out = [];
  const walk = (r) => { r.querySelectorAll(sel).forEach((e) => out.push(e));
    r.querySelectorAll("*").forEach((e) => e.shadowRoot && walk(e.shadowRoot)); };
  walk(root); return out;
}`;

test.beforeEach(({}, info) => test.skip(!info.project.name.includes("desktop"), "editor on desktop"));

test("every option in the visual editor reaches the card", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await openSignedIn(page, "/dashboard-cameras/fil-actualite?edit=1");
  // HA sometimes renders edit mode before its translations arrive: the card's edit button then has
  // no name for a while (1 run in 3). Wait for the name; reload once if it never comes.
  const editBtn = page.getByRole("button", { name: /^(Modifier|Edit)$/ }).first();
  for (let attempt = 0; ; attempt++) {
    try {
      await editBtn.waitFor({ state: "visible", timeout: 12_000 });
      break;
    } catch (e) {
      if (attempt >= 2) throw e;
      await page.reload();
    }
  }
  await editBtn.click();
  const form = page.locator("ha-dialog ha-form, hui-dialog-edit-card ha-form").first();
  await expect(form).toBeVisible({ timeout: 15_000 });
  for (const label of ["Afficher le titre de la carte", "Thème", "Disposition", "Types proposés",
                       "Événements par page", "Mode débogage"]) {
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
  mkdirSync(`/work/docs/screens/${STEP}`, { recursive: true });
  await page.screenshot({ path: `/work/docs/screens/${STEP}/editor.png` });

  const change = async (patch: Record<string, unknown>) => {
    await page.evaluate(([deep, p]) => {
      const q = eval(deep) as (s: string) => any[];
      const hf = q("ha-form").find((f: any) => f.schema?.some?.((s: any) => s.name === "title"));
      hf.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...hf.data, ...p } }, bubbles: true, composed: true }));
    }, [DEEP, patch] as const);
    await page.waitForTimeout(600);
  };
  const preview = () => page.evaluate((deep) => {
    const q = eval(deep) as (s: string) => any[];
    const c = q("hui-card-preview vigie-card, .element-preview vigie-card")[0] ?? q("vigie-card").at(-1);
    return { cls: c.className, cfg: c.config, h1: c.shadowRoot.querySelector("h1")?.textContent,
             chips: [...c.shadowRoot.querySelectorAll(".chip")].map((e: any) => e.textContent.trim()) };
  }, DEEP);

  await change({ show_title: true, title: "Caméras", theme: "ha", layout: "phone", filter_style: "chips",
                 types: ["person", "car"], show_motion: false,
                 page_size: 60, height: "700px", language: "en", sync_url: false, debug: false,
                 locations: ["cour", "sonnette"], default_filters: { types: ["person"] } });
  const p = await preview();
  expect(p.cls).toContain("theme-ha");
  expect(p.h1).toBe("Caméras");
  expect(p.cfg).toMatchObject({ layout: "phone", filter_style: "chips", page_size: 60, height: "700px", language: "en", sync_url: false });
  expect(p.chips).toEqual(["Cour", "Sonnette", "Person", "Vehicle"]); // filtered lists, English labels
  expect(errors.filter((e) => /vigie|ha-form|selector/i.test(e))).toEqual([]);
});
