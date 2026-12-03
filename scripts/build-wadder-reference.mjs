import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const root='output/whole-map-redesign/production-5',frames=JSON.parse(fs.readFileSync(`${root}/wadder-solo/evidence.json`)).frames;
const w=5*192,h=256,rgba=Buffer.alloc(w*h*4);
for(let state=0;state<5;state++){const f=frames.find(v=>v.attr===0&&v.state===state);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=Math.floor(y/8)*4+Math.floor(x/8),v=+f.signatures[i][y%8*8+x%8],c=f.palettes[i][v];for(let dy=0;dy<6;dy++)for(let dx=0;dx<6;dx++){const o=((32+y*6+dy)*w+state*192+x*6+dx)*4;rgba[o]=c&255;rgba[o+1]=c>>8&255;rgba[o+2]=c>>16&255;rgba[o+3]=v?255:0;}}}
fs.writeFileSync(`${root}/wadder-native-five-states.png`,encodePng(w,h,rgba));
