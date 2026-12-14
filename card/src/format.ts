import type { Lang } from "./i18n";

/** Today's date (YYYY-MM-DD) in HA's time zone. */
export function todayIn(tz: string, now = new Date()): string {
  // formatToParts, not a locale's layout: WebKit's "en-CA" isn't YYYY-MM-DD (it threw "Invalid Date")
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Aujourd'hui", "Hier", "Mercredi 10 décembre", or "Mercredi 10 décembre 2020" in another year. */
export function dayLabel(day: string, today: string, lang: Lang, t: (k: string) => string): string {
  if (day === today) return t("today");
  if (day === addDays(today, -1)) return t("yesterday");
  const d = new Date(`${day}T12:00:00Z`);
  const opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  if (day.slice(0, 4) !== today.slice(0, 4)) opts.year = "numeric";
  const s = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", opts).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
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
