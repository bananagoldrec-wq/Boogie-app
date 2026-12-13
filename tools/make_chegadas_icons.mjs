// Gera os ícones do app Chegadas: um avião pousando, branco, sobre o
// azul de sistema da Apple em degradê — no jeito dos ícones do iPhone.
// Precisa do Playwright (o mesmo Chromium dos outros scripts):
//   node tools/make_chegadas_icons.mjs
// Saída: icons/icon-chegadas-192-v2.png, icons/icon-chegadas-512-v2.png e
// icons/apple-touch-icon-chegadas-v2.png (180). O desenho do avião é o
// "flight_land" do Material Icons (Apache 2.0).
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

// mesmo jeito do make_pato_carta.mjs: playwright local ou o global
const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require("playwright");
} catch {
  playwright = require(path.join(execSync("npm root -g").toString().trim(), "playwright"));
}
const { chromium } = playwright;

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "icons");
const PLANE = "M2.5 19h19v2h-19v-2zm7.18-5.73 4.35 1.16 5.31 1.42c.8.21 1.62-.26 1.84-1.06.21-.8-.26-1.62-1.06-1.84l-5.31-1.42-2.76-9.02L10.12 2v8.28L5.15 8.95l-.93-2.32-1.45-.39v5.17l1.6.43 5.31 1.43z";

const svg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4fb0ff"/><stop offset="1" stop-color="#0a6cff"/>
  </linearGradient></defs>
  <rect width="100" height="100" fill="url(#g)"/>
  <g transform="translate(22 20) scale(2.35)"><path d="${PLANE}" fill="#fff"/></g>
</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of [["icon-chegadas-192-v2.png", 192], ["icon-chegadas-512-v2.png", 512], ["apple-touch-icon-chegadas-v2.png", 180]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0">${svg(size)}</body></html>`);
  await page.locator("svg").screenshot({ path: path.join(ROOT, name) });
  console.log(name);
}
await browser.close();
