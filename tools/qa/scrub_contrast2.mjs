// Contrast of copy against the rendered frames: hide text, screenshot, sample the pixels under every text box, compare with the text colour.
// usage: node scrub_contrast.mjs WxH tag target[,target...]   (targets as in scrub_shots.mjs)
import {createRequire} from 'node:module';
import fs from 'node:fs';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const [size, tag, targetsArg] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
fs.mkdirSync('/home/claude/exp/out/c2', {recursive: true});
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--hide-scrollbars']});
const page = await (await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1})).newPage();
await page.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'load'});
await page.waitForFunction(() => window.KILN_SCRUB && document.documentElement.classList.contains('ready'), null, {timeout: 60000});
await page.waitForFunction(() => window.KILN_SCRUB.loaded + window.KILN_SCRUB.failed >= window.KILN_SCRUB.N, null, {timeout: 120000}).catch(() => {});
await page.waitForTimeout(400);
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const LUM = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const SEL = '.copy p, .copy h1, .copy h2, .panel h2, .panel .intro, .panel .over, .layers button .nm, .layers button .n, .layers .note, .copy .over, .spec th, .spec td, .spec caption, .facts dd, .facts dt, .facts li, .foot, .src, .stage-note, .btn';
const rows = [];
for (const t of targetsArg.split(',')) {
  const y = await page.evaluate((t) => {
    const S = window.KILN_SCRUB; const [k, v] = t.split(':');
    const mid = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2); };
    if (k === 'hero') return 0;
    if (k === 'nf') { const r = document.getElementById('notes').getBoundingClientRect(); return r.top + scrollY + Math.max(0, r.height - innerHeight) * parseFloat(v); }
    if (k === 'tear') { const r = document.getElementById('teardown').getBoundingClientRect(); return r.top + scrollY + (r.height - innerHeight) * parseFloat(v); }
    if (k === 'layer') return S.yAtFrame(S.layerMid[parseInt(v, 10)]);
    if (k === 'y') return parseFloat(v);
    return mid(k);
  }, t);
  await page.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); }, y);
  await page.waitForTimeout(900);
  await page.evaluate(() => window.KILN_SCRUB.snap());
  await page.waitForTimeout(250);
  const rects = await page.evaluate((SEL) => {
    const col = (e) => { const m = getComputedStyle(e).color.match(/[\d.]+/g).map(Number); return m.slice(0, 3); };
    return [...document.querySelectorAll(SEL)].map((e) => {
      let r = e.getBoundingClientRect(); const box = e.closest('.layers');
      if (box) { const b = box.getBoundingClientRect(); const x0 = Math.max(r.left, b.left), y0 = Math.max(r.top, b.top), x1 = Math.min(r.right, b.right), y1 = Math.min(r.bottom, b.bottom); r = {left: x0, top: y0, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0)}; }
      const fs = parseFloat(getComputedStyle(e).fontSize), fw = parseInt(getComputedStyle(e).fontWeight, 10);
      const big = fs >= 24 || (fs >= 18.66 && fw >= 700);
      const onBtn = e.classList.contains('btn');
      return {x: r.left, y: r.top, w: r.width, h: r.height, big, col: col(e), tag: e.tagName, cls: e.className, txt: e.textContent.trim().slice(0, 28), btn: onBtn, aria: e.closest('[aria-current]') !== null};
    }).filter((r) => r.h > 0 && r.y + r.h > 0 && r.y < innerHeight && r.w > 0);
  }, SEL);
  await page.addStyleTag({content: '.copy *,.panel *,.bar *{color:transparent!important;text-shadow:none!important;border-color:transparent!important}.btn{background:transparent!important}.layers button[aria-current]{background:transparent!important}#status{visibility:hidden!important}#mk{opacity:0!important}'});
  const buf = await page.screenshot();
  await page.evaluate(() => { const s = [...document.querySelectorAll('style')].pop(); s.remove(); });
  fs.writeFileSync(`/home/claude/exp/out/c2/${tag}_${t.replace(/[^a-z0-9]/gi, '_')}.png`, buf);
  const info = await page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0); return {w: img.width, h: img.height, data: Array.from(g.getImageData(0, 0, img.width, img.height).data)}; }, buf.toString('base64'));
  let worst = {cr: 99, txt: ''};
  for (const r of rects) {
    if (r.btn) continue;   // the button carries its own solid background
    const x0 = Math.max(0, Math.floor(r.x)), x1 = Math.min(info.w, Math.ceil(r.x + r.w)), y0 = Math.max(0, Math.floor(r.y)), y1 = Math.min(info.h, Math.ceil(r.y + r.h));
    const ls = [];
    for (let yy = y0; yy < y1; yy += 2) for (let xx = x0; xx < x1; xx += 2) { const i = (yy * info.w + xx) * 4; ls.push(LUM(info.data[i], info.data[i + 1], info.data[i + 2])); }
    if (!ls.length) continue;
    ls.sort((a, b) => a - b);
    const bg = ls[Math.min(ls.length - 1, Math.floor(ls.length * 0.98))];
    const lt = LUM(...r.col);
    const cr = (Math.max(lt, bg) + 0.05) / (Math.min(lt, bg) + 0.05);
    const need = r.big ? 3 : 4.5;
    if (cr < worst.cr) worst = {cr, txt: r.txt, need, cls: r.cls};
  }
  rows.push({t, worst});
  console.log(t.padEnd(10), 'worst', worst.cr.toFixed(2) + ':1', worst.cr >= worst.need ? 'pass' : 'FAIL', `need ${worst.need}`, JSON.stringify(worst.txt));
}
await browser.close();
