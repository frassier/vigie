// P3: bundle budget. Fails the build over 100 KB gzipped; prints the size for the perf log.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const path = new URL("../../custom_components/vigie/frontend/vigie-card.js", import.meta.url);
const raw = readFileSync(path);
const gz = gzipSync(raw, { level: 9 }).length;
const kb = (n) => (n / 1024).toFixed(1);
console.log(`vigie-card.js: ${kb(raw.length)} KB raw, ${kb(gz)} KB gzipped (budget 100 KB, target 45 KB)`);
if (gz > 100 * 1024) {
  console.error("bundle over budget");
  process.exit(1);
}
