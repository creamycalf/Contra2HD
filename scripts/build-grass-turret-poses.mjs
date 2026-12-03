import fs from 'node:fs';import assert from 'node:assert/strict';import {encodePng} from './png-utils.mjs';
const root='output/whole-map-redesign/grass-turret',observed=JSON.parse(fs.readFileSync(`${root}/native-variants.json`)),base=observed.variants[0],level=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).levels[2],names=['opening','extended','locked','destroyed'],frames=[];
for(let id=0;id<4;id++){
 const indices=[];for(let y=0;y<4;y++)for(let x=0;x<8;x++)indices.push(level.modules[0x49+id*2+Math.floor(x/4)].chrTiles[y*4+x%4]);
 const seen=observed.variants.find(v=>v.indices.join(',')===indices.join(','));assert(seen,`Missing original complete pose ${id}`);
 frames.push({id,name:names[id],columns:8,rows:4,indices,signatures:seen.signatures,palettes:seen.palettes,observed:{mode:seen.mode,frame:seen.frame},bounds:id===0||id===3?{x:16,y:16,w:40,h:16}:{x:16,y:8,w:40,h:24}});
}
// Diagnostic atlas of ORIGINAL pixels only. Generated art is never edited here.
const rgba=Buffer.alloc(1024*512*4);for(const f of frames)for(let y=0;y<32;y++)for(let x=0;x<64;x++){
 const i=Math.floor(y/8)*8+Math.floor(x/8),value=Number(f.signatures[i][y%8*8+x%8]),color=f.palettes[i][value];for(let dy=0;dy<8;dy++)for(let dx=0;dx<8;dx++){const j=((Math.floor(f.id/2)*256+y*8+dy)*1024+f.id%2*512+x*8+dx)*4;rgba[j]=color&255;rgba[j+1]=color>>8&255;rgba[j+2]=color>>16&255;rgba[j+3]=value?255:0;}
}fs.writeFileSync(`${root}/native-four-poses.png`,encodePng(1024,512,rgba));fs.writeFileSync(`${root}/all-poses.json`,JSON.stringify({scope:'All four bank-2 grass_covered_turret_supertiles_tbl pairs match complete original power-on patterns, including coop destroyed pose. Closed modules66/67 are continuous ground.',frames},null,2));console.log(frames.map(f=>({id:f.id,name:f.name,observed:f.observed})));
