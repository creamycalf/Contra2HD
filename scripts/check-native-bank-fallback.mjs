import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const results=[];
try {
 const page=await browser.newPage();
 await page.route('**/@vite/client',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await page.goto('http://127.0.0.1:5176');
 await page.evaluate(async()=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=240;
  const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;window.lab={core,renderer,canvas};
 });
 for(const [mode,frame] of [['coop',40500],['solo',41400]]) {
  const state=JSON.parse(fs.readFileSync(`output/production-3-${mode}-visual/stage-4-frame-${frame}.state.json`));
  const result=await page.evaluate(state=>{
   const {core,renderer,canvas}=window.lab;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();core.nativeBackground.reset();core.stepFrame();
   const before=JSON.stringify(core.nes.toJSON()),actors=core.nativeScene.scene.enemies.filter(a=>a.visible&&a.code===94);
   const shared=renderer.art.get('shared:0:94'),native=renderer.art.get('native:94');
   const selected=actors.map(a=>renderer.findArt(a)===shared?'shared':renderer.findArt(a)===native?'native':'missing');
   renderer.render();const first=canvas.toDataURL();renderer.render();
   const saved=[shared,native].map(a=>a.pattern[0].signature);
   for(const art of [shared,native])art.pattern[0].signature='invalid';
   const wrongBankRejected=actors.every(a=>!renderer.findArt(a));
   [shared,native].forEach((a,i)=>a.pattern[0].signature=saved[i]);
   return {count:actors.length,selected,replaced:actors.filter(a=>core.presentation.replaced.includes(a)).length,wrongBankRejected,stable:first===canvas.toDataURL(),readOnly:before===JSON.stringify(core.nes.toJSON())};
  },state);
  assert(result.count>0);assert(result.selected.every(s=>s===(mode==='coop'?'native':'shared')));assert.equal(result.replaced,result.count);assert(result.wrongBankRejected&&result.stable&&result.readOnly);
  results.push({mode,frame,...result});console.log(results.at(-1));
 }
 fs.writeFileSync('output/native-reference/bank-fallback-verification.json',JSON.stringify({status:'PASS',scope:'Two real stage-four CHR banks sharing sprite code 94; both matched, actual OAM replaced, corrupt patterns rejected, read-only stable rendering.',results},null,2));
} finally {await browser.close();}
