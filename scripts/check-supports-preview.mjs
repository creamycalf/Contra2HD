import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const withdrawn=process.argv.includes('--withdrawn'),out=withdrawn?'output/stage-1-supports-withdrawn':'output/stage-1-supports-review';fs.mkdirSync(out,{recursive:true});
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});await server.listen();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const reports=[];
try{
 const off=await browser.newPage();await off.goto('http://127.0.0.1:5189/');const defaultOff=await off.evaluate(async()=>{const {NativeWorldSceneRenderer}=await import('/src/render/NativeWorldSceneRenderer.ts');return !new NativeWorldSceneRenderer().supportsPreviewEnabled;});assert(defaultOff);await off.close();
 for(const mode of ['solo','coop']){
  const pads=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const page=await browser.newPage({viewport:{width:1536,height:1440}});await page.goto('http://127.0.0.1:5189/?supports=v2');
  await page.evaluate(async pads=>{const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');const rom=await(await fetch('/roms/superc.nes')).arrayBuffer(),core=new NesCore(),baseline=new NesCore();for(const c of [core,baseline]){c.loadRomBuffer(rom);c.nativeScene.verified=true;c.muted=true;}document.body.innerHTML='<canvas width="1536" height="1440"></canvas>';document.body.style.margin='0';const canvas=document.querySelector('canvas'),r=new NativeHdRenderer(canvas,core);await r.assetsReady;await r.worldScenes.load(core,true);window.supportLab={core,baseline,canvas,r,pads,frame:0};},pads);
  const results=[];
  for(const target of [2600,2721,2800,3000]){
   const shot=await page.evaluate(target=>{const l=window.supportLab,{core,baseline,r,canvas,pads}=l;while(l.frame<target){for(const c of [core,baseline]){c.nativeBackground.enabled=l.frame>=target-2;const pad=pads[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;}
    const before=JSON.stringify(core.nes.toJSON());r.worldScenes.supportsPreviewEnabled=true;r.render();const on=canvas.toDataURL(),a=canvas.getContext('2d').getImageData(0,0,1536,1440).data,pixels=r.worldScenes.supportsPreviewPixels;r.render();const stable=on===canvas.toDataURL();r.worldScenes.supportsPreviewEnabled=false;r.render();const off=canvas.toDataURL(),b=canvas.getContext('2d').getImageData(0,0,1536,1440).data;let changed=0,damage=0;const ram=core.nativeScene.ram,cx=ram[0x63]*256+ram[0xfd],cy=ram[0x82]*240+ram[0xfc];
    for(let y=0;y<1440;y++)for(let x=0;x<1536;x++){const i=(y*1536+x)*4;if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2]&&a[i+3]===b[i+3])continue;changed++;const nx=Math.floor(x/6),ny=Math.floor(y/6),wx=cx+nx,wy=cy+ny;if(nx<8||nx>=248||ny<8||ny>=232||core.presentation.spriteVisible[ny*256+nx]||wx<2080||wx>=2320||wy<440||wy>=512)damage++;}
    return {on,off,result:{frame:target,pixels,changed,damage,stable,readOnly:before===JSON.stringify(core.nes.toJSON()),parity:before===JSON.stringify(baseline.nes.toJSON())}};
   },target);
   for(const k of ['on','off'])fs.writeFileSync(`${out}/${mode}-${target}-${k}.png`,Buffer.from(shot[k].split(',')[1],'base64'));results.push(shot.result);assert(shot.result.stable&&shot.result.readOnly&&shot.result.parity&&shot.result.damage===0);console.log(mode,shot.result);
  }
  if(withdrawn)assert(results.every(r=>r.pixels===0&&r.changed===0),'Withdrawn candidate must leave installed art untouched');else assert(results.some(r=>r.pixels>0&&r.changed>0),'Candidate must really contribute');
  const terminal=await page.evaluate(()=>{const l=window.supportLab,{core,baseline,pads}=l;while(l.frame<pads.length){const pad=pads[l.frame];for(const c of [core,baseline]){c.nativeBackground.enabled=false;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;if(core.getRam()[0x18]===4&&core.getRam()[0x50]===1)break;}return {frame:l.frame,stage:core.getRam()[0x50]+1,parity:JSON.stringify(core.nes.toJSON())===JSON.stringify(baseline.nes.toJSON())};});assert(terminal.stage===2&&terminal.parity);reports.push({mode,results,terminal});await page.close();
 }
 fs.writeFileSync(`verification/hd-kit/stage-1-supports-${withdrawn?'withdrawn':'runtime'}.json`,JSON.stringify({status:withdrawn?'已安装':'候选',defaultOff,withdrawn,reports,scope:withdrawn?'Original power-on both modes. Rejected candidate contributes zero pixels and query on/off images identical. Installed art preserved; read-only/stability/independent first-stage endpoint parity.':'Original power-on first-stage controller routes, both modes; on/off fixed-frame1536x1440 captures. Exact installed source guards and clip retained. Candidate alpha crop has bottom anchorworld512; top6px is still clipped by historical y440 boundary. Read-only/stability/independent endpoint parity; not full structure/foot or upper-storey acceptance.'},null,2));
}finally{await browser.close();await server.close();}
