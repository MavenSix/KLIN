import {createRequire} from 'node:module';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const {chromium} = req('playwright');
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--hide-scrollbars']});
const p = await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
await p.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.KILN_SCRUB && document.documentElement.classList.contains('ready'),null,{timeout:60000});
await p.waitForFunction(()=>window.KILN_SCRUB.loaded+window.KILN_SCRUB.failed>=window.KILN_SCRUB.N,null,{timeout:120000}).catch(()=>{});
const seq=[];
for(let i=0;i<30;i++){
  await p.keyboard.press('Tab');
  const r=await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const cs=getComputedStyle(e);const r=e.getBoundingClientRect();return {tag:e.tagName,txt:(e.textContent||'').trim().slice(0,22).replace(/\s+/g,' '),outline:cs.outlineStyle+' '+cs.outlineWidth,w:Math.round(r.width),h:Math.round(r.height),y:Math.round(scrollY)}});
  if(!r)break; seq.push(r);
}
console.log(seq.length,'tab stops');
for(const s of seq)console.log(JSON.stringify(s));
// activate a layer with the keyboard: focus layer 8 button and press Enter
const res=await p.evaluate(async()=>{const bs=[...document.querySelectorAll('.layers button')];bs[7].focus();return bs.length});
await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
console.log('after Enter on layer 8:',JSON.stringify(await p.evaluate(()=>({shown:window.KILN_SCRUB.shown,target:window.KILN_SCRUB.layerMid[7],current:document.querySelector('.layers button[aria-current] .nm')?.textContent,focus:document.activeElement.textContent.trim().slice(0,20)}))));
// all focusables: size
const small=await p.evaluate(()=>[...document.querySelectorAll('a,button,input,select,textarea,[tabindex]')].map(e=>{const r=e.getBoundingClientRect();return {t:(e.textContent||'').trim().slice(0,20),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w<24||x.h<24));
console.log('focusables under 24px:',JSON.stringify(small));
await b.close();
