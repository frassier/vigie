/** P12 (themes) + P13 (axe-core: 0 serious/critical) on the card, in Netatmo, HA light and HA dark. */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { card, openSignedIn } from "./helpers/auth";
import { env, wsCall } from "./helpers/ha";

const STEP = process.env.STEP ?? "latest";
const DASH = "vigie-a11y"; // its own dashboard: changing the main one would disturb other tests
const VIEW = { views: [{ title: "A11y", path: "a11y", type: "panel", cards: [] as unknown[] }] };

async function setCard(cfg: Record<string, unknown>) {
  const list = await wsCall<{ url_path: string }[]>(env().HA_TOKEN, { type: "lovelace/dashboards/list" });
  if (!list.some((d) => d.url_path === DASH)) {
    await wsCall(env().HA_TOKEN, { type: "lovelace/dashboards/create", url_path: DASH, title: "A11y",
                                   mode: "storage", require_admin: false, show_in_sidebar: false });
  }
  VIEW.views[0].cards = [{ type: "custom:vigie-card", ...cfg }];
  await wsCall(env().HA_TOKEN, { type: "lovelace/config/save", url_path: DASH, config: VIEW });
}

test.describe.configure({ mode: "serial" });
test.beforeEach(({}, info) => test.skip(info.project.name.startsWith("webkit"), "axe + themes: Chrome"));

for (const [name, cfg, scheme] of [
  ["netatmo", {}, "dark"],
  ["ha-light", { theme: "ha" }, "light"],
  ["ha-dark", { theme: "ha" }, "dark"],
] as const) {
  test(`theme ${name}: legible, no serious axe violations`, async ({ page }, info) => {
    await setCard(cfg);
    await page.emulateMedia({ colorScheme: scheme });
    await openSignedIn(page, `/${DASH}/a11y`);
    const c = card(page);
    await expect(c.locator(".ev").first()).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1200);
    mkdirSync(`/work/docs/screens/${STEP}/themes`, { recursive: true });
    await c.screenshot({ path: `/work/docs/screens/${STEP}/themes/${info.project.name}-${name}.png` });
    // the card is several shadow roots deep inside HA: analyze the page (axe walks shadow DOM)
    // and keep only findings inside vigie-card (HA's own UI isn't ours to judge)
    const res = await new AxeBuilder({ page }).analyze();
    const inCard = (n: { target: unknown[] }) => JSON.stringify(n.target).includes("vigie-card");
    const ours = res.violations
      .map((v) => ({ ...v, nodes: v.nodes.filter(inCard) }))
      .filter((v) => v.nodes.length);
    const bad = ours.filter((v) => v.impact === "serious" || v.impact === "critical");
    const summary = bad.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${JSON.stringify(v.nodes[0]?.target).slice(-120)}`);
    console.log(`axe ${name} ${info.project.name}: ${ours.length} in card (${ours.map((v) => v.id).join(",")}), serious/critical: ${JSON.stringify(summary)}`);
    expect(summary).toEqual([]);
  });
}
