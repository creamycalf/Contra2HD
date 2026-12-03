import fs from 'node:fs';
import {importTs} from './lib/import-ts.mjs';
const {registrationTriangles}=await importTs('src/render/NativeSceneRegistration.ts');
const root='public/hdpack/scenes/world',id='stage-8-entry-continuous',jobPath='output/whole-map-redesign/production-5/stage-8-entry-job.json';
const job=JSON.parse(fs.readFileSync(jobPath)),bytes=fs.readFileSync(job.output),w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
const pairs=[];
const add=(sx,sy,tx,ty)=>pairs.push([[sx,sy],[tx,ty]]);
// Authoring UV anchors only; the ROM retains all physical geometry.
for(const [sx,tx] of [[0,0],[20,8],[1075,384],[1320,480],[1820,640],[2160,760],[w,768]]){add(sx,0,tx,0);add(sx,h,tx,240);}
for(const [sx,sy,tx,ty] of [[20,534,8,176],[1075,534,384,176],[1320,390,480,128],[1820,390,640,128],[2160,576,760,188],[0,534,0,176],[w,580,768,192]])add(sx,sy,tx,ty);
const mesh={source:pairs.map(p=>p[0]),target:pairs.map(p=>p[1])};
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
for(const t of registrationTriangles(mesh.source))if(cross(...t.map(i=>mesh.target[i]))<=0)throw Error('Folded UV mesh');
const observed=['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-level-maps/live-${mode}/stage-8-variants.json`))).filter(v=>{const[x,y]=v.cell.split(',').map(Number);return x<=3&&y===3;});
const sources=[...new Map(observed.map(v=>[JSON.stringify(v),v])).values()];
fs.copyFileSync(job.output,`${root}/${id}-v1.png`);
fs.writeFileSync(`${root}/${id}-sources.json`,JSON.stringify({method:'Original local cell CHR/index/palette evidence from independent solo and coop runs.',sources}));
const path=`${root}/manifest.json`,m=JSON.parse(fs.readFileSync(path));
const backup='output/whole-map-redesign/production-5/world-manifest-before-stage8.json';if(!fs.existsSync(backup))fs.copyFileSync(path,backup);
m.regions=m.regions.filter(r=>r.id!==id);m.regions.push({id,stage:8,image:`/hdpack/scenes/world/${id}-v1.png`,source:`/hdpack/scenes/world/${id}-sources.json`,coordinateSpace:'native-camera',clip:job.registration,registration:job.registration,mesh});m.enabled=false;fs.writeFileSync(path,JSON.stringify(m,null,2));
Object.assign(job,{status:'internal-candidate-art-and-geometry-review-required',actualSize:[w,h],mesh,installed:`${root}/${id}-v1.png`});fs.writeFileSync(jobPath,JSON.stringify(job,null,2));fs.writeFileSync(`${root}/${id}-provenance.json`,JSON.stringify(job,null,2));console.log({w,h,sources:sources.length,landmarks:pairs.length});

