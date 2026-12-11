import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars']});
const page = await (await browser.newContext({viewport: {width: 1440, height: 900}})).newPage();
await page.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'load'});
await page.waitForFunction(() => document.documentElement.classList.contains('gl-ready'), null, {timeout: 240000});
await page.waitForTimeout(1500);
const seq = [];
for (let i = 0; i < 26; i++) {
  await page.keyboard.press('Tab');
  const r = await page.evaluate(() => {
    const e = document.activeElement; const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
    return {tag: e.tagName, text: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28), outline: cs.outlineStyle + ' ' + cs.outlineWidth, w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top)};
  });
  seq.push(r);
}
console.log(seq.map((s, i) => `${i + 1}. ${s.tag} "${s.text}" outline=${s.outline} ${s.w}x${s.h}`).join('\n'));
// skip link
await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); });
await page.keyboard.press('Tab');
const skipOutline = await page.evaluate(() => { const e = document.activeElement; return {text: e.textContent, top: Math.round(e.getBoundingClientRect().top)}; });
console.log('skip link focus', JSON.stringify(skipOutline));
// layer button click jumps
await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
const before = await page.evaluate(() => scrollY);
await page.evaluate(() => { document.querySelectorAll('#layers button')[9].focus(); });
await page.keyboard.press('Enter');
await page.waitForTimeout(1200);
const after = await page.evaluate(() => ({y: scrollY, cur: [...document.querySelectorAll('#layers button')].findIndex((b) => b.hasAttribute('aria-current')) + 1}));
console.log('layer 10 enter: scrollY', before, '->', after.y, 'current index', after.cur);
// overflow
const ov = await page.evaluate(() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth}));
console.log('horizontal overflow', JSON.stringify(ov));
await browser.close();
