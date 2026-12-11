import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const [w,h,page,tag] = process.argv.slice(2);
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
const p = await (await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:1})).newPage();
await p.goto('http://127.0.0.1:8765/'+page,{waitUntil:'load'});
await p.waitForFunction(()=>window.KILN_SCRUB && document.documentElement.classList.contains('ready'),null,{timeout:60000});
await p.waitForFunction(()=>window.KILN_SCRUB.loaded+window.KILN_SCRUB.failed>=window.KILN_SCRUB.N,null,{timeout:120000}).catch(()=>{});
const secs = await p.evaluate(()=>[...document.querySelectorAll('main > section')].map(e=>({id:e.id,top:e.getBoundingClientRect().top+scrollY})));
console.log('scrollHeight', await p.evaluate(()=>document.documentElement.scrollHeight));
for (let i=1;i<secs.length;i++) {
  const y = secs[i].top - 300;
  await p.evaluate(y=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,y)},y);
  await p.waitForTimeout(3500);
  const st = await p.evaluate(()=>({shown:window.KILN_SCRUB.shown}));
  await p.screenshot({path:`/home/claude/exp/out/seam_${tag}_${secs[i-1].id}_${secs[i].id}.png`});
  console.log(secs[i-1].id+'>'+secs[i].id, 'shown', st.shown);
}
await b.close();
