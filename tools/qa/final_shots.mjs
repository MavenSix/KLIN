import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
const jobs=[[1440,900,10724,'n1440'],[390,844,11664,'n390'],[1440,900,0,'h1440']];
for (const [w,h,y,tag] of jobs){
  const p = await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();
  await p.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
  await p.waitForFunction(()=>window.KILN_SCRUB && document.documentElement.classList.contains('ready'),null,{timeout:60000});
  await p.waitForFunction(()=>window.KILN_SCRUB.loaded+window.KILN_SCRUB.failed>=window.KILN_SCRUB.N,null,{timeout:120000}).catch(()=>{});
  await p.evaluate(y=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,y)},y); await p.waitForTimeout(900);
  await p.screenshot({path:'/home/claude/exp/out/'+tag+'.png'}); await p.close();
}
await b.close();
