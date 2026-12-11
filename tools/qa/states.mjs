import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
const out='/home/claude/exp/out/s/';
const URL='http://127.0.0.1:8765/index.html';
// 1. no JS
{ const c=await b.newContext({viewport:{width:1440,height:900},javaScriptEnabled:false}); const p=await c.newPage(); await p.goto(URL,{waitUntil:'load'});
  await p.waitForTimeout(800);
  const info=await p.evaluate?.call(p,()=>1).catch(()=>null);
  await p.screenshot({path:out+'st_nojs_top.png'});
  await p.screenshot({path:out+'st_nojs_full.png',fullPage:true});
  const h=await (await c.newPage()).goto(URL).then(()=>0).catch(()=>0);
  console.log('nojs: screenshots taken');
  await c.close(); }
// 2. all frames blocked
{ const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await c.newPage();
  await p.route('**/frames/*.webp',r=>r.abort());
  await p.goto(URL,{waitUntil:'load'}); await p.waitForTimeout(6000);
  const info=await p.evaluate(()=>({cls:document.documentElement.className,status:document.getElementById('status')?.textContent,hidden:document.getElementById('status')?.hidden,loaded:window.KILN_SCRUB?.loaded,failed:window.KILN_SCRUB?.failed}));
  console.log('all-blocked:',JSON.stringify(info));
  await p.screenshot({path:out+'st_fail_top.png'});
  await p.evaluate(()=>scrollTo(0,2700+900)); await p.waitForTimeout(600);
  await p.screenshot({path:out+'st_fail_tear.png'});
  await c.close(); }
// 3. every other frame blocked (partial)
{ const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await c.newPage();
  await p.route(/frames\/f\d*[13579]\.webp$/,r=>r.abort());
  await p.goto(URL,{waitUntil:'load'}); await p.waitForTimeout(8000);
  const info=await p.evaluate(()=>({cls:document.documentElement.className,status:document.getElementById('status')?.textContent,loaded:window.KILN_SCRUB?.loaded,failed:window.KILN_SCRUB?.failed}));
  console.log('odd-frames-blocked:',JSON.stringify(info));
  await p.evaluate(()=>{scrollTo(0,window.KILN_SCRUB.yAtFrame(101)); }); await p.waitForTimeout(800);
  console.log('odd blocked shown at f101:',JSON.stringify(await p.evaluate(()=>({shown:window.KILN_SCRUB.shown,cls:document.documentElement.className}))));
  await p.screenshot({path:out+'st_partial_f101.png'});
  await c.close(); }
// 4. slow load: first screen status
{ const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await c.newPage();
  await p.route('**/frames/*.webp',async r=>{await new Promise(s=>setTimeout(s,300)); r.continue();});
  await p.goto(URL,{waitUntil:'load'}); await p.waitForTimeout(1500);
  const info=await p.evaluate(()=>({status:document.getElementById('status')?.textContent,hidden:document.getElementById('status')?.hidden,cls:document.documentElement.className}));
  console.log('slow (300 ms/frame) at 1.5 s:',JSON.stringify(info));
  await p.screenshot({path:out+'st_slow.png'});
  await c.close(); }
await b.close();
