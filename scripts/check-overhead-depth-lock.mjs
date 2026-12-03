import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const stage=Number(process.argv[3]||2);
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});await server.listen();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/');
 const report=await page.evaluate(async({frames,stage})=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeDepthRenderer}=await import('/src/render/NativeDepthRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
  const depth=new NativeDepthRenderer();await depth.load();const defaultOff=!depth.overheadLocked;let frame=0;
  for(;frame<frames.length;frame++){core.nativeBackground.enabled=false;const pad=frames[frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();if(core.nativeScene.scene?.stage===stage-1&&core.nativeScene.scene?.levelRoutine===3)break;}
  const before=JSON.stringify(core.nes.toJSON()),canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1440;const ctx=canvas.getContext('2d');
  depth.trackCamera(core);const rows=[];
  for(const locked of [false,true])for(const travel of [-4096,0,4096]){
   depth.overheadLocked=locked;depth.travelX=travel;ctx.clearRect(0,0,1536,1440);depth.renderBackdrop(ctx,core,1536,1440);
   rows.push({locked,travel,...depth.placement,image:canvas.toDataURL()});
  }
  const locked=rows.filter(r=>r.locked),legacy=rows.filter(r=>!r.locked);
  return {stage,frame:frame+1,defaultOff,readOnly:before===JSON.stringify(core.nes.toJSON()),centered:locked.every(r=>Math.abs(r.x-(1536-r.w)/2)<1e-8),stableUnderHorizontalTravel:locked.every(r=>r.image===locked[0].image),legacyResponds:legacy[0].image!==legacy[2].image,rows:rows.map(({image,...row})=>row),scope:'Diagnostic renderer travel only at an original power-on level entry. No RAM/state injection. Separate from full-stage playthrough and art acceptance.'};
 },{frames,stage});
 assert(report.defaultOff&&report.readOnly&&report.centered&&report.stableUnderHorizontalTravel&&report.legacyResponds);
 fs.writeFileSync(`verification/hd-kit/stage-${stage}-depth-lock.json`,JSON.stringify(report,null,2));console.log(report);
}finally{await browser.close();await server.close();}
