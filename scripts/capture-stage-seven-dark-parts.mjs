import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {renderNativeParts} from './lib/boss-reference.mjs';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:5176');
 const result=await page.evaluate(async state=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts'),{locateNativeBoss,matchNativeBossRegion}=await import('/src/render/NativeBossFrames.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;const canvas=document.createElement('canvas');canvas.width=256;canvas.height=240;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;
  core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();core.nativeBackground.reset();core.stepFrame();renderer.render();
  const pack=renderer.bosses.bodies.find(b=>b.pack?.stage===7).pack,b=core.nativeBackground,origin=locateNativeBoss(b,pack.frames[0],pack.dynamicRegions);
  const parts=pack.dynamicRegions.map((r,cell)=>{const p={kind:r.kind,cell,frame:100,columns:r.width/8,rows:r.height/8,signatures:[],palettes:[]};for(let y=0;y<r.height;y+=8)for(let x=0;x<r.width;x+=8){const row=b.rows[origin.y+r.y+y],col=(origin.x+r.x+x+row.fineX)/8;p.signatures.push(b.tiles[row.tiles[col]].signature);p.palettes.push(row.palettes[col]);}return{...p,matchingNativeFrames:pack.parts.parts.filter(q=>q.kind===r.kind&&matchNativeBossRegion(b,q,origin.x+r.x,origin.y+r.y)).map(q=>q.frame)};});
  return{origin,parts};
 },JSON.parse(fs.readFileSync('output/production-3-solo-visual/stage-7-frame-78300.state.json')));
 fs.writeFileSync('output/boss-references/stage-7/dark-parts.json',JSON.stringify({columns:2,rows:1,...result},null,2));renderNativeParts('output/boss-references/stage-7/dark-parts.png',result.parts,2,1);
 console.log(result.parts.map(p=>({kind:p.kind,matching:p.matchingNativeFrames,palettes:[...new Set(p.palettes.map(p=>p.join(',')))]})));
}finally{await browser.close();}
