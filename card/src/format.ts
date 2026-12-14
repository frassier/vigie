import type { Lang } from "./i18n";

// Building an Intl.DateTimeFormat costs ~0.1 ms (x4 on a phone): rows call these on every render,
// so formatters, "today" and labels are cached (P2 regression found 2026-12-14).
const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(key: string, locale: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  let f = fmtCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, opts);
    fmtCache.set(key, f);
  }
  return f;
}

let todayMemo: { tz: string; minute: number; value: string } | undefined;

/** Today's date (YYYY-MM-DD) in HA's time zone. */
export function todayIn(tz: string, now = new Date()): string {
  const minute = Math.floor(now.getTime() / 60_000);
  if (todayMemo && todayMemo.tz === tz && todayMemo.minute === minute) return todayMemo.value;
  // formatToParts, not a locale's layout: WebKit's "en-CA" isn't YYYY-MM-DD (it threw "Invalid Date")
  const parts = fmt(`today|${tz}`, "en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const value = `${get("year")}-${get("month")}-${get("day")}`;
  todayMemo = { tz, minute, value };
  return value;
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Aujourd'hui", "Hier", "Mercredi 10 décembre", or "Mercredi 10 décembre 2020" in another year. */
const labelMemo = new Map<string, string>();

export function dayLabel(day: string, today: string, lang: Lang, t: (k: string) => string): string {
  if (day === today) return t("today");
  if (day === addDays(today, -1)) return t("yesterday");
  const year = day.slice(0, 4) !== today.slice(0, 4);
  const key = `${lang}|${year}|${day}`;
  const hit = labelMemo.get(key);
  if (hit) return hit;
  const opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  if (year) opts.year = "numeric";
  const s = fmt(`day|${lang}|${year}`, lang === "fr" ? "fr-FR" : "en-GB", opts).format(new Date(`${day}T12:00:00Z`));
  const label = s.charAt(0).toUpperCase() + s.slice(1);
  if (labelMemo.size > 2000) labelMemo.clear();
  labelMemo.set(key, label);
  return label;
}

export function monthLabel(year: number, month: number, lang: Lang): string {
  const s = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month, 1, 12)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function shortDate(epoch: number, tz: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", timeZone: tz })
    .format(new Date(epoch * 1000));
}

/** "Personne, Animal" from the event's types (canonical order from the server). */
export function eventTitle(types: string[], t: (k: string) => string): string {
  return types.map((x) => t(`type.${x}`)).join(", ");
}
