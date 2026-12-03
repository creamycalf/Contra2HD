import fs from 'node:fs';import {renderNativeParts} from './lib/boss-reference.mjs';
const rom=fs.readFileSync('public/roms/superc.nes'),body=JSON.parse(fs.readFileSync('output/boss-references/stage-8/body-0.json')),parts=[];
const indices=[[13,14,22,23],[198,199,200,201],[202,203,204,205]];
function sig(t){const o=131088+(t<128?112:114)*1024+(t%128)*16;return Array.from({length:64},(_,q)=>((rom[o+(q>>3)]>>(7-q%8))&1)|(((rom[o+(q>>3)+8]>>(7-q%8))&1)<<1)).join('');}
for(let f=0;f<3;f++)parts.push({kind:'eye',frame:f,cell:f,columns:2,rows:2,indices:indices[f],signatures:indices[f].map(sig),palettes:Array.from({length:4},()=>body.palettes[46])});
for(const [f,tiles] of [[0,[50,51]],[1,[185,186]]])parts.push({kind:'face-eye',frame:f,cell:3+f,columns:2,rows:1,indices:tiles,signatures:tiles.map(sig),palettes:Array.from({length:2},()=>body.palettes[116])});
renderNativeParts('output/boss-references/stage-8/eyes-v2.png',parts,3,2,384);fs.writeFileSync('output/boss-references/stage-8/eyes-v2.json',JSON.stringify(parts,null,2));

