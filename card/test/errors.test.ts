// P10: every error the backend can send has a French and an English message in the card.
import { describe, expect, it } from "vitest";
import backend from "../../custom_components/vigie/translations/en.json";
import { STRINGS, errorKey } from "../src/i18n";
// set only as Trash.problem at startup (shown in HA's Repairs, not sent to the card)
const STARTUP_ONLY = new Set(["trash_inside_media", "media_not_writable", "trash_not_writable"]);

describe("error messages", () => {
  const keys = Object.keys(backend.exceptions).filter((k) => !STARTUP_ONLY.has(k));
  it.each(keys)("%s has fr + en text and maps to itself", (k) => {
    expect((STRINGS.fr as Record<string, string>)[k], `fr.${k}`).toBeTruthy();
    expect((STRINGS.en as Record<string, string>)[k], `en.${k}`).toBeTruthy();
    expect(errorKey({ code: "home_assistant_error", translation_key: k })).toBe(k);
  });
  it("unknown errors get a generic message, never raw text", () => {
    expect(errorKey({ code: "x", message: "Traceback (most recent call last)" })).toBe("unknown_error");
  });
});
