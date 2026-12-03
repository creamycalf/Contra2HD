import fs from 'node:fs';
import {encodePng} from './png-utils.mjs';
const root='output/production-3-continuous-materials-solo-stage-6';
const all=JSON.parse(fs.readFileSync(`${root}/report.json`)).missing;
const frames=[11599933,7602281,91].flatMap(color=>[20004,20005,20008,20009].map(source=>all.find(m=>m.sourceId===source&&m.palettes.every(p=>p[3]===color)))).map((m,cell)=>({...m,cell}));
if(frames.some(m=>!m.signatures))throw Error('Missing observed floor');
const width=1024,height=768,data=Buffer.alloc(width*height*4);
for(const m of frames)for(let y=0;y<32;y++)for(let x=0;x<32;x++){
 const t=(y>>3)*4+(x>>3),v=+m.signatures[t][y%8*8+x%8],color=m.palettes[t][v];
 for(let dy=0;dy<8;dy++)for(let dx=0;dx<8;dx++){
  const i=((Math.floor(m.cell/4)*256+y*8+dy)*width+m.cell%4*256+x*8+dx)*4;
  data[i]=color&255;data[i+1]=color>>8&255;data[i+2]=color>>16&255;data[i+3]=255;
 }
}
fs.writeFileSync(`${root}/floor-variants.png`,encodePng(width,height,data));
fs.writeFileSync(`${root}/floor-variants.json`,JSON.stringify({columns:4,rows:3,frames},null,2));
console.log(frames.map(m=>m.id));
