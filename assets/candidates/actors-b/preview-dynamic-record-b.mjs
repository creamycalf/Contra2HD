import fs from 'node:fs';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
fs.mkdirSync('assets/candidates/actors-b/.browser-temp',{recursive:true});
process.env.TEMP=fs.realpathSync('assets/candidates/actors-b/.browser-temp');
process.env.TMP=process.env.TEMP;
const {chromium}=await import(pathToFileURL('C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs').href);
const root='assets/candidates/actors-b/stage3-runtime/dynamic-demo';fs.mkdirSync(root,{recursive:true});
const manifest=JSON.parse(fs.readFileSync('public/hdpack/scenes/stage-3-preview-b/manifest.json'));
const targets=[23960];
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(s=>s.startsWith('|')).slice(0,Math.max(...targets)).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/assets/candidates/**','**/public/hdpack/scenes/stage-3-preview-b/**','**/output/**','**/dist/**']}}});
let browser;const results=[],errors=[];
try{
 await server.listen();
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:1200}});
 page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
 await page.route('**/src/main.ts',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await page.goto('http://127.0.0.1:5189');
 const initial=await page.evaluate(async()=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
  document.body.innerHTML='<canvas width="1280" height="1200"></canvas>';document.body.style.cssText='margin:0;padding:0';
  const canvas=document.querySelector('canvas'),core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
  const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;
  const defaultOff=renderer.stage3Preview.enabled===false;renderer.stage3Preview.allowUnreviewedForAudit=true;await renderer.stage3Preview.ensureReady();renderer.stage3Preview.enabled=true;
  window.lab={core,renderer,canvas,frame:0};return{defaultOff,pieces:renderer.stage3Preview.pieces.length};
 });
 if(!initial.defaultOff||initial.pieces!==26)throw Error('Default-off or piece count check failed');
 for(const target of targets){
  const result=await page.evaluate(({frames,target})=>{
   const l=window.lab;while(l.frame<target){const pad=frames[l.frame];l.core.nativeBackground.enabled=l.frame>=target-4;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)l.core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);l.core.stepFrame();l.frame++;}
   const before=JSON.stringify(l.core.nes.toJSON());l.renderer.render();const readOnly=before===JSON.stringify(l.core.nes.toJSON()),s=l.core.nativeScene.scene;
   return{frame:target,stage:s.stage+1,routine:s.levelRoutine,sub:l.core.nativeScene.ram[0x3e],camera:l.renderer.stage3Preview.camera,pieces:l.renderer.stage3Preview.drawnPieces,readOnly,players:s.players.map(p=>({x:p.x,y:p.y,code:p.code,state:p.state})),bossTiles:l.renderer.bosses.matchedTiles,bossParts:l.renderer.bosses.partsDrawn,props:l.renderer.worldProps.drawn,enemies:s.enemies.filter(e=>e.visible).map(e=>({type:e.type,code:e.code,state:e.state,x:e.x,y:e.y})),fade:l.renderer.fade.active};
  },{frames,target});
  results.push(result);await page.locator('canvas').screenshot({path:`${root}/frame-${target}.png`});
  if(!result.readOnly)throw Error('Renderer mutated emulator state');
  if(results.length%6===0)console.log('captured',results.length,'frame',target,'stage',result.stage);
 }
 const recording=await page.evaluate(async()=>{const l=window.lab,p=l.renderer.stage3Preview;const state=JSON.stringify(l.core.nes.toJSON());p.animationEnabled=true;const stream=l.canvas.captureStream(30),recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:4000000}),chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const stopped=new Promise(resolve=>recorder.onstop=resolve);recorder.start();const start=performance.now(),t0=l.core.nativeScene.atmosphereFrame;while(performance.now()-start<10000){l.core.nativeScene.atmosphereFrame=t0+Math.floor((performance.now()-start)*.06);l.renderer.render();await new Promise(r=>requestAnimationFrame(r));}recorder.stop();await stopped;stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:'video/webm'}),array=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<array.length;i+=8192)binary+=String.fromCharCode(...array.subarray(i,i+8192));l.core.nativeScene.atmosphereFrame=t0;return{base64:btoa(binary),readOnly:state===JSON.stringify(l.core.nes.toJSON()),duration:10,clock:'固定输入帧的独立装饰时钟样片；正式读取原版atmosphereFrame'};});fs.writeFileSync(root+'/stage3-water-foliage-10s.webm',Buffer.from(recording.base64,'base64'));delete recording.base64;fs.writeFileSync(root+'/recording.json',JSON.stringify(recording,null,2));
 fs.writeFileSync(root+'/verification.json',JSON.stringify({initial,scope:'Power-on original controller replay only; no state/RAM writes. Art screenshots require visual review; not gameplay acceptance.',results,errors,serverClosedOnExit:true},null,2));
 console.log('preview replay finished',results.length,'captures','errors',errors.length);
}finally{if(browser)await browser.close();await server.close();console.log('temporary server closed');}
