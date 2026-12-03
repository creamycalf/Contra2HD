import fs from 'node:fs';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),base=process.argv[3]||'http://127.0.0.1:5176';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const stage=Number(process.argv[4]||1);
const out=`output/native-environments-stage-${stage}`;fs.mkdirSync(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1040,height:1000}});await page.goto(base);
 await page.evaluate(async()=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.muted=true;core.nativeScene.verified=true;
  document.body.innerHTML='<canvas id="capture" width="1024" height="960"></canvas>';
  const canvas=document.querySelector('canvas'),renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;window.lab={core,renderer,canvas};
 });
 const state=JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`));
 const result=await page.evaluate(state=>{
  const {core,renderer,canvas}=window.lab;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();core.nativeBackground.reset();
  const observations=[];let stateMs=0,renderMs=0;
  for(let i=0;i<240;i++){
   if(i===0)core.buttonDown(1,'RIGHT');if(i===180)core.buttonUp(1,'RIGHT');if(i%90===0)core.buttonDown(1,'A');if(i%90===12)core.buttonUp(1,'A');
   let t=performance.now();core.stepFrame();stateMs+=performance.now()-t;t=performance.now();renderer.render();renderMs+=performance.now()-t;
   if(i%30===0)observations.push({frame:i,drawn:renderer.scenes.drawnFragments,pixels:renderer.scenes.replacedPixels});
  }
  const before=JSON.stringify(core.nes.toJSON());renderer.render();const a=canvas.toDataURL();renderer.render();const stable=a===canvas.toDataURL();
  const work=document.createElement('canvas');work.width=256;work.height=240;const ctx=work.getContext('2d'),raw=ctx.createImageData(256,240);new Uint32Array(raw.data.buffer).set(core.presentation.pixels);ctx.putImageData(raw,0,0);
  renderer.scenes.render(ctx,core,renderer.depth,256,240);const actual=ctx.getImageData(0,0,256,240).data;let changed=0,spriteDamage=0,borderDamage=0;
  for(let i=0;i<61440;i++)if(actual[i*4]!==raw.data[i*4]||actual[i*4+1]!==raw.data[i*4+1]||actual[i*4+2]!==raw.data[i*4+2]){
   changed++;if(core.presentation.spriteVisible[i])spriteDamage++;const x=i%256,y=Math.floor(i/256);if(x<8||x>=248||y<8||y>=232)borderDamage++;
  }
  return{observations,changed,spriteDamage,borderDamage,stateUnchanged:before===JSON.stringify(core.nes.toJSON()),stable,averageEmulationMs:stateMs/240,averageRenderMs:renderMs/240};
 },state);
 assert(result.changed>0);assert.equal(result.spriteDamage,0);assert.equal(result.borderDamage,0);assert(result.stable&&result.stateUnchanged);
 await page.screenshot({path:out+`/stage-${stage}.png`});fs.writeFileSync(out+'/verification.json',JSON.stringify({status:'PASS',scope:`Stage ${stage} atlas, entrance + 240 controller frames. Not complete environment coverage or playthrough.`,...result},null,2));console.log(JSON.stringify(result));
}finally{await browser.close();}
