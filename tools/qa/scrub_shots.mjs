// Screenshots the scrub page at given scroll targets. usage: node scrub_shots.mjs WxH tag target[,target...]
// target: hero | screen | keys | tear:<frac of teardown span> | layer:<n> | rugged | spec | notes | y:<px>
import {createRequire} from 'node:module';
import fs from 'node:fs';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const [size, tag, targetsArg, extra] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
fs.mkdirSync('/home/claude/exp/out/s', {recursive: true});
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--hide-scrollbars']});
const ctx = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1, reducedMotion: extra === 'reduce' ? 'reduce' : 'no-preference'});
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'load'});
await page.waitForFunction(() => window.KILN_SCRUB && document.documentElement.classList.contains('ready'), null, {timeout: 60000});
await page.waitForFunction(() => window.KILN_SCRUB.loaded + window.KILN_SCRUB.failed >= window.KILN_SCRUB.N, null, {timeout: 120000}).catch(() => {});
await page.waitForTimeout(500);
for (const t of targetsArg.split(',')) {
  const y = await page.evaluate((t) => {
    const S = window.KILN_SCRUB; const [k, v] = t.split(':');
    const mid = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2); };
    if (k === 'hero') return 0;
    if (k === 'tear') { const r = document.getElementById('teardown').getBoundingClientRect(); return r.top + scrollY + (r.height - innerHeight) * parseFloat(v); }
    if (k === 'layer') return S.yAtFrame(S.layerMid[parseInt(v, 10)]);
    if (k === 'y') return parseFloat(v);
    return mid(k);
  }, t);
  await page.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); }, y);
  await page.waitForTimeout(250);
  await page.evaluate(() => window.KILN_SCRUB.snap());
  await page.waitForTimeout(250);
  const info = await page.evaluate(() => ({shown: +window.KILN_SCRUB.shown.toFixed(2), li: document.querySelector('#layers [aria-current]')?.closest('li')?.dataset.layer || null, mk: document.getElementById('mk').classList.contains('on'), status: document.getElementById('status').hidden ? '' : document.getElementById('status').textContent}));
  await page.screenshot({path: `/home/claude/exp/out/s/${tag}_${t.replace(/[^a-z0-9]/gi, '_')}.png`});
  console.log(t, 'y=' + Math.round(y), JSON.stringify(info));
}
console.log('errors:', JSON.stringify(errors.slice(0, 8)));
await browser.close();
