import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
for (const [w,h] of [[1301,877],[1440,900],[390,844]]) {
  const p = await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,120))); p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,120))});
  await p.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
  await p.waitForFunction(()=>window.KILN_SCRUB && document.documentElement.classList.contains('ready'),null,{timeout:60000});
  await p.waitForFunction(()=>window.KILN_SCRUB.loaded+window.KILN_SCRUB.failed>=window.KILN_SCRUB.N,null,{timeout:120000}).catch(()=>{});
  const H = await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
  for (let i=0;i<=60;i++){ await p.evaluate(y=>scrollTo(0,y),Math.round(H*i/60)); await p.waitForTimeout(60); }
  const info = await p.evaluate(()=>({loaded:window.KILN_SCRUB.loaded,failed:window.KILN_SCRUB.failed,N:window.KILN_SCRUB.N,hscroll:document.documentElement.scrollWidth>innerWidth}));
  console.log(w+'x'+h, JSON.stringify(info), 'errors:', errs.length, errs.slice(0,3).join(' | '));
  await p.close();
}
await b.close();
