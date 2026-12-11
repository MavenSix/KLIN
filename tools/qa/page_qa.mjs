// usage: node page_qa.mjs <url> <outdir> <WxH> <targets comma list: #id or id@fraction> [tag] [--rm] [--nogl]
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('--'));
const [url, outDir, size, targetsArg, tag = 'p'] = args.filter((a) => !a.startsWith('--'));
const [W, H] = size.split('x').map(Number);
fs.mkdirSync(outDir, {recursive: true});
const chromeArgs = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars'];
if (flags.includes('--nogl')) chromeArgs.splice(0, chromeArgs.length, '--disable-gpu', '--disable-webgl', '--disable-3d-apis');
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: chromeArgs});
const ctx = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1, reducedMotion: flags.includes('--rm') ? 'reduce' : 'no-preference', hasTouch: W < 820, isMobile: false});
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 240)); });
page.on('requestfailed', (r) => errs.push('requestfailed: ' + r.url()));
const t0 = Date.now();
await page.goto(url, {waitUntil: 'load'});
if (!flags.includes('--nogl')) {
  await page.waitForFunction(() => document.documentElement.classList.contains('gl-ready'), null, {timeout: 240000});
  console.log('gl-ready after', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await page.waitForTimeout(2500);
} else { await page.waitForTimeout(1500); console.log('nogl classes:', await page.evaluate(() => document.documentElement.className)); }
const info = await page.evaluate(() => ({h: document.documentElement.scrollHeight, vh: innerHeight}));
console.log('page height', info.h, 'viewport', info.vh);
for (const t of targetsArg.split(',')) {
  const s = Date.now();
  const y = await page.evaluate((t) => {
    const [sel, frac] = t.split('@');
    const el = document.querySelector(sel);
    const top = el.getBoundingClientRect().top + scrollY, h = el.getBoundingClientRect().height;
    if (frac !== undefined) return Math.round(top + (h - innerHeight) * parseFloat(frac));
    return Math.round(top + Math.max(0, (h - innerHeight) / 2));
  }, t);
  await page.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, y); }, y);
  if (!flags.includes('--nogl')) {
    await page.waitForTimeout(150);
    await page.evaluate(() => window.KILN_PAGE.snap());
    const f0 = await page.evaluate(() => window.KILN_PAGE.frames);
    await page.waitForFunction((f) => window.KILN_PAGE.frames >= f + 3, f0, {timeout: 120000});
  } else await page.waitForTimeout(300);
  const name = path.join(outDir, `${tag}_${t.replace(/[^a-z0-9.@]/gi, '')}.png`);
  await page.screenshot({path: name});
  console.log(name, 'y=' + y, ((Date.now() - s) / 1000).toFixed(1) + 's');
}
if (errs.length) console.log('ERRORS\n' + [...new Set(errs)].join('\n')); else console.log('no console errors');
await browser.close();
