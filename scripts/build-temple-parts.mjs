import fs from 'node:fs';import {cropNativeBoss,renderNativeParts} from './lib/boss-reference.mjs';
const c=JSON.parse(fs.readFileSync('output/stage-7-movie/frame-73500.json')),l=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).levels[6],rom=fs.readFileSync('public/roms/superc.nes'),parts=[];
function sig(tile,topBank){const o=131088+(tile<128?topBank:46)*1024+(tile%128)*16;return Array.from({length:64},(_,i)=>((rom[o+(i>>3)]>>(7-i%8))&1)|(((rom[o+(i>>3)+8]>>(7-i%8))&1)<<1)).join('');}
for(const [kind,y,bank,groups]of [['head',16,44,[[0x73,0x74,0x79,0x7a],[0xa9,0xaa,0xab,0xac],[0xad,0xae,0xaf,0xb0]]],['core',80,48,[[0x7f,0x80,0x86,0x87],[0xa1,0xa2,0xa3,0xa4],[0xa5,0xa6,0xa7,0xa8]]]]){
 for(const [frame,ids]of groups.entries()){const p=cropNativeBoss(c,96,y,8,8);p.indices=Array.from({length:64},(_,i)=>{const x=i%8,yy=i>>3;return l.modules[ids[(yy>>2)*2+(x>>2)]].chrTiles[(yy%4)*4+x%4];});p.signatures=p.indices.map(t=>sig(t,bank));parts.push({...p,kind,frame,cell:parts.length});}
}
renderNativeParts('output/boss-references/stage-7/parts.png',parts,3,2,384);fs.writeFileSync('output/boss-references/stage-7/parts.json',JSON.stringify(parts,null,2));
// Every authored state must be distinguishable by native CHR.
for(const kind of ['head','core']){const frames=parts.filter(p=>p.kind===kind);if(new Set(frames.map(p=>p.signatures.join(''))).size!==3)throw Error('Duplicate native phase '+kind);}
