import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
const ctx = await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
const p = await ctx.newPage();
await p.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.KILN_SCRUB && document.documentElement.classList.contains('ready'),null,{timeout:60000});
await p.waitForFunction(()=>window.KILN_SCRUB.loaded+window.KILN_SCRUB.failed>=window.KILN_SCRUB.N,null,{timeout:120000}).catch(()=>{});
const H = await p.evaluate(()=>document.documentElement.scrollHeight - innerHeight);
const out=[]; const seen=new Set();
for (let i=0;i<=24;i++){ const y=Math.round(H*i/24); await p.evaluate(y=>scrollTo(0,y),y); await p.waitForTimeout(250);
  const s=await p.evaluate(()=>window.KILN_SCRUB.shown); out.push([y,Math.round(s*100)/100]); seen.add(Math.round(s*100)/100); }
console.log('positions',out.length,'distinct frames shown',seen.size);
console.log('non-integer shown values:', out.filter(([y,s])=>!Number.isInteger(s)).length);
console.log(JSON.stringify([...seen].sort((a,b)=>a-b)));
await b.close();
