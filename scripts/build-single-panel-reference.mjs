import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const f=JSON.parse(fs.readFileSync('output/production-3-residual-audit/stage-2/palette-4.json')).frames[Number(process.argv[2]||0)],rgba=Buffer.alloc(512*512*4);
for(let y=0;y<32;y++)for(let x=0;x<32;x++){const t=(y>>3)*4+(x>>3),v=+f.signatures[t][y%8*8+x%8],c=f.palettes[t][v];if(!v)continue;for(let dy=0;dy<16;dy++)for(let dx=0;dx<16;dx++){const i=((y*16+dy)*512+x*16+dx)*4;rgba[i]=c&255;rgba[i+1]=c>>8&255;rgba[i+2]=c>>16&255;rgba[i+3]=255;}}
fs.writeFileSync('output/production-3-residual-audit/stage-2/panel-'+f.id+'.png',encodePng(512,512,rgba));fs.writeFileSync('output/production-3-residual-audit/stage-2/panel-'+f.id+'.json',JSON.stringify({columns:1,rows:1,frames:[{...f,cell:0}]},null,2));
