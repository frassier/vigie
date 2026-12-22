import { describe, expect, it } from "vitest";
import { decodeFilters, encodeFilters, loadFilters, readEventLink, readHash, saveFilters, writeHash } from "../src/filters";

const empty = { locations: [], types: [] };

describe("filter persistence", () => {
  it("round-trips through the hash format", () => {
    const f = { locations: ["cour", "abri"], types: ["person" as const], day_to: "2026-12-10" };
    expect(encodeFilters(f)).toBe("l:cour,abri;t:person;d:2026-12-10");
    expect(decodeFilters(encodeFilters(f))).toEqual(f);
    expect(encodeFilters(empty)).toBe("");
  });
  it("drops junk", () => {
    expect(decodeFilters("l:cour,<script>;t:person,dragon;d:13/12/2026")).toEqual(
      { locations: ["cour"], types: ["person"] });
  });
  it("keeps other hash parameters", () => {
    expect(writeHash("#foo=1", { locations: ["cour"], types: [] })).toBe("#foo=1&vigie=l:cour");
    expect(writeHash("#foo=1&vigie=t:car", empty)).toBe("#foo=1");
    expect(readHash("#foo=1&vigie=t%3Acar")).toEqual({ locations: [], types: ["car"] });
    expect(readHash("#foo=1")).toBeNull();
  });
  it("reads a link to one event, and only that", () => {
    const k = "0123456789abcdef";
    expect(readEventLink(`#vigie=e:${k}`)).toBe(k);
    expect(readEventLink(`#foo=1&vigie=e%3A${k}`)).toBe(k); // some apps escape the colon
    for (const bad of ["", "#vigie=l:cour", "#vigie=e:", `#vigie=e:${k}0`, "#vigie=e:<script>", "#vigie=%"]) {
      expect(readEventLink(bad)).toBeNull();
    }
  });
  it("hash wins over storage, storage over defaults; a calendar jump isn't sticky", () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null,
                      setItem: (k: string, v: string) => void store.set(k, v) } as unknown as Storage;
    const defaults = { locations: [], types: ["person" as const] };
    expect(loadFilters({ hash: "", storage, path: "/d/v", syncUrl: true, defaults })).toEqual(defaults);
    saveFilters({ locations: ["abri"], types: [], day_to: "2026-01-01" }, { storage, path: "/d/v" });
    expect(loadFilters({ hash: "", storage, path: "/d/v", syncUrl: true, defaults })).toEqual(
      { locations: ["abri"], types: [], day_to: undefined });
    expect(loadFilters({ hash: "#vigie=t:car", storage, path: "/d/v", syncUrl: true, defaults }).types).toEqual(["car"]);
    expect(loadFilters({ hash: "#vigie=t:car", storage, path: "/d/v", syncUrl: false, defaults }).locations).toEqual(["abri"]);
  });
});
