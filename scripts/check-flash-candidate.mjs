import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),root='output/stage-1-flash-review';fs.mkdirSync(root,{recursive:true});
const source=JSON.parse(fs.readFileSync('verification/hd-kit/stage-1-runtime-art.json'));
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const reports=[];
 for(const mode of ['solo','coop']){
  const frames=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const first=source.reports.find(r=>r.mode===mode).bindings.find(b=>b.checks?.density?.status==='fail').first;
  const page=await browser.newPage({viewport:{width:1536,height:1440}});await page.goto('http://127.0.0.1:5189/?effects=v2');
  await page.evaluate(async()=>{
   const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
   const core=new NesCore(),baseline=new NesCore(),rom=await(await fetch('/roms/superc.nes')).arrayBuffer();for(const c of [core,baseline]){c.loadRomBuffer(rom);c.nativeScene.verified=true;c.muted=true;}
   document.body.innerHTML='<canvas width="1536" height="1440"></canvas>';document.body.style.margin='0';
   const canvas=document.querySelector('canvas'),renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);
   window.lab={core,baseline,renderer,canvas,frame:0};
  });const results=[];
  for(const target of [first,first+1,first+2,first+3]){
   const result=await page.evaluate(({frames,target})=>{
    const l=window.lab;while(l.frame<target){const pad=frames[l.frame];for(const c of [l.core,l.baseline]){c.nativeBackground.enabled=l.frame>=target-2;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;}
    const before=JSON.stringify(l.core.nes.toJSON()),variants=l.renderer.variants.get('shared:2:15'),candidate=variants.at(-1);
    const used=l.core.nativeScene.scene.enemies.filter(a=>a.visible&&a.code===15).some(a=>l.renderer.findArt(a)===candidate);
    l.renderer.render();const first=l.canvas.toDataURL();l.renderer.render();
    return {frame:target,used,readOnly:before===JSON.stringify(l.core.nes.toJSON()),parity:before===JSON.stringify(l.baseline.nes.toJSON()),stable:first===l.canvas.toDataURL()};
   },{frames,target});assert(result.readOnly&&result.parity&&result.stable);results.push(result);
   await page.screenshot({path:`${root}/${mode}-${target}-on.png`});
   await page.evaluate(()=>{const l=window.lab;l.saved=l.renderer.variants.get('shared:2:15').pop();l.renderer.render();});
   await page.screenshot({path:`${root}/${mode}-${target}-off.png`});
   await page.evaluate(()=>{const l=window.lab;l.renderer.variants.get('shared:2:15').push(l.saved);});
  }assert(results.some(r=>r.used),'Candidate must actually be selected');
  const terminal=await page.evaluate(frames=>{
   const l=window.lab;while(l.frame<frames.length){const pad=frames[l.frame];for(const c of [l.core,l.baseline]){c.nativeBackground.enabled=false;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;if(l.core.nativeScene.ram[0x18]===4&&l.core.nativeScene.ram[0x50]===1)break;}
   return {frame:l.frame,stage:l.core.nativeScene.ram[0x50]+1,parity:JSON.stringify(l.core.nes.toJSON())===JSON.stringify(l.baseline.nes.toJSON())};
  },frames);assert(terminal.stage===2&&terminal.parity);reports.push({mode,results,terminal});console.log(mode,results,terminal);await page.close();
 }
 fs.writeFileSync('verification/hd-kit/stage-1-flash-runtime.json',JSON.stringify({status:'候选',reports,scope:'Original power-on first-stage route. Exact selected flash candidate, on/off screenshot comparisons and endpoint parity. Default off; full art acceptance pending.'},null,2));
}finally{await browser.close();await server.close();}
