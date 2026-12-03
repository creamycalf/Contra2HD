import fs from 'node:fs';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),base=process.argv[3]||'http://127.0.0.1:5176';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const report=[];
try{const page=await browser.newPage({viewport:{width:1040,height:1010}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);await page.waitForFunction(()=>!document.querySelector('#btn-start-game').disabled);
 await page.evaluate(async()=>{const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts'),{NATIVE_ROM_SHA256}=await import('/src/emu/NativeSceneReader.ts');
  const core=new NesCore(),rom=await(await fetch('/roms/superc.nes')).arrayBuffer();core.loadRomBuffer(rom);core.muted=true;core.nativeScene.verified=[...new Uint8Array(await crypto.subtle.digest('SHA-256',rom))].map(x=>x.toString(16).padStart(2,'0')).join('')===NATIVE_ROM_SHA256;
  document.body.innerHTML='<div id="label" style="padding:8px;color:white;background:#14212c;font:14px sans-serif"></div><canvas id="capture" width="1024" height="960"></canvas>';const canvas=document.querySelector('#capture'),renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;window.lab={core,renderer};
 });
 for(let stage=1;stage<=8;stage++){
  const state=JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`,'utf8'));
  const result=await page.evaluate(({state,stage})=>{const {core,renderer}=window.lab;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();let p1=false,enemy=false,replaced=0,seenEnemies=0;
   for(let i=0;i<360;i++){if(i===0)core.buttonDown(1,stage===2||stage===6?'UP':'RIGHT');if(i===140)core.buttonUp(1,stage===2||stage===6?'UP':'RIGHT');core.stepFrame();renderer.render();const s=core.nativeScene.scene;p1||=core.presentation.replaced.some(x=>x.kind==='player');enemy||=core.presentation.replaced.some(x=>x.kind==='enemy');replaced+=renderer.replacedCount;seenEnemies+=s.enemies.filter(e=>e.visible).length;
    if(enemy&&i>100)break;
   }
   const s=core.nativeScene.scene;document.querySelector('#label').textContent='AREA '+stage+' · 原版关卡入口诊断 · 角色高清 / 场景仍为原图';return{stage:s.stage+1,overhead:s.overhead,p1,enemy,replaced,seenEnemies};
  },{state,stage});
  console.log(JSON.stringify(result));assert.equal(result.stage,stage);assert(result.p1,`No HD player in stage ${stage}`);if(stage===1||stage===2)assert(result.enemy,`No HD soldier in stage ${stage}`);await page.screenshot({path:`output/native-reference/hd-stage-${stage}.png`,fullPage:true});report.push(result);
 }
 assert.deepEqual(errors,[]);fs.writeFileSync('output/native-reference/stage-browser-verification.json',JSON.stringify({status:'PASS',method:'Injected original level-initialization fixtures, not a playthrough',stages:report,errors},null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}

