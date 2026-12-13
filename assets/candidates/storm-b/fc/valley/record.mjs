import {spawn} from 'node:child_process';import {once} from 'node:events';import fs from 'node:fs';import {createServer} from 'vite';import {pathToFileURL} from 'node:url';
process.env.TEMP=fs.realpathSync('assets/candidates/actors-b/.browser-temp');process.env.TMP=process.env.TEMP;
const {chromium}=await import(pathToFileURL('C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs').href);
const root='assets/candidates/storm-b/fc/valley';fs.mkdirSync(root,{recursive:true});
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(s=>s.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5205+Number(process.argv[2]),strictPort:true,hmr:false,watch:{ignored:['**/assets/candidates/**','**/output/**','**/dist/**']}}});let browser;const results=[],errors=[];
try{await server.listen();browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--js-flags=--max-old-space-size=8192']});const page=await browser.newPage({viewport:{width:1024,height:960}});page.on('pageerror',e=>errors.push(String(e).slice(0,350)));await page.route('**/src/main.ts',r=>r.fulfill({contentType:'application/javascript',body:''}));await page.goto('http://127.0.0.1:'+(5205+Number(process.argv[2])));
const initial=await page.evaluate(async()=>{const{NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');document.body.innerHTML='<canvas width="1024" height="960"></canvas>';document.body.style.margin='0';const canvas=document.querySelector('canvas'),core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);const defaultOff=!renderer.artPreviewEnabled;await renderer.prepareTrialBosses();renderer.artPreviewEnabled=true;const p=renderer.previewForStage(1);p.enabled=true;await p.ensureReady();p.occlusionEnabled=true;p.enemyLightingEnabled=true;const p3=renderer.previewForStage(3);p3.enabled=true;await p3.ensureReady();p.animationEnabled=p3.animationEnabled=true;window.lab={core,renderer,canvas,frame:0};return{defaultOff,nightLighting:p.nightLighting,atlasTiles:p.atlas.length,screens:p.pieces.length,waterMasks:p.waterMasks.size};});

const stage=Number(process.argv[2]||1);
const segments=stage===1?[[290,860],[3050,3500]]:[[21500,21740,0,true],[23960,24260,true],[27700,28840]];
const file=root+'/stage'+stage+'-depth.mp4';
const encoder=spawn('ffmpeg',['-loglevel','error','-n','-f','image2pipe','-vcodec','mjpeg','-r','60','-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']});
const exit=once(encoder,'exit');
try{
await page.evaluate(frames=>{const l=window.lab;l.frames=frames;l.video=document.createElement('canvas');l.video.width=960;l.video.height=896;l.vctx=l.video.getContext('2d');},frames);
for(const [start,end,swim=false,idle=false] of segments){
 const stats=await page.evaluate(async({start,swim,idle})=>{
  const l=window.lab;
  if(l.reset){l.core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());l.core.nativeScene.verified=true;l.frame=0;}
  l.reset=swim||idle;l.swimming=0;l.motion=[];l.clocks=[];
  l.step=(alt=false)=>{const pad=alt===2?[0,0]:alt?[130,0]:l.frames[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)l.core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);l.core.stepFrame();l.frame++};
  while(l.frame<start){l.core.nativeBackground.enabled=l.frame>=start-4;l.step()}
  l.core.nativeBackground.enabled=true;return l.core.nativeScene.scene.stage+1;
 },{start,swim,idle});
 if(stats!==stage)throw Error('Unexpected stage '+stats);
 for(let f=start;f<end;f+=10){
  const batch=await page.evaluate(swim=>{const l=window.lab,images=[];
   for(let i=0;i<10;i++){l.step(swim);l.renderer.render(false);l.clocks.push(l.core.nativeScene.atmosphereFrame);if(l.frame>=27700){const p=l.renderer.previewForStage(3);l.motion.push([l.frame,l.core.nativeScene.atmosphereFrame,p.camera.x,p.camera.y,p.atmosphere.tremor.x,p.atmosphere.tremor.y,p.breaks.size]);}l.vctx.drawImage(l.canvas,32,32,960,896,0,0,960,896);images.push(l.video.toDataURL('image/jpeg',.94).split(',')[1]);if(l.core.nativeScene.scene.players[0].surface===4)l.swimming++;}
   return images;
  },idle?2:swim);
  for(const data of batch)if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain');
 }
 const swimming=await page.evaluate(()=>window.lab.swimming);
 if(swim&&!swimming)throw Error('swim route failed');
 if(start===27700)fs.writeFileSync(root+"/motion.json",JSON.stringify(await page.evaluate(()=>window.lab.motion)));results.push({clocks:await page.evaluate(()=>window.lab.clocks),stage,start,end,swim,idle,swimming});console.log(stage,start,end,swimming);
}
}finally{encoder.stdin.end();}
if((await exit)[0]!==0||errors.length)throw Error(JSON.stringify(errors));
fs.writeFileSync(root+'/video-'+stage+'.json',JSON.stringify({file,results,errors,fps:60,scope:'Selected controller replay excerpts, one frame per simulation step. Alternate swimming input flagged.'},null,2));
}finally{if(browser)await browser.close();await server.close();}
