// Filter persistence (SPEC §6.4): URL hash `#vigie=l:cour,abri;t:person;d:2026-12-10` + localStorage.
import { TYPE_KEYS, type Filters, type TypeKey } from "./types";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function encodeFilters(f: Filters): string {
  const parts: string[] = [];
  if (f.locations.length) parts.push(`l:${f.locations.join(",")}`);
  if (f.types.length) parts.push(`t:${f.types.join(",")}`);
  if (f.day_to) parts.push(`d:${f.day_to}`);
  return parts.join(";");
}

/** Parse a `vigie=` value; unknown types, odd location keys and bad dates are dropped. */
export function decodeFilters(s: string): Filters {
  const f: Filters = { locations: [], types: [] };
  for (const part of s.split(";")) {
    const [k, v = ""] = part.split(":");
    const vals = v.split(",").filter(Boolean);
    if (k === "l") f.locations = vals.filter((x) => /^[a-z0-9_]{1,32}$/.test(x));
    else if (k === "t") f.types = vals.filter((x): x is TypeKey => (TYPE_KEYS as string[]).includes(x));
    else if (k === "d" && DAY.test(v)) f.day_to = v;
  }
  return f;
}

export function readHash(hash: string): Filters | null {
  const m = /(?:^#|&)vigie=([^&]*)/.exec(hash);
  return m ? decodeFilters(decodeURIComponent(m[1])) : null;
}

export function writeHash(hash: string, f: Filters): string {
  const rest = hash.replace(/^#/, "").split("&").filter((p) => p && !p.startsWith("vigie="));
  const enc = encodeFilters(f);
  if (enc) rest.push(`vigie=${enc}`);
  return rest.length ? `#${rest.join("&")}` : "";
}

/** A link to one event, from a notification: `#vigie=e:<key>` -> its key. */
export function readEventLink(hash: string): string | null {
  const m = /(?:^#|&)vigie=([^&]*)/.exec(hash);
  try {
    return /^e:([0-9a-f]{16})$/.exec(decodeURIComponent(m?.[1] ?? ""))?.[1] ?? null;
  } catch {
    return null; // malformed escape
  }
}

export function storageKey(path: string): string {
  return `vigie.filters.${path}`;
}

export function loadFilters(opts: { hash: string; storage?: Storage; path: string; syncUrl: boolean;
                                    defaults: Filters }): Filters {
  if (opts.syncUrl) {
    const h = readHash(opts.hash);
    if (h) return h;
  }
  try {
    const raw = opts.storage?.getItem(storageKey(opts.path));
    if (raw) return { ...decodeFilters(raw), day_to: undefined }; // a calendar jump isn't sticky
  } catch {
    /* storage unavailable */
  }
  return { ...opts.defaults, locations: [...opts.defaults.locations], types: [...opts.defaults.types] };
}

export function saveFilters(f: Filters, opts: { storage?: Storage; path: string }) {
  try {
    opts.storage?.setItem(storageKey(opts.path), encodeFilters({ ...f, day_to: undefined }));
  } catch {
    /* storage full or blocked: filters just won't persist */
  }
}
