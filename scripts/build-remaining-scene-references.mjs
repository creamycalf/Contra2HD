import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const stage=Number(process.argv[2]),root=`output/production-3-residual-audit/stage-${stage}`;
const missing=JSON.parse(fs.readFileSync(`output/production-3-stage${stage}-residual-recheck/report.json`))[0].missing;
const key=m=>JSON.stringify([m.signatures,m.palettes]);const keys=new Set(missing.map(key));
const manifest=JSON.parse(fs.readFileSync('public/hdpack/scenes/manifest.json')).stages.find(s=>s.stage===stage),installed=new Set(manifest.pages.flatMap(p=>JSON.parse(fs.readFileSync('public'+p.source)).frames.flatMap(f=>f.aliases)));
const originals=fs.readdirSync(root).filter(n=>/^palette-\d+\.json$/.test(n)).flatMap(n=>JSON.parse(fs.readFileSync(`${root}/${n}`)).frames);
const todo=originals.filter(m=>keys.has(key(m))&&!installed.has(m.id));
for(let page=0;page<Math.ceil(todo.length/16);page++){
 const frames=todo.slice(page*16,page*16+16).map((m,cell)=>({...m,cell})),rgba=Buffer.alloc(1024*1024*4);
 for(const m of frames)for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const t=(y>>3)*4+(x>>3),v=+m.signatures[t][y%8*8+x%8],color=m.palettes[t][v];if(!v)continue;
  for(let dy=0;dy<8;dy++)for(let dx=0;dx<8;dx++){const k=((Math.floor(m.cell/4)*256+y*8+dy)*1024+m.cell%4*256+x*8+dx)*4;rgba[k]=color&255;rgba[k+1]=color>>8&255;rgba[k+2]=color>>16&255;rgba[k+3]=255;}
 }
 fs.writeFileSync(`${root}/remaining-${page}.png`,encodePng(1024,1024,rgba));fs.writeFileSync(`${root}/remaining-${page}.json`,JSON.stringify({columns:4,rows:4,frames},null,2));
}
console.log({stage,missing:missing.length,uninstalled:todo.length,pages:Math.ceil(todo.length/16),ids:todo.map(m=>m.id)});
