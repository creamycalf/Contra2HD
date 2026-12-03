import fs from 'node:fs';
import {importTs} from './lib/import-ts.mjs';
const {registrationTriangles}=await importTs('src/render/NativeSceneRegistration.ts');
const version=process.argv.includes('--v4')?'v4':'v3';
const root='public/hdpack/scenes/world',id='stage-5-cliff-entry',source=`output/whole-map-redesign/stage-5-cliff/entry-${version}.png`,b=fs.readFileSync(source),w=b.readUInt32BE(16),h=b.readUInt32BE(20),pairs=[];
const columns=[[0,0],[8,8],[32,104],[64,200],[96,296],[128,420],[160,520],[192,624],[248,840],[256,848]];
const add=(sx,sy,tx,ty)=>{const i=columns.findIndex(p=>p[0]>=tx);if(i===0)sx=columns[0][1];else{const a=columns[i-1],b=columns[i];sx=a[1]+(b[1]-a[1])*(tx-a[0])/(b[0]-a[0]);}if(!pairs.some(p=>p[0][0]===sx&&p[0][1]===sy))pairs.push([[sx,sy],[tx,ty]]);};
const line=(a,b,c,d,n=8)=>{for(let i=0;i<=n;i++)add(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,c[0]+(d[0]-c[0])*i/n,c[1]+(d[1]-c[1])*i/n);};
for(const [sx,tx]of [[0,0],[8,8],[840,248],[w,256]])for(const[sy,ty]of [[0,0],[h,560]])add(sx,sy,tx,ty);
// Authored UV landmarks from the original continuous background export.
// Neither these coordinates nor generated silhouettes are gameplay geometry.
line([8,17],[312,200],[8,6],[96,50]);line([8,348],[280,348],[8,104],[96,104]);
line([628,259],[840,143],[192,68],[248,40]);line([648,431],[840,431],[192,120],[248,120]);
for(const [x1,x2,y1,y2,tx1,tx2,ty1,ty2]of [[297,536,295,406,96,160,80,120],[10,209,411,523,8,64,112,152],[194,623,518,637,64,192,144,184],[10,207,726,831,8,64,208,248]]){
 line([x1,y1],[x2,y1],[tx1,ty1],[tx2,ty1]);line([x1,y2],[x2,y2],[tx1,ty2],[tx2,ty2]);
}
line([296,1052],[840,1052],[96,304],[248,304],16);
// The left underside rises above the neighbouring descending slope. A flat
// source edge at y1164 sampled that slope's moss and pulled it into a spike.
line([296,1138],[420,1164],[96,328],[128,344],4);
line([420,1164],[648,1164],[128,344],[192,344],8);
line([648,1220],[840,1220],[200,352],[248,360],6);
line([520,753],[838,579],[160,212],[248,168]);line([528,919],[840,919],[160,264],[248,264]);
line([104,944],[418,790],[32,272],[128,224]);line([112,1016],[414,1016],[32,296],[128,296]);
line([8,1014],[615,1344],[8,296],[192,388],16);line([8,1406],[615,1406],[8,408],[192,408],16);
line([199,1690],[838,1358],[64,480],[248,388],20);line([199,1745],[838,1745],[64,504],[248,504],16);
line([8,1755],[840,1755],[8,512],[248,512],24);line([8,1784],[840,1784],[8,528],[248,528],24);line([8,h],[840,h],[8,560],[248,560],24);
const targets=new Set();for(let i=0;i<pairs.length;){const k=pairs[i][1].join(':');if(targets.has(k))pairs.splice(i,1);else{targets.add(k);i++;}}
const mesh={source:pairs.map(p=>p[0]),target:pairs.map(p=>p[1])},cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
for(const t of registrationTriangles(mesh.source))if(cross(...t.map(i=>mesh.target[i]))<=0)throw Error(`Folded ${JSON.stringify(t.map(i=>pairs[i]))}`);
const values=['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-level-maps/live-${mode}/stage-5-variants.json`))).filter(v=>{const [x,y]=v.cell.split(',').map(Number);return x===0&&y>=4&&y<=6;}),sources=[...new Map(values.map(v=>[`${v.cell}/${v.chrIndex}/${v.paletteSlot}/${v.signature}/${v.palette.join(',')}`,v])).values()];
fs.copyFileSync(source,`${root}/${id}-${version}.png`);fs.writeFileSync(`${root}/${id}-sources.json`,JSON.stringify({method:'Independent original local-cell CHR/index/palette evidence. Native guns and weapon boxes separately owned.',sources}));
const m=JSON.parse(fs.readFileSync(`${root}/manifest.json`));m.regions=m.regions.filter(r=>r.id!==id);m.regions.push({id,stage:5,image:`/hdpack/scenes/world/${id}-${version}.png`,source:`/hdpack/scenes/world/${id}-sources.json`,coordinateSpace:'native-camera',clip:{x:0,y:1184,w:256,h:496},registration:{x:0,y:1120,w:256,h:560},mesh,preserveModules:Array.from({length:18},(_,i)=>i+1)});m.enabled=false;fs.writeFileSync(`${root}/manifest.json`,JSON.stringify(m,null,2));
const path='output/whole-map-redesign/stage-5-cliff/entry-job.json',job=JSON.parse(fs.readFileSync(path));Object.assign(job,{status:'internal-lower-region-candidate-not-final-acceptance',installed:`${root}/${id}-${version}.png`,actualSize:[w,h],mesh,clip:{x:0,y:1184,w:256,h:496},limitations:['Top64 native pixels are excluded: generated cropped landforms have incorrect topology; expanded middle region must own them.','Rock alpha and geometry still require actual gameplay visual inspection.']});fs.writeFileSync(path,JSON.stringify(job,null,2));fs.writeFileSync(`${root}/${id}-provenance.json`,JSON.stringify(job,null,2));console.log({id,landmarks:pairs.length,sources:sources.length});

