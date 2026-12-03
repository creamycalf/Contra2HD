import fs from 'node:fs';
import {importTs} from './lib/import-ts.mjs';
const out='output/production-6/stage7-throat';fs.mkdirSync(out,{recursive:true});
const job=JSON.parse(fs.readFileSync('output/whole-map-redesign/production-5/stage-7-throat-job.json'));
job.output='output/production-6/stage7-throat/throat-v2.png';job.source='C:/Users/lxx/.codex/generated_images/01a22c1c-ea79-7de0-a4a1-176054be403f/exec-83f1968b-5409-4bd5-9507-cc121163df83.png';
const bytes=fs.readFileSync(job.output),w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
const source=[],target=[];
// Authored edge landmarks only. Original source rows still authorize every draw.
for(const [sy,ty,l,r,tl,tr] of [[0,0,118,766,32,224],[870,320,150,730,32,224],[1028,368,300,580,80,144],[1100,400,340,540,80,144],[1690,656,340,540,80,144],[h,688,20,863,8,248]]){
 for(const [sx,tx]of [[0,0],[l,tl],[r,tr],[w,256]]){source.push([sx,sy]);target.push([tx,ty]);}
}
const mesh={source,target};const {registrationTriangles}=await importTs('src/render/NativeSceneRegistration.ts');
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
for(const t of registrationTriangles(source))if(cross(...t.map(i=>target[i]))<=0)throw Error('Folded registration');
const evidence=['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-level-maps/live-${mode}/stage-7-variants.json`)));
// Exact locally observed static wall palette/CHR identities. Never admit the
// separate palette-4 destructible egg objects or zero/6a..71 damage writes.
const sources=[...new Map(evidence.filter(v=>{const[x,y]=v.cell.split(',').map(Number);return x===0&&y>=5&&y<=9&&v.paletteSlot===8&&v.chrIndex!==0&&!(v.chrIndex>=0x6a&&v.chrIndex<=0x71);}).map(v=>[JSON.stringify(v),v])).values()];
const id='stage-7-throat-static';fs.copyFileSync(job.output,`public/hdpack/scenes/world/${id}-v2.png`);fs.writeFileSync(`public/hdpack/scenes/world/${id}-sources.json`,JSON.stringify({method:'Exact observed static-wall palette slot and tile identity, independently replayed solo/coop. Destructible shell palette and damage writes excluded.',sources}));
const m=JSON.parse(fs.readFileSync('public/hdpack/scenes/world/manifest.json'));m.regions=m.regions.filter(r=>r.id!==id);m.regions.push({id,stage:7,image:`/hdpack/scenes/world/${id}-v2.png`,source:`/hdpack/scenes/world/${id}-sources.json`,coordinateSpace:'native-camera',clip:{x:0,y:1504,w:256,h:688},registration:job.registration,mesh});
fs.writeFileSync(`${out}/candidate-manifest.json`,JSON.stringify(m,null,2));fs.writeFileSync(`${out}/registration.json`,JSON.stringify({status:'DIAGNOSTIC CANDIDATE ONLY',existingArt:job.output,originalProvenance:job.source,w,h,mesh,sources:sources.length,excluded:'All destructible objects and unknown sources'},null,2));console.log({w,h,sources:sources.length});


