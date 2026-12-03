import fs from 'node:fs';import crypto from 'node:crypto';import {encodePng} from './png-utils.mjs';
const levels=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json'));
const variants=JSON.parse(fs.readFileSync('output/scene-variants/manifest.json'));
const root='output/scene-atlas-references';fs.mkdirSync(root,{recursive:true});
const manifest={version:1,romSha256:levels.romSha256,method:'Complete native 32x32 modules, grouped by actual CHR and palette identity. References only; no art coverage claim.',stages:[]};
for(const level of levels.levels){
 const {modules}=JSON.parse(fs.readFileSync(`output/scene-production-observed/stage-${level.stage}/modules.json`));
 const variant=JSON.parse(fs.readFileSync('output/scene-variants/'+variants.stages.find(s=>s.stage===level.stage).playableVariant));
 const counts=new Map();for(const id of level.layout){const screen=level.screens.find(s=>s.id===id);for(const m of screen?.tiles||[])counts.set(m,(counts.get(m)||0)+1);}
 const groups=new Map();for(const module of modules){
  if(!counts.has(module.id)||module.signatures.every(s=>!/[123]/.test(s)))continue;
  const signature=JSON.stringify([module.signatures,module.palettes]);
  let group=groups.get(signature);if(!group){group={...module,aliases:[],frequency:0,identity:crypto.createHash('sha256').update(signature).digest('hex')};groups.set(signature,group);}
  group.aliases.push(module.id);group.frequency+=counts.get(module.id);
 }
 const unique=[...groups.values()].sort((a,b)=>b.frequency-a.frequency||a.id-b.id),pages=[];
 for(let offset=0;offset<unique.length;offset+=16){
  const page=unique.slice(offset,offset+16),size=1024,rgba=Buffer.alloc(size*size*4);
  for(let cell=0;cell<page.length;cell++){
   const m=page[cell],cx=cell%4*256,cy=Math.floor(cell/4)*256;
   for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const tile=Math.floor(y/8)*4+Math.floor(x/8),v=Number(m.signatures[tile][y%8*8+x%8]),color=m.palettes[tile][v],index=m.chrTiles[tile];
    const alpha=v===0&&(index<variant.collisionThresholds[0]||index===255)?0:255;
    for(let dy=0;dy<8;dy++)for(let dx=0;dx<8;dx++){const i=((cy+y*8+dy)*size+cx+x*8+dx)*4;rgba[i]=color&255;rgba[i+1]=(color>>8)&255;rgba[i+2]=(color>>16)&255;rgba[i+3]=alpha;}
   }
  }
  const name=`stage-${level.stage}-page-${String(pages.length).padStart(2,'0')}`;
  fs.writeFileSync(`${root}/${name}.png`,encodePng(size,size,rgba));
  const description={name,stage:level.stage,columns:4,rows:4,frames:page.map((m,cell)=>({...m,cell}))};
  fs.writeFileSync(`${root}/${name}.json`,JSON.stringify(description));pages.push({name,modules:page.length});
 }
 manifest.stages.push({stage:level.stage,view:level.view,pages,uniqueModules:unique.length});
}
fs.writeFileSync(`${root}/manifest.json`,JSON.stringify(manifest,null,2));console.log(manifest.stages.map(s=>({stage:s.stage,modules:s.uniqueModules,pages:s.pages.length})));
