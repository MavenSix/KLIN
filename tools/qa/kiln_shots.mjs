// Renders a list of jobs from a built still page. usage: node kiln_shots.mjs <built.html> <outdir> <pose:accent[:yaw]>,<pose:accent>...
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const [html, outDir, jobsArg, tag = 'r'] = process.argv.slice(2);
fs.mkdirSync(outDir, {recursive: true});
const jobs = jobsArg.split(',').map((s) => { const [pose, accent, bg = 'paper'] = s.split(':'); return {pose, accent, bg}; });
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars']});
const page = await browser.newPage({viewport: {width: 1000, height: 1000}, deviceScaleFactor: 1});
page.on('pageerror', (e) => console.error('[page error]', e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('[console]', m.text().slice(0, 300)); });
const t0 = Date.now();
await page.goto(pathToFileURL(html).href);
await page.waitForFunction(() => window.KILN && window.KILN.ready, null, {timeout: 300000});
console.log('ready after', ((Date.now() - t0) / 1000).toFixed(1), 's');
for (const j of jobs) {
  const s = Date.now();
  const stats = await page.evaluate((job) => window.KILN.render(job), j);
  const file = path.join(outDir, `${tag}_${j.pose}_${j.accent}_${j.bg}.png`);
  await page.locator('canvas').first().screenshot({path: file});
  console.log(file, ((Date.now() - s) / 1000).toFixed(1) + 's', JSON.stringify(stats));
}
await browser.close();
