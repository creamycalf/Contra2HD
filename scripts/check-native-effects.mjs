import fs from 'node:fs';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),base=process.argv[3]||'http://127.0.0.1:5176';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
 await page.evaluate(async()=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=240;document.body.replaceChildren(canvas);const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;window.lab={core,renderer,canvas};
 });
 const results=[];
 for(let stage=1;stage<=8;stage++){
  const state=JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`));
  const result=await page.evaluate(({state,stage})=>{
   const {core,renderer,canvas}=window.lab;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();const codes=new Set();let projectileFrames=0;
   for(let f=0;f<360;f++){if(f%12===0)core.buttonDown(1,'B');if(f%12===4)core.buttonUp(1,'B');core.stepFrame();renderer.render();for(const a of core.presentation.replaced)if(a.kind==='projectile'){projectileFrames++;codes.add(a.code);}}
   const shared=[...renderer.art].filter(([key])=>key.startsWith('shared:'));const bullet=shared.find(([key])=>key==='shared:2:5')[1],actor={kind:'projectile',slot:0,code:5,attr:2};
   const old=bullet.pattern[0].signature;bullet.pattern[0].signature='invalid';const wrongBankRejected=!renderer.findArt(actor);bullet.pattern[0].signature=old;
   renderer.mode='classic';renderer.render();const actual=new Uint32Array(canvas.getContext('2d').getImageData(0,0,256,240).data.buffer);const classicUnchanged=actual.every((v,i)=>v===core.frameBuffer[i]);renderer.mode='hd';
   return{stage,projectileFrames,codes:[...codes],sharedFrames:shared.length,wrongBankRejected,classicUnchanged};
  },{state,stage});assert(result.wrongBankRejected&&result.classicUnchanged);assert.equal(result.sharedFrames,27);results.push(result);console.log(JSON.stringify(result));
 }
 assert(results.reduce((n,r)=>n+r.projectileFrames,0)>0,'No actual native projectile received HD art');assert.deepEqual(errors,[]);
 fs.writeFileSync('output/production-sprites/browser-verification.json',JSON.stringify({status:'PASS',scope:'Entry fixture shooting and CHR mismatch rejection; not all weapon/effect phases or playthrough',results,errors},null,2));
}finally{await browser.close();}
