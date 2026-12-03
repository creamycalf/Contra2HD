import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const dir='output/production-3-continuous-materials-solo-stage-7',frame={...JSON.parse(fs.readFileSync(`${dir}/report.json`)).missing[0],cell:0},pixels=Buffer.alloc(512*512*4);
for(let y=0;y<32;y++)for(let x=0;x<32;x++){const t=(y>>3)*4+(x>>3),v=+frame.signatures[t][y%8*8+x%8];if(!v)continue;const color=frame.palettes[t][v];for(let dy=0;dy<16;dy++)for(let dx=0;dx<16;dx++){const i=((y*16+dy)*512+x*16+dx)*4;pixels[i]=color&255;pixels[i+1]=color>>8&255;pixels[i+2]=color>>16&255;pixels[i+3]=255;}}
fs.writeFileSync(`${dir}/pod.png`,encodePng(512,512,pixels));fs.writeFileSync(`${dir}/pod.json`,JSON.stringify({columns:1,rows:1,frames:[frame]},null,2));
