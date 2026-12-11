// Measures real contrast of copy against the rendered 3D scene: hides text colour, screenshots, samples the pixels under every text box.
import {createRequire} from 'node:module';
import fs from 'node:fs';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const [size, targetsArg, tag] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
fs.mkdirSync('/home/claude/exp/out/c', {recursive: true});
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars']});
const page = await (await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1})).newPage();
await page.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'load'});
await page.waitForFunction(() => document.documentElement.classList.contains('gl-ready'), null, {timeout: 240000});
await page.waitForTimeout(2500);
await page.addStyleTag({content: '.copy *,.panel *,.bar *{color:transparent!important;text-shadow:none!important;border-color:transparent!important;text-decoration-color:transparent!important}.btn{background:transparent!important}.layers button[aria-current]{background:transparent!important}'});
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const LUM = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const LINK = 0.4104, LINK_INK = 0.8208;  // ink-2 and ink relative luminance
const out = [];
for (const t of targetsArg.split(',')) {
  const [sel, frac] = t.split('@');
  const y = await page.evaluate(([sel, frac]) => { const el = document.querySelector(sel); const r = el.getBoundingClientRect(); const top = r.top + scrollY; return Math.round(frac !== undefined ? top + (r.height - innerHeight) * parseFloat(frac) : top + Math.max(0, (r.height - innerHeight) / 2)); }, [sel, frac]);
  await page.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); }, y);
  await page.waitForTimeout(150);
  await page.evaluate(() => window.KILN_PAGE.snap());
  const f0 = await page.evaluate(() => window.KILN_PAGE.frames);
  await page.waitForFunction((f) => window.KILN_PAGE.frames >= f + 3, f0, {timeout: 120000});
  const rects = await page.evaluate(() => [...document.querySelectorAll('.copy p, .copy h1, .copy h2, .panel h2, .panel .intro, .panel .over, .layers button, .copy .over, .spec th, .spec td, .facts dd, .facts dt')].map((e) => { let r = e.getBoundingClientRect(); const box = e.closest('.layers'); if (box) { const b = box.getBoundingClientRect(); const x0 = Math.max(r.left, b.left), y0 = Math.max(r.top, b.top), x1 = Math.min(r.right, b.right), y1 = Math.min(r.bottom, b.bottom); r = {left: x0, top: y0, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0)}; } const big = parseFloat(getComputedStyle(e).fontSize) >= 24; return {x: r.left, y: r.top, w: r.width, h: r.height, big, tag: e.tagName, cls: e.className, txt: e.textContent.trim().slice(0, 24)}; }).filter((r) => r.h > 0 && r.y + r.h > 0 && r.y < innerHeight));
  const buf = await page.screenshot();
  fs.writeFileSync(`/home/claude/exp/out/c/${tag}_${t.replace(/[^a-z0-9.@]/gi, '')}.png`, buf);
  const info = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0); return {w: img.width, h: img.height, data: Array.from(g.getImageData(0, 0, img.width, img.height).data)};
  }, buf.toString('base64'));
  let worst = {cr: 99};
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x)), x1 = Math.min(info.w, Math.ceil(r.x + r.w)), y0 = Math.max(0, Math.floor(r.y)), y1 = Math.min(info.h, Math.ceil(r.y + r.h));
    const ls = [];
    for (let yy = y0; yy < y1; yy += 2) for (let xx = x0; xx < x1; xx += 2) { const i = (yy * info.w + xx) * 4; ls.push(LUM(info.data[i], info.data[i + 1], info.data[i + 2])); }
    if (!ls.length) continue;
    ls.sort((a, b) => a - b);
    const p99 = ls[Math.min(ls.length - 1, Math.floor(ls.length * 0.99))];
    const isInk = r.big || /^H[12]$/.test(r.tag);
    const lt = isInk ? LINK_INK : LINK;
    const c = (lt + 0.05) / (p99 + 0.05);
    if (c < worst.cr) worst = {cr: +c.toFixed(2), bg: +p99.toFixed(3), tag: r.tag, txt: r.txt};
  }
  out.push(`${t}: worst ${worst.cr}:1 behind ${worst.tag} "${worst.txt}" (p99 bg luminance ${worst.bg})`);
}
console.log(size + '\n' + out.join('\n'));
await browser.close();
