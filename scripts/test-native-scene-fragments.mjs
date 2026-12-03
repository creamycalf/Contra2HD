import fs from 'node:fs';import assert from 'node:assert/strict';import jsnes from 'jsnes';import {importTs} from './lib/import-ts.mjs';
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const {resolveNativeSceneFragments}=await importTs('src/render/NativeSceneFragments.ts');
const rom=fs.readFileSync('public/roms/superc.nes').toString('binary'),results=[];
for(let stage=1;stage<=8;stage++){
 const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom);
 const observer=new NativeBackgroundObserver(n.ppu);n.fromJSON(JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`)));n.frame();
 const {modules}=JSON.parse(fs.readFileSync(`output/scene-production/stage-${stage}/modules.json`));
 const before=JSON.stringify(n.toJSON()),fragments=resolveNativeSceneFragments(observer,modules);assert(fragments.length);
 const coverage=new Uint8Array(256*240);let partials=0,samples=0;
 for(const f of fragments){if(f.width<32||f.height<32)partials++;
  for(let y=f.y;y<f.y+f.height;y++)for(let x=f.x;x<f.x+f.width;x++){
   assert.equal(coverage[y*256+x],0,`Overlapping source modules at stage ${stage} ${x},${y}`);coverage[y*256+x]=1;
   const row=observer.rows[y],col=Math.floor((x+row.fineX)/8),native=observer.tiles[row.tiles[col]],v=native.pixels[row.fineY*8+(x+row.fineX)%8];
   for(const c of f.candidates){const m=modules[c.id],sx=f.sx+x-f.x,sy=f.sy+y-f.y+c.sourceY,index=Math.floor(sy/8)*4+Math.floor(sx/8);assert.equal(Number(m.signatures[index][sy%8*8+sx%8]),v);assert.equal(m.palettes[index][v],row.palettes[col][v]);samples++;}
  }
 }
 assert(partials>0);assert.equal(JSON.stringify(n.toJSON()),before);
 // A changed middle scanline must reject the affected complete source block.
 const target=fragments.find(f=>f.width===32&&f.height>=24);assert(target);
 const row=observer.rows[target.y+4],col=Math.floor((target.x+row.fineX)/8),old=row.tiles[col];row.tiles[col]=-1;
 assert(!resolveNativeSceneFragments(observer,modules).some(f=>f.x===target.x&&f.y===target.y));row.tiles[col]=old;
 results.push({stage,fragments:fragments.length,partials,samples,coveredPixels:coverage.reduce((a,b)=>a+b,0),stateUnchanged:true});console.log(results.at(-1));
}
fs.mkdirSync('output/native-background',{recursive:true});fs.writeFileSync('output/native-background/fragment-verification.json',JSON.stringify({status:'PASS',scope:'Eight entrance fixtures; exact source reconstruction including nametable boundary fragments, not full playthrough',results},null,2));
