import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const out='output/stage-2-plasma-review';fs.mkdirSync(out,{recursive:true});
const source=JSON.parse(fs.readFileSync('verification/hd-kit/stage-2-runtime-art-emitted.json'));
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});await server.listen();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const reports=[];
try{
 for(const mode of ['solo','coop']){
  const targets=[...new Set(source.reports.find(r=>r.mode===mode).bindings.filter(b=>(b.code>=84&&b.code<=88)||(b.code>=21&&b.code<=24)).map(b=>b.first))].sort((a,b)=>a-b);
  const pads=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/');
  const defaultOff=await page.evaluate(async pads=>{
   const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
   const rom=await(await fetch('/roms/superc.nes')).arrayBuffer(),core=new NesCore(),baseline=new NesCore();
   for(const c of [core,baseline]){c.loadRomBuffer(rom);c.nativeScene.verified=true;c.muted=true;}
   const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1440;
   const r=new NativeHdRenderer(canvas,core);await r.assetsReady;await r.worldScenes.load(core,true);window.lab={core,baseline,canvas,r,pads,frame:0};return !r.plasmaEnabled;
  },pads);assert(defaultOff);const results=[];
  for(const target of targets){
   const shot=await page.evaluate(target=>{
    const l=window.lab,{core,baseline,r,canvas,pads}=l;
    while(l.frame<target){for(const c of [core,baseline]){c.nativeBackground.enabled=l.frame>=target-2;const pad=pads[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;}
    const before=JSON.stringify(core.nes.toJSON());r.plasmaEnabled=true;r.render();const on=canvas.toDataURL();r.render();const stable=on===canvas.toDataURL();
    const used=core.presentation.replaced.filter(a=>r.selected.get(a)?.electricImage).map(a=>({kind:a.kind,code:a.code,x:a.x,y:a.y,bounds:r.selected.get(a).bounds}));
    r.plasmaEnabled=false;r.render();const off=canvas.toDataURL();
    return {on,off,result:{frame:target,used,changed:on!==off,stable,readOnly:before===JSON.stringify(core.nes.toJSON()),parity:before===JSON.stringify(baseline.nes.toJSON())}};
   },target);for(const k of ['on','off'])fs.writeFileSync(`${out}/${mode}-${target}-${k}.png`,Buffer.from(shot[k].split(',')[1],'base64'));
   assert(shot.result.stable&&shot.result.readOnly&&shot.result.parity);results.push(shot.result);console.log(mode,shot.result.frame,shot.result.used.map(a=>a.code),shot.result.changed);
  }
  const terminal=await page.evaluate(()=>{const l=window.lab,{core,baseline,pads}=l;while(l.frame<pads.length){const pad=pads[l.frame];for(const c of [core,baseline]){c.nativeBackground.enabled=false;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;if(core.getRam()[0x18]===4&&core.getRam()[0x50]===2)break;}return {frame:l.frame,stage:core.getRam()[0x50]+1,parity:JSON.stringify(core.nes.toJSON())===JSON.stringify(baseline.nes.toJSON())};});
  assert(terminal.stage===3&&terminal.parity);assert(results.some(r=>r.changed&&r.used.length));reports.push({mode,defaultOff,results,terminal});await page.close();
 }
 const used=new Set(reports.flatMap(r=>r.results.flatMap(v=>v.used.map(a=>a.code))));for(const code of [21,22,84,85,86,87,88])assert(used.has(code),`Missing actual effect ${code}`);
 fs.writeFileSync('verification/hd-kit/stage-2-plasma-runtime.json',JSON.stringify({status:'候选',scope:'Original power-on solo/coop, exact emitted CHR-selected effects, deterministic native phases/bounds/recoil/clipping, no independent clock. No terrain=v2. Native stage-3 endpoint parity.',reports},null,2));
}finally{await browser.close();await server.close();}
