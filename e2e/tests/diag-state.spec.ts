/** Diagnostic: dump the card's internal state (PROFILE=1). */
import { test } from "@playwright/test";
import { openSignedIn } from "./helpers/auth";

test("card state", async ({ page }) => {
  test.skip(!process.env.PROFILE, "set PROFILE=1");
  page.on("console", (m) => { if (m.type() === "error") console.log("console error:", m.text()); });
  page.on("pageerror", (e) => console.log("page error:", e.message));
  await openSignedIn(page, "/dashboard-cameras/fil-actualite");
  await page.waitForTimeout(6000);
  const s = await page.evaluate(() => {
    const walk = (root: Document | ShadowRoot): any => {
      const c = root.querySelector("vigie-card");
      if (c) return c;
      for (const el of root.querySelectorAll("*")) if (el.shadowRoot) { const f = walk(el.shadowRoot); if (f) return f; }
      return null;
    };
    const c = walk(document);
    if (!c) return "no card";
    const feed = c.shadowRoot.querySelector(".feed");
    return { load: c.load, events: c.events.length, range: c.range, viewH: c.viewH, width: c.width,
             feedH: feed?.getBoundingClientRect().height, cardH: c.shadowRoot.querySelector(".card")?.getBoundingClientRect().height,
             spacer: feed?.querySelector(".spacer")?.style.height, slots: feed?.querySelectorAll(".slot").length,
             errors: c.diag.errors };
  });
  console.log(JSON.stringify(s));
});
