// Renders candidate MDI icons as Vigie badges, for picking an icon (run in devbox: node tools/dev/icon_sheet.mjs)
import { writeFileSync } from "node:fs";
import * as mdi from "../../card/node_modules/@mdi/js/mdi.js";

const names = process.argv.slice(2).length ? process.argv.slice(2)
  : ["mdiWalk", "mdiMotionSensor", "mdiMotion", "mdiRadar", "mdiWaves", "mdiBlurRadial", "mdiVibrate", "mdiPulse"];
const badge = (n) => `<figure><div class="b"><svg viewBox="0 0 24 24"><path d="${mdi[n]}"/></svg></div>
  <figcaption>${n.replace("mdi", "")}</figcaption></figure>`;
writeFileSync("/work/test-data/icons.html", `<!doctype html><meta charset=utf-8><style>
body{background:#0b0d12;color:#e8eaf0;font:14px system-ui;display:flex;gap:28px;padding:24px;flex-wrap:wrap}
figure{margin:0;text-align:center}.b{width:66px;height:66px;border-radius:50%;background:#2a2f3a;display:grid;place-items:center}
svg{width:38px;height:38px;fill:#aab1c0}figcaption{margin-top:8px}</style>${names.map(badge).join("")}`);
console.log("wrote test-data/icons.html");
