import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';

const stage=Number(process.argv[3]||1),out=process.argv[4]||`output/stage-${stage}-environment`;
const romSha256=crypto.createHash('sha256').update(fs.readFileSync('public/roms/superc.nes')).digest('hex');
assert.equal(romSha256,JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).romSha256);
fs.mkdirSync(out,{recursive:true});
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const reports=[];
try{
 for(const mode of ['solo','coop']){
  const movie=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8');
  const inputSha256=crypto.createHash('sha256').update(movie).digest('hex');
  const frames=movie.split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const page=await browser.newPage({viewport:{width:1536,height:1440}});
  await page.goto('http://127.0.0.1:5189/?terrain=v2&depth=v2');
  await page.evaluate(async()=>{
   const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
   const core=new NesCore(),baseline=new NesCore(),rom=await(await fetch('/roms/superc.nes')).arrayBuffer();
   for(const c of [core,baseline]){c.loadRomBuffer(rom);c.muted=true;c.nativeScene.verified=true;}
   document.body.innerHTML='<canvas width="1536" height="1440"></canvas>';document.body.style.margin='0';
   const canvas=document.querySelector('canvas'),r=new NativeHdRenderer(canvas,core);await r.assetsReady;await r.worldScenes.load(core,true);
   window.env={core,baseline,r,canvas,frame:0,seenProps:new Map(),samples:[],start:null,sampleSectors:new Set(),endingFrames:0};
  });
  await page.evaluate(frames=>{window.env.frames=frames;},frames);
  let done=false;
  while(!done){
   const chunk=await page.evaluate(stage=>{
    const l=window.env,{core,baseline,r,canvas,frames}=l;let captures=[];
    for(let n=0;n<240&&l.frame<frames.length;n++){
     const target=l.frame+1,s=core.nativeScene.scene,active=s?.stage===stage-1&&s.gameRoutine===4;
     const ram=core.nativeScene.ram,sector=`${Math.floor((ram[0x63]*256+ram[0xfd])/240)}:${Math.floor((ram[0x82]*240+ram[0xfc])/240)}`;
     const sample=active&&(stage===1?[600,1400,2100,2600,2721,2800,3000].includes(target):stage>=4?s.levelRoutine===3&&!l.sampleSectors.has(sector)&&l.samples.length<16&&target%120===0:(s.levelRoutine===3&&(l.start===null||target-l.start>=300&&l.samples.length<7&&target%300===0)));
     if(sample)l.sampleSectors.add(sector);
     const observe=sample||(active&&target%120===0);
     for(const c of [core,baseline]){c.nativeBackground.enabled=observe;const pad=frames[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)c.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);c.stepFrame();}l.frame++;
     const now=core.nativeScene.scene;
     if(now?.stage===stage-1&&now.gameRoutine===4)r.depth.trackCamera(core);
     if(now?.stage===stage-1&&now.gameRoutine===4&&l.start===null)l.start=l.frame;
     if(observe&&now?.stage===stage-1&&now.levelRoutine===3){
      const before=sample?JSON.stringify(core.nes.toJSON()):null;
      r.render();
      for(const prop of r.worldProps.drawn){const key=`${prop.kind}/${prop.id}`,f=r.worldProps.frames.find(f=>f.id===prop.id&&(f.kind||'tank')===prop.kind&&(f.stage||2)===stage);
       const found=l.seenProps.get(key)||{...prop,first:l.frame,last:l.frame,samples:0,image:f?.image,bounds:f?.bounds,effectivePixels:f?{w:f.bitmap.width,h:f.bitmap.height}:null,density:f?Math.min(f.bitmap.width/f.bounds.w,f.bitmap.height/f.bounds.h):null};found.last=l.frame;found.samples++;l.seenProps.set(key,found);
      }
      if(sample){
       const hd=canvas.toDataURL();r.render();const stable=hd===canvas.toDataURL();
       const candidatePlacement=r.depth.placement;
       r.depth.overheadLocked=false;r.render();const depthOff=canvas.toDataURL(),legacyPlacement=r.depth.placement;r.depth.overheadLocked=true;
       const native=document.createElement('canvas');native.width=256;native.height=240;const nc=native.getContext('2d');nc.putImageData(new ImageData(new Uint8ClampedArray(core.frameBuffer.buffer.slice(0)),256,240),0,0);
       const ownership=document.createElement('canvas');ownership.width=256;ownership.height=240;const oc=ownership.getContext('2d'),im=oc.createImageData(256,240);
       const counts={terrain:0,sceneOutsideTerrain:0,intersection:0,sprite:0},tiles=[];
       for(let y=8;y<232;y++)for(let x=8;x<248;x++){const i=y*256+x,terrain=!!r.terrain.mask[i],scene=!!r.worldScenes.covered[i],sprite=!!core.presentation.spriteVisible[i];if(terrain)counts.terrain++;if(scene&&!terrain)counts.sceneOutsideTerrain++;if(scene&&terrain)counts.intersection++;if(sprite)counts.sprite++;const rgb=sprite?[255,255,255]:terrain&&scene?[255,200,0]:terrain?[0,200,120]:scene?[220,0,180]:[0,0,0];im.data.set([...rgb,255],i*4);}
       oc.putImageData(im,0,0);
       for(const row of core.nativeBackground.rows){if(!row||row.y%8!==0||row.y<8||row.y>=232)continue;for(let col=0;col<32;col++){const tile=core.nativeBackground.tiles[row.tiles[col]];tiles.push({x:col*8-row.fineX,y:row.y,chr:row.indices[col],palette:row.palettes[col],signature:tile?.signature});}}
       const dc=document.createElement('canvas');dc.width=1536;dc.height=1440;r.depth.render(dc.getContext('2d'),core,1536,1440);const a=dc.getContext('2d').getImageData(0,0,1536,1440).data;let painted=0,protectedWrites=0,luma=0;
       for(let y=0;y<1440;y++)for(let x=0;x<1536;x++){const i=(y*1536+x)*4;if(!a[i+3])continue;painted++;luma+=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];const nx=Math.floor(x/6),ny=Math.floor(y/6),pi=ny*256+nx;if(nx<8||nx>=248||ny<8||ny>=232||core.presentation.spriteVisible[pi]||core.presentation.backgroundOpaque[pi]||!core.presentation.backgroundEmpty[pi])protectedWrites++;}
       if(now.overhead&&candidatePlacement&&Math.abs(candidatePlacement.x-(1536-candidatePlacement.w)/2)>.0001)throw Error('Overhead horizontal drift');
       const result={frame:l.frame,stage:now.stage+1,overhead:now.overhead,counts,depth:{painted,protectedWrites,luma:painted?luma/painted:null,travelX:r.depth.travelX,travelY:r.depth.travelY,candidatePlacement,legacyPlacement},props:r.worldProps.drawn,readOnly:before===JSON.stringify(core.nes.toJSON()),parity:before===JSON.stringify(baseline.nes.toJSON()),stable};
       l.samples.push(result);captures.push({result,tiles,hd,depthOff,native:native.toDataURL(),ownership:ownership.toDataURL(),depth:dc.toDataURL()});
      }
     }
     const completed=core.getRam()[0x51]===1;
     if(stage===8&&now?.gameRoutine===4&&core.getRam()[0x38]===8&&completed)l.endingFrames++;
     if(l.start!==null&&(stage===8?l.endingFrames>=180:now?.gameRoutine===4&&now.stage===stage)){return {done:true,captures,terminal:{frame:l.frame,stage:now.stage+1,completed,endingFrames:l.endingFrames,parity:JSON.stringify(core.nes.toJSON())===JSON.stringify(baseline.nes.toJSON())},samples:l.samples,props:[...l.seenProps.values()]};}
    }
    return {done:l.frame>=frames.length,captures,frame:l.frame};
   },stage);
   for(const capture of chunk.captures){for(const key of ['hd','depthOff','native','ownership','depth'])fs.writeFileSync(`${out}/${mode}-${capture.result.frame}-${key}.png`,Buffer.from(capture[key].split(',')[1],'base64'));fs.writeFileSync(`${out}/${mode}-${capture.result.frame}-tiles.json`,JSON.stringify(capture.tiles));fs.writeFileSync(`${out}/${mode}-${capture.result.frame}-checks.json`,JSON.stringify(capture.result,null,2));assert(capture.result.readOnly&&capture.result.parity&&capture.result.stable,`${mode} frame${capture.result.frame}: ${JSON.stringify(capture.result)}`);assert.equal(capture.result.depth.protectedWrites,0);}
   done=chunk.done;
   if(done){assert(chunk.terminal?.parity&&(stage===8?chunk.terminal.completed&&chunk.terminal.endingFrames>=180:chunk.terminal.stage===stage+1));assert(chunk.samples.length>0);reports.push({mode,romSha256,inputSha256,samples:chunk.samples,props:chunk.props,terminal:chunk.terminal});console.log(mode,stage,chunk.samples.length,chunk.props.length,chunk.terminal);}
  }
  await page.close();
 }
 fs.writeFileSync(`verification/hd-kit/stage-${stage}-environment.json`,JSON.stringify({status:'候选',scope:'Original power-on inputs; 120-frame prop observation and fixed image samples; per-frame depth camera observation. Internal world scene enabled. Coverage proves renderer provenance only, never semantic ownership within generated art. Depth luminance is measured without an acceptance threshold. Prop bottom/pivot artwork alignment still needs independent reference.',legend:{white:'remaining native sprite, HD actors composited later',green:'terrain only',yellow:'terrain and old world scene',magenta:'world scene outside candidate terrain'},reports},null,2));
}catch(error){fs.writeFileSync(`${out}/failure.json`,JSON.stringify({stage,error:String(error),stack:error.stack},null,2));throw error;}finally{await browser.close();await server.close();}
