import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const root='output/production-3-solo-residual-audit',selection=[[1,1],[2,0],[3,0],[4,0],[8,0],[7,1]],frames=[];
for(const [stage,page] of selection){const atlas=JSON.parse(fs.readFileSync(`${root}/stage-${stage}/palette-${page}.json`));for(const frame of atlas.frames)frames.push({...frame,stage,cell:frames.length});}
const rgba=Buffer.alloc(1024*1024*4);
for(const m of frames)for(let y=0;y<32;y++)for(let x=0;x<32;x++){
 const t=(y>>3)*4+(x>>3),v=+m.signatures[t][y%8*8+x%8],color=m.palettes[t][v];if(!v)continue;
 for(let dy=0;dy<8;dy++)for(let dx=0;dx<8;dx++){const k=((Math.floor(m.cell/4)*256+y*8+dy)*1024+m.cell%4*256+x*8+dx)*4;rgba[k]=color&255;rgba[k+1]=color>>8&255;rgba[k+2]=color>>16&255;rgba[k+3]=255;}
}
fs.writeFileSync(`${root}/boundary.png`,encodePng(1024,1024,rgba));
fs.writeFileSync(`${root}/boundary.json`,JSON.stringify({columns:4,rows:4,frames},null,2));
for(const [stage]of selection)fs.writeFileSync(`${root}/stage-${stage}/boundary.json`,JSON.stringify({columns:4,rows:4,frames:frames.filter(f=>f.stage===stage)},null,2));
console.log(frames.map(f=>({stage:f.stage,id:f.id,cell:f.cell})));
