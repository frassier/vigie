// Print test annotations from a Playwright JSON report: node tools/dev/annotations.mjs report.json
import { readFileSync } from "node:fs";

const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
const walk = (suite) => {
  for (const s of suite.suites ?? []) walk(s);
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      for (const r of t.results) {
        const notes = (r.annotations ?? t.annotations ?? []).map((a) => `${a.type}: ${a.description}`);
        if (notes.length) console.log(`[${t.projectName}] ${spec.title}\n  ${notes.join("\n  ")}`);
      }
    }
  }
};
for (const s of report.suites) walk(s);
