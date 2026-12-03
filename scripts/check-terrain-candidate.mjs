import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const root=process.argv[3]||'output/terrain-runtime-review';fs.mkdirSync(root,{recursive:true});
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 for(const mode of ['solo','coop']){
  const frames=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const page=await browser.newPage({viewport:{width:1536,height:1440}});
  await page.goto('http://127.0.0.1:5189/?terrain=v2');
  await page.evaluate(async()=>{
   const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
   const core=new NesCore(),baseline=new NesCore(),rom=await(await fetch('/roms/superc.nes')).arrayBuffer();
   for(const c of [core,baseline]){c.loadRomBuffer(rom);c.nativeScene.verified=true;c.muted=true;}
   document.body.innerHTML='<canvas width="1536" height="1440"></canvas>';document.body.style.margin='0';
   const canvas=document.querySelector('canvas'),renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);
   window.lab={core,baseline,renderer,canvas,frame:0};
  });
  const results=[];
  for(const target of [2600,2721,2800,3000]){
   const result=await page.evaluate(({frames,target})=>{
    const l=window.lab;while(l.frame<target){const pad=frames[l.frame];for(const c of [l.core,l.baseline]){c.nativeBackground.enabled=l.frame>=target-2;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;}
    const before=JSON.stringify(l.core.nes.toJSON());l.renderer.render();const first=l.canvas.toDataURL();l.renderer.render();
    return {frame:target,pixels:l.renderer.terrain.pixels,readOnly:before===JSON.stringify(l.core.nes.toJSON()),parity:before===JSON.stringify(l.baseline.nes.toJSON()),stable:first===l.canvas.toDataURL(),stage:l.core.nativeScene.scene.stage+1};
   },{frames,target});
   await page.screenshot({path:`${root}/${mode}-${target}-on.png`});
   await page.evaluate(()=>{window.lab.renderer.terrain.enabled=false;window.lab.renderer.render();});
   await page.screenshot({path:`${root}/${mode}-${target}-off.png`});
   await page.evaluate(()=>{window.lab.renderer.terrain.enabled=true;});
   assert(result.readOnly&&result.parity&&result.stable&&result.stage===1);results.push(result);console.log(mode,result);
  }
  const video=await page.evaluate(async frames=>{
   const l=window.lab,chunks=[],stream=l.canvas.captureStream(0),track=stream.getVideoTracks()[0];
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9'});
   const stopped=new Promise(resolve=>recorder.onstop=resolve);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.start();
   const start=l.frame;
   for(let i=0;i<180;i++){
    const pad=frames[l.frame];for(const c of [l.core,l.baseline]){c.nativeBackground.enabled=true;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;
    l.renderer.render();track.requestFrame();await new Promise(r=>setTimeout(r,17));
   }
   recorder.stop();await stopped;stream.getTracks().forEach(t=>t.stop());
   const blob=new Blob(chunks,{type:'video/webm'}),data=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);});
   return {data,start,end:l.frame};
  },frames);
  fs.writeFileSync(`${root}/${mode}-3000-3180.webm`,Buffer.from(video.data.split(',')[1],'base64'));
  const terminal=await page.evaluate(frames=>{
   const l=window.lab;while(l.frame<frames.length){const pad=frames[l.frame];for(const c of [l.core,l.baseline]){c.nativeBackground.enabled=false;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;if(l.core.nativeScene.ram[0x18]===4&&l.core.nativeScene.ram[0x50]===1)break;}
   return {frame:l.frame,stage:l.core.nativeScene.ram[0x50]+1,parity:JSON.stringify(l.core.nes.toJSON())===JSON.stringify(l.baseline.nes.toJSON())};
  },frames);assert(terminal.stage===2&&terminal.parity);
  fs.writeFileSync(`${root}/${mode}.json`,JSON.stringify({status:'候选',results,video:{start:video.start,end:video.end},terminal,scope:'Original power-on controller replay, no RAM/state injection. Candidate rendered at fixed targets and video frames3000..3180; first-stage endpoint compared with independent core. Art acceptance pending.'},null,2));
  await page.close();
 }
}finally{await browser.close();await server.close();}
