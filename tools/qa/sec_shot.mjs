import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const [size, ids, tag] = process.argv.slice(2); const [w,h]=size.split('x').map(Number);
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
const p = await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();
await p.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.KILN_SCRUB && document.documentElement.classList.contains('ready'),null,{timeout:60000});
await p.waitForFunction(()=>window.KILN_SCRUB.loaded+window.KILN_SCRUB.failed>=window.KILN_SCRUB.N,null,{timeout:120000}).catch(()=>{});
for (const id of ids.split(',')) {
  const y = await p.evaluate(id=>{const e=document.getElementById(id).getBoundingClientRect();return Math.max(0,e.top+scrollY+e.height/2-innerHeight/2)},id);
  await p.evaluate(y=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,y)},y); await p.waitForTimeout(3500);
  await p.screenshot({path:`/home/claude/exp/out/${tag}_${id}.png`});
}
await b.close();
