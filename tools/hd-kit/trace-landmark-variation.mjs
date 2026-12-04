import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
import {importTs} from '../../scripts/lib/import-ts.mjs';
import {encodePng} from '../../scripts/png-utils.mjs';
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts');
const rom=fs.readFileSync('public/roms/superc.nes'),movie=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8');
const frames=movie.split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const root='output/stage-1-landmark-reference',rect={x:2136,y:360,w:152,h:152},tiles=new Map();
const nes=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});nes.loadROM(rom.toString('binary'));const scene=new NativeSceneObserver(nes),bg=new NativeBackgroundObserver(nes.ppu,false);
for(let frame=0;frame<Math.min(6000,frames.length);frame++){
 bg.enabled=frame>=2000;const pad=frames[frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);nes.frame();
 const r=scene.ram;if(!bg.enabled||r[0x18]!==4||r[0x38]!==3||r[0x50]!==0||r[0x61]>1)continue;
 const cx=r[0x63]*256+r[0xfd],cy=r[0x82]*240+r[0xfc];
 if(cx+248<rect.x||cx+8>=rect.x+rect.w||cy+232<rect.y||cy+8>=rect.y+rect.h)continue;
 for(const row of bg.rows){if(!row||row.y<8||row.y>=232||row.fineX!==(r[0xfd]&7)||row.coarseX!==(r[0xfd]>>3)||row.fineY!==((r[0xfc]+row.y)&7))continue;
  const y=cy+row.y-row.fineY;if(y+8<=rect.y||y>=rect.y+rect.h)continue;
  for(let col=0;col<32;col++){
   const x=cx+col*8-row.fineX;if(x+8<=rect.x||x>=rect.x+rect.w||col*8-row.fineX<8||col*8-row.fineX+8>248)continue;
   const tile=bg.tiles[row.tiles[col]];if(!tile)continue;
   const id=`${x}:${y}`,key=`${row.indices[col]}/${tile.signature}/${row.palettes[col].join(',')}`;
   let entry=tiles.get(id);if(!entry){entry={x,y,variants:new Map()};tiles.set(id,entry);}
   let v=entry.variants.get(key);if(!v){v={index:row.indices[col],signature:tile.signature,palette:row.palettes[col],first:frame+1,last:frame+1};entry.variants.set(key,v);}v.last=frame+1;
  }
 }
}
assert(tiles.size>0);const mask=Buffer.alloc(rect.w*rect.h*4);
for(const t of tiles.values())for(let y=Math.max(rect.y,t.y);y<Math.min(rect.y+rect.h,t.y+8);y++)for(let x=Math.max(rect.x,t.x);x<Math.min(rect.x+rect.w,t.x+8);x++){
 const i=((y-rect.y)*rect.w+x-rect.x)*4;mask[i]=t.variants.size>1?230:54;mask[i+1]=t.variants.size>1?100:160;mask[i+2]=t.variants.size>1?50:130;mask[i+3]=255;
}
fs.mkdirSync(root,{recursive:true});fs.writeFileSync(`${root}/observed-variation.png`,encodePng(rect.w,rect.h,mask));
const report={status:'候选',scope:'Original SOLO power-on input; per-frame2001..6000 native CHR/index/palette identity in physical-camera rect, phase guards applied. Multiple identities are observed change, not semantic classification; single identity does not authorize static replacement. No RGB collision inference or game RAM writes.',romSha256:crypto.createHash('sha256').update(rom).digest('hex'),inputSha256:crypto.createHash('sha256').update(movie).digest('hex'),rect,tiles:[...tiles.values()].map(t=>({...t,variants:[...t.variants.values()]}))};
fs.writeFileSync('verification/hd-kit/stage-1-landmark-variation.json',JSON.stringify(report,null,2));console.log({tiles:tiles.size,changed:[...tiles.values()].filter(t=>t.variants.size>1).map(t=>({x:t.x,y:t.y,variants:t.variants.size}))});
