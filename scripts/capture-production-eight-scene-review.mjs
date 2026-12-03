import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const root='output/production-8/scene-review';fs.mkdirSync(root,{recursive:true});
const targets=[1000,2900,4000,10000,12480,15000,19000,21500,26000,30000,34000,38000,43000,45000,48000,51000,54000,55500,58000,61000,62500,68000,73000,78000,79000,82000,86000,88000];
const pads=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});await server.listen();let browser;
try{
 const {chromium}=await import(pathToFileURL(process.argv[2]).href);browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:5189');
 await page.evaluate(async()=>{const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1440;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);window.lab={core,renderer,canvas,frame:0};});
 const records=[];
 for(const target of targets){
  const data=await page.evaluate(({pads,target})=>{const l=window.lab,{core,renderer:r,canvas}=l;while(l.frame<target){core.nativeBackground.enabled=l.frame>=target-2;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pads[l.frame][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();l.frame++;}const before=JSON.stringify(core.nes.toJSON());r.mode='hd';r.render();r.render();const hd=canvas.toDataURL();r.mode='classic';r.render();const native=canvas.toDataURL();const s=core.nativeScene.scene;return{frame:target,stage:s.stage+1,routine:s.levelRoutine,players:s.players,enemies:s.enemies.filter(a=>a.visible),hd,native,readOnly:before===JSON.stringify(core.nes.toJSON())};},{pads,target});
  const name=`stage-${data.stage}-frame-${target}`;
  for(const key of ['hd','native']){fs.writeFileSync(`${root}/${name}-${key}.png`,Buffer.from(data[key].split(',')[1],'base64'));delete data[key];}
  records.push(data);console.log({stage:data.stage,frame:target});
  fs.writeFileSync(`${root}/captures.json`,JSON.stringify({status:'CAPTURED-FOR-PER-STAGE-ART-REVIEW',pixels:[1536,1440],scope:'Original solo power-on input; exact same-state native and HD scene comparison at selected entry/middle/late/Boss points. Not whole-stage acceptance or full recording.',worldManifestSha256:crypto.createHash('sha256').update(fs.readFileSync('public/hdpack/scenes/world/manifest.json')).digest('hex'),errors,records},null,2));
 }
}finally{await browser?.close();await server.close();}
