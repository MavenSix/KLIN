// usage: node cam_tune.mjs <url> <outdir> <WxH> <selector> <camName> '<json array of overrides>'
import {createRequire} from 'node:module';
import fs from 'node:fs';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const [url, outDir, size, sel, camName, optsArg] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
fs.mkdirSync(outDir, {recursive: true});
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars']});
const page = await (await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1})).newPage();
await page.goto(url, {waitUntil: 'load'});
await page.waitForFunction(() => document.documentElement.classList.contains('gl-ready'), null, {timeout: 240000});
await page.waitForTimeout(2500);
const y = await page.evaluate((sel) => { const el = document.querySelector(sel); const r = el.getBoundingClientRect(); return Math.round(r.top + scrollY + Math.max(0, (r.height - innerHeight) / 2)); }, sel);
await page.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); }, y);
const opts = JSON.parse(optsArg);
for (let i = 0; i < opts.length; i++) {
  await page.evaluate(([n, o]) => { Object.assign(window.KILN_PAGE.CAMS[n], o); window.KILN_PAGE.measure(); window.KILN_PAGE.snap(); }, [camName, opts[i]]);
  const f0 = await page.evaluate(() => window.KILN_PAGE.frames);
  await page.waitForFunction((f) => window.KILN_PAGE.frames >= f + 3, f0, {timeout: 120000});
  const file = `${outDir}/${camName}_${i}.png`;
  await page.screenshot({path: file});
  console.log(file, JSON.stringify(opts[i]));
}
await browser.close();
