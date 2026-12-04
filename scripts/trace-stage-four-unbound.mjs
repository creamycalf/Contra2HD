import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
import {importTs} from './lib/import-ts.mjs';
import {encodePng} from './png-utils.mjs';
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts');
const {actorTiles,matchActorOam}=await importTs('src/render/NativeMetasprites.ts');
const {NativePresentationObserver}=await importTs('src/emu/NativePresentationObserver.ts');
const rom=fs.readFileSync('public/roms/superc.nes'),movie=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8');
const pads=movie.split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const manifest=JSON.parse(fs.readFileSync('public/hdpack/actors/manifest.json')),catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json'));
const targets=new Set([92,93,94,95,96,97,100,101]),seen=new Map(),out='output/stage-4-unbound';fs.mkdirSync(out,{recursive:true});
const audit=JSON.parse(fs.readFileSync('verification/hd-kit/stage-4-runtime-art.json'));
const firstUnbound=new Map(audit.reports.find(r=>r.mode==='solo').native.map(o=>[Number(/code(\d+)/.exec(o.id)[1]),o.first]));
let pixels=null;
const nes=new jsnes.NES({onFrame:fb=>{pixels=fb.slice();},onAudioSample:()=>{}});nes.loadROM(rom.toString('binary'));
const observer=new NativeSceneObserver(nes);observer.verified=true;
const presentation=new NativePresentationObserver(nes.ppu,observer);presentation.catalog=catalog;
const signature=tile=>{const top=tile&1?tile-1+256:tile;return nes.ppu.ptTile[top]?.pix.join('')+nes.ppu.ptTile[top+1]?.pix.join('');};
let frame=0;
for(;frame<pads.length;frame++){
 const pad=pads[frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);nes.frame();presentation.finish();
 const s=observer.scene;if(s?.stage!==3||s.gameRoutine!==4||s.levelRoutine!==3)continue;
 for(const actor of [...s.enemies,...s.projectiles]){
  if(!actor.visible||!targets.has(actor.code)||seen.has(actor.code)||frame+1!==firstUnbound.get(actor.code))continue;
  const bindings=manifest.pages.filter(p=>p.kind==='native').flatMap(p=>p.frames.filter(f=>f.code===actor.code).map(f=>({image:p.image,frame:f})));
  const comparisons=bindings.map(b=>({image:b.image,mismatches:(b.frame.chrPattern||[]).filter(p=>signature(p.tile)!==p.signature).map(p=>({tile:p.tile,expected:p.signature,actual:signature(p.tile)})),requiresPattern:!!b.frame.chrPattern?.length}));
  const native=catalog.sprites.find(s=>s.code===actor.code);
  const patterns=[...new Set(native.tiles.map(t=>t.tile))].map(tile=>({tile,signature:signature(tile)}));
  const slots=matchActorOam(actor,native,observer.oam);assert(slots?.length,`Actual OAM missing for ${actor.code}`);
  const tiles=actorTiles(actor,native),palette=Array.from(nes.ppu.sprPalette),sprite=Buffer.alloc(96*96*4);
  let left=96,topY=96,right=-1,bottom=-1;
  for(const t of tiles){const chr=signature(t.tile);for(let y=0;y<16;y++)for(let x=0;x<8;x++){
   const value=Number(chr[(t.attr&128?15-y:y)*8+(t.attr&64?7-x:x)]);if(!value)continue;
   const xx=t.x-actor.x+48,yy=t.y+1-actor.y+48,dx=xx+x,dy=yy+y;if(dx<0||dx>=96||dy<0||dy>=96)continue;
   const color=palette[(t.attr&3)*4+value];sprite.writeUInt32LE((color|0xff000000)>>>0,(dy*96+dx)*4);
   left=Math.min(left,dx);right=Math.max(right,dx);topY=Math.min(topY,dy);bottom=Math.max(bottom,dy);
  }}
  const bounds=right>=left?{x:left-48,y:topY-48,width:right-left+1,height:bottom-topY+1}:null;
  if(bounds){const cropped=Buffer.alloc(bounds.width*bounds.height*4);for(let y=0;y<bounds.height;y++)sprite.copy(cropped,y*bounds.width*4,((topY+y)*96+left)*4,((topY+y)*96+right+1)*4);fs.writeFileSync(`${out}/code-${actor.code}-sprite.png`,encodePng(bounds.width,bounds.height,cropped));}
  const emittedSlots=slots.filter(slot=>presentation.visibleNativeOam[slot]);
  seen.set(actor.code,{frame:frame+1,code:actor.code,name:native.name,actor,reason:actor.attr&128&&!native.compact?'native behind-background priority exclusion':!bindings.length?'no native binding':comparisons.every(c=>c.mismatches.length)?'CHR mismatch':'requires palette/selection follow-up',comparisons,patterns,palette,tiles,slots,bounds,emittedSlots,visibility:emittedSlots.length?'actual native OAM emitted nonzero visible samples':'no nonzero visible native OAM samples at this diagnostic frame',referenceScope:'End-frame CHR decode only; IRQ changes may differ from actual emitted samples. Empty end-frame pattern is not sufficient to infer whole-frame visibility.'});
  const rgba=Buffer.alloc(256*240*4);for(let i=0;i<pixels.length;i++)rgba.writeUInt32LE((pixels[i]|0xff000000)>>>0,i*4);
  fs.writeFileSync(`${out}/code-${actor.code}-frame-${frame+1}.png`,encodePng(256,240,rgba));
 }
 if(seen.size===targets.size)break;
}
assert.equal(seen.size,targets.size);
const report={status:'候选',scope:'Independent original SOLO power-on replay; actual DMA object plus current PPU pattern. Identifies why existing native CHR candidates fail. No RAM/state injection, no asset remap or art acceptance.',romSha256:crypto.createHash('sha256').update(rom).digest('hex'),inputSha256:crypto.createHash('sha256').update(movie).digest('hex'),frame:frame+1,objects:[...seen.values()]};
fs.writeFileSync('verification/hd-kit/stage-4-unbound-patterns.json',JSON.stringify(report,null,2));console.log(report.objects.map(o=>({code:o.code,frame:o.frame,reason:o.reason,mismatchedTiles:o.comparisons.map(c=>c.mismatches.length)})));
