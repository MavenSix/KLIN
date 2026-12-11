import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl','--hide-scrollbars']});
const page = await (await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
const t0=Date.now();
await page.goto('http://127.0.0.1:8766/index.html',{waitUntil:'load'});
await page.waitForFunction(()=>document.documentElement.classList.contains('gl-ready'),null,{timeout:280000});
console.log('gl-ready after',((Date.now()-t0)/1000).toFixed(1),'s');
await page.waitForTimeout(2500);
await page.addStyleTag({content:'.copy,.bar,.panel,#status,.skip{visibility:hidden!important}'});
const mid=(id)=>page.evaluate((id)=>{const r=document.getElementById(id).getBoundingClientRect();return Math.max(0,r.top+scrollY+r.height/2-innerHeight/2)},id);
for (const t of ['hero','screen','keys','rugged']) {
  const y=await mid(t);
  await page.evaluate((y)=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,y)},y);
  await page.waitForTimeout(3500);
  await page.screenshot({path:`/home/claude/exp/out/three_${t}.png`});
  console.log('shot',t,y);
}
await browser.close();
