// Renders chosen frames of a built cutaway page, mirroring sims/capture.mjs --stills (same init flags, same draw call),
// with a longer ready-timeout because software WebGL needs about a minute to start.
// usage: node stills.mjs <built.html> <outdir> <t1,t2,...>
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');

const [html, outDir, times] = process.argv.slice(2);
fs.mkdirSync(outDir, {recursive: true});
const ts = times.split(',').map(Number);

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars'],
});
const page = await browser.newPage({viewport: {width: 1600, height: 900}, deviceScaleFactor: 1});
page.on('pageerror', (e) => console.error('[page error]', e.message));
await page.addInitScript(() => { window.__CAPTURE = true; window.__SIM_CONFIG = {}; });
await page.goto(pathToFileURL(html).href);
const t0 = Date.now();
await page.waitForFunction(() => window.SIM && window.SIM.ready, null, {timeout: 300000});
console.log('ready after', ((Date.now() - t0) / 1000).toFixed(1), 's');
await page.evaluate(() => document.fonts.ready);
const info = await page.evaluate(() => ({duration: window.SIM.duration, fps: window.SIM.fps}));
console.log('duration', info.duration, 'fps', info.fps);

for (const [i, t] of ts.entries()) {
  const s = Date.now();
  await page.evaluate((x) => window.SIM.render(x), t);
  await page.evaluate((txt) => {
    const el = document.createElement('div');
    el.id = '__t';
    el.textContent = txt;
    el.style.cssText = 'position:fixed;right:12px;top:12px;z-index:2147483647;font:600 28px monospace;color:#fff;background:rgba(0,0,0,.65);padding:4px 10px;border-radius:4px';
    document.body.appendChild(el);
  }, `t=${t.toFixed(2)}`);
  const file = path.join(outDir, `${String(i).padStart(3, '0')}.png`);
  await page.screenshot({path: file});
  await page.evaluate(() => document.getElementById('__t')?.remove());
  console.log('frame', t, 'rendered in', ((Date.now() - s) / 1000).toFixed(1), 's ->', file);
}
await browser.close();
