import { describe, expect, it } from "vitest";
import { addDays, dayLabel, eventTitle, todayIn } from "../src/format";
import { STRINGS, errorKey, pickLang, translator } from "../src/i18n";

const t = translator("fr");

describe("dates in HA's time zone", () => {
  it("today in Paris differs from UTC near midnight", () => {
    const d = new Date("2026-12-13T23:30:00Z"); // 00:30 on the 14th in Paris
    expect(todayIn("Europe/Paris", d)).toBe("2026-12-14");
    expect(todayIn("UTC", d)).toBe("2026-12-13");
  });
  it("always returns YYYY-MM-DD, whatever the engine's locale data", () => {
    expect(todayIn("Europe/Paris", new Date("2026-01-05T10:00:00Z"))).toMatch(/^2026-01-05$/);
  });
  it("adds days across months and DST", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
  });
  it("labels days like Netatmo", () => {
    expect(dayLabel("2026-12-14", "2026-12-14", "fr", t)).toBe("Aujourd'hui");
    expect(dayLabel("2026-12-13", "2026-12-14", "fr", t)).toBe("Hier");
    expect(dayLabel("2026-12-10", "2026-12-14", "fr", t)).toBe("Jeudi 10 décembre");
    expect(dayLabel("2020-01-01", "2026-12-14", "fr", t)).toBe("Mercredi 1 janvier 2020");
    expect(dayLabel("2026-12-10", "2026-12-14", "en", translator("en"))).toBe("Thursday 10 December");
  });
});

describe("strings", () => {
  it("titles join type labels in order", () => {
    expect(eventTitle(["person", "cat"], t)).toBe("Personne, Animal");
    expect(eventTitle(["person", "car"], translator("en"))).toBe("Person, Vehicle");
  });
  it("fr and en have the same keys, no empty values", () => {
    expect(Object.keys(STRINGS.en).sort()).toEqual(Object.keys(STRINGS.fr).sort());
    for (const lang of ["fr", "en"] as const) {
      for (const [k, v] of Object.entries(STRINGS[lang])) expect(v, `${lang}.${k}`).not.toBe("");
    }
  });
  it("interpolates parameters", () => {
    expect(t("new_events", { n: 3 })).toBe("3 nouveaux événements");
  });
  it("picks the language", () => {
    expect(pickLang("auto", "en-GB")).toBe("en");
    expect(pickLang(undefined, "fr")).toBe("fr");
    expect(pickLang("fr", "en")).toBe("fr");
  });
  it("maps backend errors to messages, never raw text", () => {
    expect(errorKey({ code: "home_assistant_error", translation_key: "restore_conflict" })).toBe("restore_conflict");
    expect(errorKey({ code: "unauthorized" })).toBe("unauthorized");
    expect(errorKey(new Error("boom"))).toBe("unknown_error");
  });
});
