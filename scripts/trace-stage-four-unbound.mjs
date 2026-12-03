import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
import {importTs} from './lib/import-ts.mjs';
import {encodePng} from './png-utils.mjs';
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts');
const rom=fs.readFileSync('public/roms/superc.nes'),movie=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8');
const pads=movie.split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const manifest=JSON.parse(fs.readFileSync('public/hdpack/actors/manifest.json')),catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json'));
const targets=new Set([92,93,94,95,96,97,100,101]),seen=new Map(),out='output/stage-4-unbound';fs.mkdirSync(out,{recursive:true});
const audit=JSON.parse(fs.readFileSync('verification/hd-kit/stage-4-runtime-art.json'));
const firstUnbound=new Map(audit.reports.find(r=>r.mode==='solo').native.map(o=>[Number(/code(\d+)/.exec(o.id)[1]),o.first]));
let pixels=null;
const nes=new jsnes.NES({onFrame:fb=>{pixels=fb.slice();},onAudioSample:()=>{}});nes.loadROM(rom.toString('binary'));
const observer=new NativeSceneObserver(nes);observer.verified=true;
const signature=tile=>{const top=tile&1?tile-1+256:tile;return nes.ppu.ptTile[top]?.pix.join('')+nes.ppu.ptTile[top+1]?.pix.join('');};
let frame=0;
for(;frame<pads.length;frame++){
 const pad=pads[frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);nes.frame();
 const s=observer.scene;if(s?.stage!==3||s.gameRoutine!==4||s.levelRoutine!==3)continue;
 for(const actor of [...s.enemies,...s.projectiles]){
  if(!actor.visible||!targets.has(actor.code)||seen.has(actor.code)||frame+1!==firstUnbound.get(actor.code))continue;
  const bindings=manifest.pages.filter(p=>p.kind==='native').flatMap(p=>p.frames.filter(f=>f.code===actor.code).map(f=>({image:p.image,frame:f})));
  const comparisons=bindings.map(b=>({image:b.image,mismatches:(b.frame.chrPattern||[]).filter(p=>signature(p.tile)!==p.signature).map(p=>({tile:p.tile,expected:p.signature,actual:signature(p.tile)})),requiresPattern:!!b.frame.chrPattern?.length}));
  const native=catalog.sprites.find(s=>s.code===actor.code);
  const patterns=[...new Set(native.tiles.map(t=>t.tile))].map(tile=>({tile,signature:signature(tile)}));
  seen.set(actor.code,{frame:frame+1,code:actor.code,name:native.name,actor,reason:actor.attr&128&&!native.compact?'native behind-background priority exclusion':!bindings.length?'no native binding':comparisons.every(c=>c.mismatches.length)?'CHR mismatch':'requires palette/selection follow-up',comparisons,patterns});
  const rgba=Buffer.alloc(256*240*4);for(let i=0;i<pixels.length;i++)rgba.writeUInt32LE((pixels[i]|0xff000000)>>>0,i*4);
  fs.writeFileSync(`${out}/code-${actor.code}-frame-${frame+1}.png`,encodePng(256,240,rgba));
 }
 if(seen.size===targets.size)break;
}
assert.equal(seen.size,targets.size);
const report={status:'候选',scope:'Independent original SOLO power-on replay; actual DMA object plus current PPU pattern. Identifies why existing native CHR candidates fail. No RAM/state injection, no asset remap or art acceptance.',romSha256:crypto.createHash('sha256').update(rom).digest('hex'),inputSha256:crypto.createHash('sha256').update(movie).digest('hex'),frame:frame+1,objects:[...seen.values()]};
fs.writeFileSync('verification/hd-kit/stage-4-unbound-patterns.json',JSON.stringify(report,null,2));console.log(report.objects.map(o=>({code:o.code,frame:o.frame,reason:o.reason,mismatchedTiles:o.comparisons.map(c=>c.mismatches.length)})));
