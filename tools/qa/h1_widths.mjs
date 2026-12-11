// usage: node h1_widths.mjs <url> <W,W,...> ; prints h1 font size, copy width and line count per viewport width
import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const [url, widths] = process.argv.slice(2);
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--hide-scrollbars']});
for (const W of widths.split(',').map(Number)) {
  const page = await browser.newPage({viewport: {width: W, height: 877}});
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.classList.contains('gl-ready') || document.documentElement.classList.contains('no-gl'), null, {timeout: 120000});
  const r = await page.evaluate(() => {
    const h = document.querySelector('h1'); const rg = document.createRange(); rg.selectNodeContents(h);
    const tops = new Set([...rg.getClientRects()].map((x) => Math.round(x.top)));
    return {fs: getComputedStyle(h).fontSize, copyW: Math.round(h.closest('.copy').getBoundingClientRect().width), lines: tops.size, textW: Math.round(Math.max(...[...rg.getClientRects()].map((x) => x.width)))};
  });
  console.log(W, JSON.stringify(r));
  await page.close();
}
await browser.close();
