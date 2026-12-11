// Diagnostic: does headless Chrome here give WebGL, and does the built page reach window.SIM.ready?
import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');

const [html, extra] = process.argv.slice(2);
const extraArgs = extra ? extra.split(',') : [];
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--hide-scrollbars', ...extraArgs],
});
const page = await browser.newPage({viewport: {width: 1600, height: 900}});
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.addInitScript(() => { window.__CAPTURE = true; });

const gl = await page.evaluate(() => {
  const c = document.createElement('canvas');
  const g = c.getContext('webgl2') || c.getContext('webgl');
  if (!g) return 'NO WEBGL';
  const ext = g.getExtension('WEBGL_debug_renderer_info');
  return ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'webgl ok (no renderer info)';
});
console.log('webgl:', gl);

await page.goto('file://' + html);
let ready = false;
const t0 = Date.now();
try {
  await page.waitForFunction(() => window.SIM && window.SIM.ready, null, {timeout: Number(process.env.T || 40000)});
  ready = true;
} catch (e) {
  ready = false;
}
console.log('SIM.ready:', ready, 'after', ((Date.now() - t0) / 1000).toFixed(1), 's');
if (!ready) {
  const state = await page.evaluate(() => ({hasSIM: !!window.SIM, canvas: !!document.getElementById('gl'), appChildren: document.getElementById('app')?.children.length}));
  console.log('page state:', JSON.stringify(state));
}
console.log(logs.slice(0, 12).join('\n') || '(no console output)');
await browser.close();
