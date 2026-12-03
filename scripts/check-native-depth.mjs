import fs from 'node:fs';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),base=process.argv[3]||'http://127.0.0.1:5176';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),out='output/native-depth';fs.mkdirSync(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1040,height:1010}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
 await page.evaluate(async()=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.muted=true;core.nativeScene.verified=true;
  document.body.innerHTML='<div id="label" style="padding:8px;background:#14212c;color:white;font:14px sans-serif"></div><canvas id="capture" width="1024" height="960"></canvas>';
  const canvas=document.querySelector('#capture'),renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;window.lab={core,renderer,canvas};
 });
 const results=[];
 for(let stage=1;stage<=8;stage++){
  const state=JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`));
  const result=await page.evaluate(({state,stage})=>{
   const {core,renderer,canvas}=window.lab;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();
   for(let i=0;i<180;i++){if(i===0)core.buttonDown(1,stage===2||stage===6?'UP':'RIGHT');if(i===90)core.buttonUp(1,stage===2||stage===6?'UP':'RIGHT');core.stepFrame();renderer.render();}
   const before=JSON.stringify(core.nes.toJSON()),work=document.createElement('canvas');work.width=256;work.height=240;const c=work.getContext('2d'),pixels=c.createImageData(256,240);new Uint32Array(pixels.data.buffer).set(core.presentation.pixels);c.putImageData(pixels,0,0);
   renderer.depth.render(c,core,256,240);const actual=c.getImageData(0,0,256,240).data,original=pixels.data;let changed=0,outside=0;
   for(let i=0;i<256*240;i++){if(actual[i*4]===original[i*4]&&actual[i*4+1]===original[i*4+1]&&actual[i*4+2]===original[i*4+2])continue;changed++;const x=i%256,y=Math.floor(i/256);if(x<8||x>=248||y<8||y>=232||!core.presentation.backgroundEmpty[i]||core.presentation.backgroundOpaque[i]||core.presentation.spriteVisible[i])outside++;}
   renderer.mode='hd';renderer.render();const first=canvas.toDataURL();renderer.render();const pausedStable=first===canvas.toDataURL();
   const after=JSON.stringify(core.nes.toJSON());document.querySelector('#label').textContent=`AREA ${stage} · 入口诊断：高清角色与装饰远景 / 前景仍为原图`;
   return{stage,readyStages:renderer.depth.readyStages,changed,outside,pausedStable,renderStateUnchanged:before===after,replaced:renderer.replacedCount};
  },{stage,state});
  assert.deepEqual(result.readyStages,[1,2,3,4,5,6,7,8]);assert(result.changed>0);assert.equal(result.outside,0);assert(result.pausedStable&&result.renderStateUnchanged);results.push(result);console.log(JSON.stringify(result));
  await page.screenshot({path:`${out}/stage-${stage}.png`,fullPage:true});
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(`${out}/browser-verification.json`,JSON.stringify({status:'PASS',method:'Eight original level-init fixtures; not playthrough',results,errors},null,2));
}finally{await browser.close();}
