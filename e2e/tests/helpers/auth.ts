import type { Page } from "@playwright/test";
import { env, HA_URL } from "./ha";

interface Tokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

let cached: { user: string; tokens: Tokens; at: number } | undefined;

/** Log in through HA's own login flow (dev HA, test user) and return frontend tokens. */
export async function loginTokens(user: "admin" | "viewer" = "admin"): Promise<Tokens> {
  if (cached && cached.user === user && Date.now() - cached.at < 20 * 60_000) return cached.tokens;
  const e = env();
  const [username, password] = user === "admin"
    ? [e.HA_ADMIN_USER, e.HA_ADMIN_PASS] : [e.HA_VIEWER_USER, e.HA_VIEWER_PASS];
  const clientId = `${HA_URL}/`;
  const flow = await (await fetch(`${HA_URL}/auth/login_flow`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId, handler: ["homeassistant", null], redirect_uri: `${HA_URL}/?auth_callback=1` }),
  })).json();
  const res = await (await fetch(`${HA_URL}/auth/login_flow/${flow.flow_id}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, client_id: clientId }),
  })).json();
  if (res.type !== "create_entry") throw new Error(`login failed: ${JSON.stringify(res.errors)}`);
  const tok = await (await fetch(`${HA_URL}/auth/token`, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "authorization_code", code: res.result, client_id: clientId }),
  })).json();
  cached = { user, tokens: tok, at: Date.now() };
  return tok;
}

/** Open a dashboard URL already signed in (tokens put where the HA frontend looks for them). */
export async function openSignedIn(page: Page, path: string, user: "admin" | "viewer" = "admin") {
  const tok = await loginTokens(user);
  await page.addInitScript(([t, url]) => {
    localStorage.setItem("hassTokens", JSON.stringify({
      ...t, hassUrl: url, clientId: `${url}/`, expires: Date.now() + t.expires_in * 1000,
    }));
  }, [tok, HA_URL] as const);
  await page.goto(`${HA_URL}${path}`);
}

/** The card element (open shadow roots are pierced by Playwright locators). */
export function card(page: Page) {
  return page.locator("vigie-card");
}
