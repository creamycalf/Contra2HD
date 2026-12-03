import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const root='output/production-3-alpha-review';
for(const [stage,ids,columns]of [[2,[30,26],2],[4,[154,152,150],3],[1,[39,218,11,224,228,3],3],[5,[20048,55,62,44,122,96],3]]){
 const pack=JSON.parse(fs.readFileSync(`public/hdpack/scenes/stage-${stage}/modules.json`)),frames=ids.map((id,cell)=>({...pack.modules.find(m=>m.id===id),cell})),rows=Math.ceil(frames.length/columns),w=columns*320,h=rows*320,pixels=Buffer.alloc(w*h*4);
 for(const f of frames)for(let y=0;y<32;y++)for(let x=0;x<32;x++){const t=(y>>3)*4+(x>>3),v=+f.signatures[t][y%8*8+x%8];if(!v)continue;const color=f.palettes[t][v];for(let dy=0;dy<10;dy++)for(let dx=0;dx<10;dx++){const i=((Math.floor(f.cell/columns)*320+y*10+dy)*w+f.cell%columns*320+x*10+dx)*4;pixels[i]=color&255;pixels[i+1]=color>>8&255;pixels[i+2]=color>>16&255;pixels[i+3]=255;}}
 fs.writeFileSync(`${root}/stage-${stage}.png`,encodePng(w,h,pixels));fs.writeFileSync(`${root}/stage-${stage}.json`,JSON.stringify({columns,rows,frames},null,2));
}
