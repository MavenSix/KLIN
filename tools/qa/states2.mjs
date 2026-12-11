import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
const out='/home/claude/exp/out/s/';
const URL='http://127.0.0.1:8765/index.html';
const snap=(p)=>p.evaluate(()=>({cls:document.documentElement.className,status:document.getElementById('status')?.textContent,loaded:window.KILN_SCRUB?.loaded,failed:window.KILN_SCRUB?.failed,shown:window.KILN_SCRUB?.shown}));
{ const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await c.newPage();
  await p.route('**/frames/*.webp',r=>r.abort());
  const t0=Date.now(); await p.goto(URL,{waitUntil:'load'});
  for(const s of [10,20,40,70]){ await p.waitForTimeout(Math.max(0,s*1000-(Date.now()-t0))); console.log('all-blocked t='+s+'s',JSON.stringify(await snap(p))); }
  await p.screenshot({path:out+'st_fail_top.png'});
  await p.evaluate(()=>scrollTo(0,3600)); await p.waitForTimeout(800);
  await p.screenshot({path:out+'st_fail_tear.png'});
  await c.close(); }
{ const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await c.newPage();
  await p.route(/frames\/f\d*[13579]\.webp$/,r=>r.abort());
  const t0=Date.now(); await p.goto(URL,{waitUntil:'load'});
  for(const s of [20,40]){ await p.waitForTimeout(Math.max(0,s*1000-(Date.now()-t0))); console.log('odd-blocked t='+s+'s',JSON.stringify(await snap(p))); }
  await p.evaluate(()=>{scrollTo(0,window.KILN_SCRUB.yAtFrame(101)); }); await p.waitForTimeout(2500);
  console.log('odd-blocked after scroll to f101',JSON.stringify(await snap(p)));
  await p.screenshot({path:out+'st_partial_f101.png'});
  await c.close(); }
await b.close();
