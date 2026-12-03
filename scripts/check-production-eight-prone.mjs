import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const root=process.argv.find(v=>v.startsWith('--output='))?.slice(9)||'output/production-8/prone/gameplay';
const installed=process.argv.includes('--installed');
const separated=process.argv.includes('--separated');
fs.mkdirSync(root,{recursive:true});
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();
let browser;const reports=[];
try{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 for(const scenario of (separated?['left','right']:['solo','coop'])){
  const mode=separated?'coop':scenario;
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  if(!installed)await page.route('**/hdpack/actors/manifest.json',r=>r.fulfill({contentType:'application/json',body:fs.readFileSync('output/production-8/prone/candidate.json','utf8')}));
  await page.goto('http://127.0.0.1:5189');
  await page.evaluate(async()=>{
   const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
   const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
   const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1440;
   const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);
   window.lab={core,renderer,canvas,frame:0,seen:new Set(),results:[],trace:[]};
  });
  let pads=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const proneFire=()=>Array.from({length:45},(_,i)=>i%6<3?[34,34]:[32,32]);
  if(separated)pads=[...pads.slice(0,3300),...Array.from({length:42},()=>scenario==='left'?[66,130]:[130,66]),...proneFire(),scenario==='left'?[130,66]:[66,130],...proneFire()];
  for(let start=0;start<pads.length;start+=900){
   const shots=await page.evaluate(({pads,mode,separated})=>{
    const l=window.lab,{core,renderer:r,canvas}=l,shots=[];
    for(const pad of pads){
     // Observe all original frames. Enable background collection only once a new visible pose is near.
     const ram=core.getRam();core.nativeBackground.enabled=[ram[0x518],ram[0x519]].some(c=>c===22||c===23);
     for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);
     core.stepFrame();l.frame++;
     if(separated&&l.frame>=3300&&l.frame%10===0)l.trace.push({frame:l.frame,pad,codes:[ram[0x518],ram[0x519]],x:[ram[0x54c],ram[0x54d]],y:[ram[0x532],ram[0x533]],routine:ram[0x38]});
     if(separated&&(l.frame<=3342||Math.abs(ram[0x54c]-ram[0x54d])<36&&Math.abs(ram[0x532]-ram[0x533])<20))continue;
     if(ram[0x18]!==4||ram[0x38]!==3||ram[0x1f])continue;
     for(const a of core.presentation.replaced){
      if(a.kind!=='player'||![22,23].includes(a.code)||a.slot>=(mode==='solo'?1:2))continue;
      const key=`${a.slot}/${a.code}/${a.attr&64?'left':'right'}`;if(l.seen.has(key))continue;
      const before=JSON.stringify(core.nes.toJSON());r.render();const first=canvas.toDataURL();r.render();const stable=first===canvas.toDataURL();
      const ctx=canvas.getContext('2d'),full=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      const art=r.selected.get(a);r.selected.delete(a);r.render();const hidden=ctx.getImageData(0,0,canvas.width,canvas.height).data;r.selected.set(a,art);r.render();
      let visiblePixels=0;for(let i=0;i<full.length;i+=4)if(full[i]!==hidden[i]||full[i+1]!==hidden[i+1]||full[i+2]!==hidden[i+2])visiblePixels++;
      if(visiblePixels<100)continue;
      l.seen.add(key);const record={key,frame:l.frame,stage:ram[0x50]+1,x:a.x,y:a.y,attr:a.attr,visiblePixels,stable,readOnly:before===JSON.stringify(core.nes.toJSON()),imagePixels:[art.image.width,art.image.height],bounds:art.bounds};
      l.results.push(record);shots.push({...record,png:canvas.toDataURL()});
     }
    }return shots;
   },{pads:pads.slice(start,start+900),mode,separated});
   for(const shot of shots){fs.writeFileSync(`${root}/${scenario}-${shot.key.replaceAll('/','-')}-${shot.frame}.png`,Buffer.from(shot.png.split(',')[1],'base64'));console.log({mode,scenario,...shot,png:undefined});}
  }
  const results=await page.evaluate(()=>window.lab.results);
  if(separated)fs.writeFileSync(`${root}/trace-${scenario}.json`,JSON.stringify(await page.evaluate(()=>window.lab.trace),null,2));
  const required=Array.from({length:mode==='solo'?1:2},(_,p)=>[`${p}/22`,`${p}/23`]).flat();
  const missing=required.filter(k=>!results.some(r=>r.key.startsWith(k+'/')));
  reports.push({mode,scenario,errors,missing,results,scope:separated?'Power-on original input to3300 followed by authored controller-only separation and repeated firing button presses. No state loads or RAM writes. Player centres must be separated >=36x or20y. Not a normal campaign replay.':'Original power-on input. Actual individual pixel contribution measured by rendering the same state without each selected player. No state loads or RAM writes. Opposite direction is certified only when recorded below.'});
  await page.close();
 }
 const missingAcrossScenarios=separated?['0/22','0/23','1/22','1/23'].filter(k=>!reports.some(r=>r.results.some(s=>s.key.startsWith(k+'/')))):[];
 const passed=reports.every(r=>!r.errors.length&&(separated||!r.missing.length)&&r.results.every(s=>s.stable&&s.readOnly))&&!missingAcrossScenarios.length;
 fs.writeFileSync(`${root}/verification.json`,JSON.stringify({status:passed?'RUNTIME-CHECKS-PASS-ART-REVIEW-REQUIRED':'FAIL',installed,missingAcrossScenarios,reports},null,2));assert(passed);
}finally{if(browser)await browser.close();await server.close();}
