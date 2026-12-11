import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
for (const [w,h] of [[1440,900],[1301,877],[1366,768]]) {
  const p = await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();
  await p.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
  await p.waitForFunction(()=>window.KILN_SCRUB,null,{timeout:60000});
  const r = await p.evaluate(()=>{const e=document.getElementById('notes').getBoundingClientRect();return {top:Math.round(e.top+scrollY),h:Math.round(e.height),vh:innerHeight,total:document.documentElement.scrollHeight}});
  const ys=[]; for(let y=r.top; y<r.top+r.h-r.vh+1; y+=Math.round(r.vh*0.8)) ys.push(Math.round(y)); ys.push(r.top+r.h-r.vh);
  console.log(w+'x'+h, JSON.stringify(r), 'y:'+[...new Set(ys)].join(',y:'));
  await p.close();
}
await b.close();
