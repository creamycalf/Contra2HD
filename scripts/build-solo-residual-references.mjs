import fs from 'node:fs';
import {encodePng} from './png-utils.mjs';
// Native CHR references only. Generated art is supplied separately by image_gen.
const root='output/production-3-solo-residual-audit';
for(const group of JSON.parse(fs.readFileSync(`${root}/report.json`))){
 const missing=group.missing.filter(m=>!(group.stage===7&&m.first==='stage-7-frame-78300'));
 const dir=`${root}/stage-${group.stage}`;fs.mkdirSync(dir,{recursive:true});
 for(let page=0;page<Math.ceil(missing.length/16);page++){
  const target=`${dir}/palette-${page}`;
  if(fs.existsSync(`${target}.json`))throw new Error(`Reference already exists: ${target}`);
  const frames=missing.slice(page*16,page*16+16).map((m,cell)=>({...m,id:30000+page*16+cell,cell})),rgba=Buffer.alloc(1024*1024*4);
  for(const m of frames)for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const t=(y>>3)*4+(x>>3),v=+m.signatures[t][y%8*8+x%8],color=m.palettes[t][v];if(!v)continue;
   for(let dy=0;dy<8;dy++)for(let dx=0;dx<8;dx++){const k=((Math.floor(m.cell/4)*256+y*8+dy)*1024+m.cell%4*256+x*8+dx)*4;rgba[k]=color&255;rgba[k+1]=color>>8&255;rgba[k+2]=color>>16&255;rgba[k+3]=255;}
  }
  fs.writeFileSync(`${target}.png`,encodePng(1024,1024,rgba));fs.writeFileSync(`${target}.json`,JSON.stringify({columns:4,rows:4,frames},null,2));
 }
 console.log({stage:group.stage,frames:missing.length,pages:Math.ceil(missing.length/16)});
}
