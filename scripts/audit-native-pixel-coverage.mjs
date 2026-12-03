import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),mode=process.argv[3]||'coop',dir=`output/production-3-${mode}-visual`,baseOut=`output/production-3-${mode}-pixel-coverage`,out=baseOut+(process.argv[4]==='remaining'?'-remaining':'');
const remaining=process.argv[4]==='remaining'?new Set(JSON.parse(fs.readFileSync(`${baseOut}/report.json`)).samples.filter(s=>s.raw||s.availableButNotReplaced?.length).map(s=>s.frame)):null;
const records=JSON.parse(fs.readFileSync(`${dir}/report.json`)).samples.filter(s=>!remaining||remaining.has(s.frame));
const frames=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'?1<<(7-i):0),0)));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),samples=[];fs.mkdirSync(out,{recursive:true});
try{const page=await browser.newPage();await page.route('**/@vite/client',r=>r.fulfill({contentType:'application/javascript',body:''}));await page.goto('http://127.0.0.1:5176');
 await page.evaluate(async()=>{const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;const canvas=document.createElement('canvas');canvas.width=256;canvas.height=240;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;window.lab={core,renderer,canvas};});
 for(const record of records){if(record.noDma)continue;
  const result=await page.evaluate(({state,pads})=>{
   const {core,renderer,canvas}=window.lab;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();core.nativeBackground.reset();for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pads[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();
   const scene=core.nativeScene.scene;if(!scene||![3,4].includes(scene.levelRoutine))return{skip:true};
   const before=JSON.stringify(core.nes.toJSON());renderer.render();const first=canvas.toDataURL();renderer.render();const covered=new Uint8Array(61440),add=data=>{for(let i=0;i<61440;i++)if(data[i*4+3])covered[i]=1;};
   if(renderer.scenes.replacedPixels)add(renderer.scenes.maskPixels.data);for(const b of renderer.bosses.bodies)if(b.matchedTiles)add(b.pixels.data);if(renderer.arenaBands.replacedPixels)add(renderer.arenaBands.mask.getContext('2d').getImageData(0,0,256,240).data);if(renderer.backgroundEffects.replacedPixels)add(renderer.backgroundEffects.pixels.data);
   const blocks=new Map();let raw=0;
   for(let y=8;y<232;y++){const row=core.nativeBackground.rows[y];if(!row)continue;for(let x=8;x<248;x++){
    const i=y*256+x;if(covered[i]||core.presentation.spriteVisible[i])continue;const col=Math.floor((x+row.fineX)/8),sig=core.nativeBackground.tiles[row.tiles[col]]?.signature,v=Number(sig?.[row.fineY*8+(x+row.fineX)%8]);if(!v)continue;
    raw++;const bx=Math.floor(x/8)*8,by=Math.floor(y/8)*8,key=bx+':'+by,item=blocks.get(key)||{x:bx,y:by,count:0};item.count++;blocks.set(key,item);
   }}
   const actors=[...scene.players,...scene.enemies,...scene.projectiles].filter(a=>a.visible&&a.code!==1);
   return{stage:scene.stage+1,raw,blocks:[...blocks.values()],unknown:actors.filter(a=>!renderer.findArt(a)),availableButNotReplaced:actors.filter(a=>renderer.findArt(a)&&!core.presentation.replaced.includes(a)),stable:first===canvas.toDataURL(),readOnly:before===JSON.stringify(core.nes.toJSON())};
  },{state:JSON.parse(fs.readFileSync(`${dir}/${record.name}.state.json`)),pads:frames[record.frame]||[0,0]});
  samples.push({frame:record.frame,name:record.name,...result});if(samples.length%30===0)console.log({samples:samples.length,raw:samples.reduce((s,r)=>s+(r.raw||0),0)});
  fs.writeFileSync(`${out}/report.json`,JSON.stringify({scope:'Every visible nonzero native background CHR sample outside exact HD masks and visible native sprites. Restored campaign states with next recorded input; not continuous full-render certification. Available-but-not-replaced actors include native occlusion and offscreen OAM; inspect individually.',samples},null,2));
 }
 console.log({samples:samples.length,raw:samples.reduce((s,r)=>s+(r.raw||0),0),worst:samples.filter(s=>s.raw).sort((a,b)=>b.raw-a.raw).slice(0,12).map(s=>({frame:s.frame,stage:s.stage,raw:s.raw}))});
}finally{await browser.close();}
