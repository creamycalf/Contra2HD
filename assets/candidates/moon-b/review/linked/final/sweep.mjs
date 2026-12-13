import fs from 'node:fs';import {createServer} from 'vite';import {pathToFileURL} from 'node:url';
process.env.TEMP=fs.realpathSync('assets/candidates/actors-b/.browser-temp');process.env.TMP=process.env.TEMP;
const {chromium}=await import(pathToFileURL('C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs').href);
const root='assets/candidates/moon-b/review/linked/final';fs.mkdirSync(root,{recursive:true});
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(s=>s.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const targets=[150,200,260,305,350,400,480,600,865,1249,1800,2434,3434,6000,9500,12000,12120,21345,21600,21900,22500,23752,24168,24432,24848,25573,25885,26400,27778,28194,28818,29205,30000,31000,32000,32785];
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5214,strictPort:true,hmr:false,watch:{ignored:['**/assets/candidates/**','**/output/**','**/dist/**']}}});let browser;const results=[],errors=[];
try{await server.listen();browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--js-flags=--max-old-space-size=8192']});const page=await browser.newPage({viewport:{width:640,height:600}});page.on('pageerror',e=>errors.push(String(e).slice(0,350)));await page.route('**/src/main.ts',r=>r.fulfill({contentType:'application/javascript',body:''}));await page.goto('http://127.0.0.1:5214');
const initial=await page.evaluate(async()=>{const{NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');document.body.innerHTML='<canvas width="640" height="600"></canvas>';document.body.style.margin='0';const canvas=document.querySelector('canvas'),core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);const defaultOff=!renderer.artPreviewEnabled;await renderer.prepareTrialBosses();renderer.artPreviewEnabled=true;const p=renderer.previewForStage(1);p.enabled=true;await p.ensureReady();p.occlusionEnabled=true;p.enemyLightingEnabled=true;const p3=renderer.previewForStage(3);p3.enabled=true;await p3.ensureReady();p.animationEnabled=p3.animationEnabled=true;window.lab={core,renderer,canvas,frame:0};return{defaultOff,nightLighting:p.nightLighting,atlasTiles:p.atlas.length,screens:p.pieces.length,waterMasks:p.waterMasks.size};});

const audit=await page.evaluate(({frames})=>{
 const l=window.lab,c=l.canvas.getContext('2d'),stages=[],samples=[0,0,0,0],emptyEdges=[],bright=[],maxX=[0,0,0,0];
 for(let f=0;f<34500;f++){
  const pad=frames[f];l.core.nativeBackground.enabled=(f<12700||f>21100)&&f%90>=85;
  for(let p=1;p<=2;p++)for(let b=0;b<8;b++)l.core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);
  l.core.stepFrame();
  const s=l.core.nativeScene.scene;
  if(s?.gameRoutine!==4||s.levelRoutine!==3)continue;
  const stage=s.stage+1;
  if(stages.at(-1)!==stage)stages.push(stage);
  if(stage===4)break;
  if(![1,3].includes(stage)||f%90!==89)continue;
  l.renderer.render(false);samples[stage]++;maxX[stage]=Math.max(maxX[stage],l.renderer.previewForStage(stage).camera.x);
  const data=c.getImageData(20,20,600,560).data;
  let edges=[0,0,0,0],white=0;
  for(let i=0;i<data.length;i+=4){
   if(data[i]>245&&data[i+1]>245&&data[i+2]>245)white++;
   if(data[i]+data[i+1]+data[i+2]>5&&data[i+3]===255)continue;
   const x=i/4%600,y=Math.floor(i/2400);
   if(x===0)edges[0]++;if(x===599)edges[1]++;if(!y)edges[2]++;if(y===559)edges[3]++;
  }
  if(edges.some(n=>n>500))emptyEdges.push({stage,frame:f+1,edges});
  bright.push(white/(600*560));
 }
 return {stages,samples,maxX,emptyEdges,peakNearWhiteFraction:Math.max(...bright)};
},{frames});
console.log(audit,errors);fs.writeFileSync(root+'/sweep.json',JSON.stringify({audit,errors},null,2));
if(errors.length||audit.stages.join()!=='1,2,3,4')throw Error('Transition check');
}finally{if(browser)await browser.close();await server.close()}
