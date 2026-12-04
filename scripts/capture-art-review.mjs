import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';

// Fixed-frame artwork sampling only. No terminal playback or flow validation.
const [pw,stageArg='1',out='output/stage-1-seam-review']=process.argv.slice(2);
const stage=Number(stageArg);
if(![1,2].includes(stage))throw Error('Explicit stage1/2 sample plans only');
const {chromium}=await import(pathToFileURL(pw).href);
fs.mkdirSync(out,{recursive:true});
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();let browser;
try{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const samples=[];
 for(const mode of ['solo','coop']){
  const pads=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const frames=stage===1?[2600,2721,2800]:JSON.parse(fs.readFileSync('verification/hd-kit/stage-2-environment.json')).reports.find(r=>r.mode===mode).samples.slice(0,3).map(r=>r.frame);
  const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/?alignment=v2&slope=v2&refine=v2');
  await page.evaluate(async pads=>{
   const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
   const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
   const canvas=document.createElement('canvas');canvas.width=1152;canvas.height=1080;
   const r=new NativeHdRenderer(canvas,core);await r.assetsReady;await r.worldScenes.load(core,true);window.artLab={core,r,canvas,pads,frame:0};
  },pads);
  for(const frame of frames){
   const data=await page.evaluate(target=>{
    const l=window.artLab,{core,r,canvas,pads}=l;
    while(l.frame<target){core.nativeBackground.enabled=l.frame>=target-2;const pad=pads[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();l.frame++;}
    const images={};for(const enabled of [false,true]){r.worldScenes.alignmentEnabled=enabled;r.worldScenes.slopePreviewEnabled=enabled;r.worldScenes.refinement.enabled=enabled;r.render();images[enabled?'on':'off']=canvas.toDataURL();}
    return {images,stage:core.getRam()[0x50]+1,camera:{x:core.getRam()[0x63]*256+core.getRam()[0xfd],y:core.getRam()[0x82]*240+core.getRam()[0xfc]}};
   },frame);
   if(data.stage!==stage)throw Error(`Wrong sample stage at ${mode}/${frame}: ${data.stage}`);
   for(const [key,url]of Object.entries(data.images))fs.writeFileSync(`${out}/${mode}-${frame}-${key}.png`,Buffer.from(url.split(',')[1],'base64'));
   samples.push({mode,frame,stage:data.stage,camera:data.camera});console.log(mode,frame,'captured');
  }
  await page.close();
 }
 fs.writeFileSync(`${out}/samples.json`,JSON.stringify({status:'候选',scope:'Six fixed-frame installed/candidate pairs. Playback stops at last sample; no terminal, parity, protection, or campaign validation.',samples},null,2));
}finally{if(browser)await browser.close();await server.close();}
