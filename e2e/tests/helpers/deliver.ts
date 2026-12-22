/** Test clips delivered to the dev media folder like the user's pipeline does. */
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, renameSync, unlinkSync } from "node:fs";

const POOL = "/media/.vigie-testpool";
const SORTED = "/media/reolink/sorted";
const STAGING = "/media/reolink/e2e-staging";
export const key = (n: string) => createHash("sha1").update(n).digest("hex").slice(0, 16);

export function parisStamp(offsetS = 0): string {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
    minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(Date.now() + offsetS * 1000));
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g("year")}${g("month")}${g("day")}${g("hour")}${g("minute")}${g("second")}`;
}

/** Deliver like the pipeline: copy elsewhere on the same volume, then an atomic rename. */
export function deliver(name: string) {
  mkdirSync(STAGING, { recursive: true });
  const src = readdirSync(POOL).find((f) => f.startsWith("cour-day-") && f.endsWith("-h264-fs.mp4"))!;
  copyFileSync(`${POOL}/${src}`, `${STAGING}/${name}`);
  const t = Date.now();
  renameSync(`${STAGING}/${name}`, `${SORTED}/${name}`);
  return t;
}

/** Take back delivered clips (those a test hasn't already deleted). */
export function takeBack(names: string[]) {
  for (const n of names) try { unlinkSync(`${SORTED}/${n}`); } catch { /* already gone */ }
}
