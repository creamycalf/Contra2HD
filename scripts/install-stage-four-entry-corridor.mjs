import fs from 'node:fs';import {importTs} from './lib/import-ts.mjs';
const {registrationTriangles}=await importTs('src/render/NativeSceneRegistration.ts'),root='public/hdpack/scenes/world',id='stage-4-entry-corridor',source='output/whole-map-redesign/stage-4-entry-corridor-v2.png',bytes=fs.readFileSync(source),w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
const pairs=[[[0,0],[0,-48]],[[w,0],[1024,-48]],[[0,h],[0,240]],[[w,h],[1024,240]],
 [[0,207],[0,48]],[[1610,207],[768,48]],[[0,241],[0,64]],[[1666,241],[784,64]],[[0,292],[0,80]],[[1666,292],[784,80]],
 [[0,479],[0,160]],[[w,479],[1024,160]],[[0,511],[0,176]],[[w,511],[1024,176]],[[0,562],[0,192]],[[w,562],[1024,192]],
 [[1610,100],[768,0]],[[1672,100],[784,0]],[[1732,116],[816,8]],[[1732,176],[816,32]],[[1666,176],[784,32]],
 [[w,100],[1024,0]],[[2110,100],[1008,0]],[[2052,116],[976,8]],[[2052,176],[976,32]],[[2110,176],[1008,32]],
 [[1782,176],[832,32]],[[1732,216],[816,48]],[[1782,216],[832,48]],[[2008,176],[960,32]],[[2008,216],[960,48]],[[2052,216],[976,48]],
 [[1742,282],[832,80]],[[1844,282],[864,80]],[[1742,330],[832,96]],[[1844,330],[864,96]],
 [[1944,282],[928,80]],[[2046,282],[960,80]],[[1944,330],[928,96]],[[2046,330],[960,96]],
 [[1742,391],[832,128]],[[2046,391],[960,128]],[[1742,445],[832,144]],[[2046,445],[960,144]],[[2110,292],[1008,80]],[[2110,479],[1008,160]]];
// Keep long horizontal edges constrained by nearby landmarks: isolated far
// endpoints let shaft landmarks bend a Delaunay triangle across the corridor.
for(let x=32;x<2110;x+=32)for(const [sy,dy]of [[479,160],[511,176],[562,192]])pairs.push([[x,sy],[x/2110*1008,dy]]);
for(const [sy,dy]of [[511,176],[562,192]])pairs.push([[2110,sy],[1008,dy]]);
for(let x=1762;x<2046;x+=20)for(const [sy,dy]of [[391,128],[445,144]])pairs.push([[x,sy],[832+(x-1742)/304*128,dy]]);
for(let x=128;x<1600;x+=128)for(const [sy,dy]of [[207,48],[241,64],[292,80]])pairs.push([[x,sy],[x/1610*768,dy]]);
const mesh={source:pairs.map(p=>p[0]),target:pairs.map(p=>p[1])},cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(const triangle of registrationTriangles(mesh.source))if(cross(...triangle.map(i=>mesh.target[i]))<=0)throw Error(`Folded triangle ${triangle}`);
const values=['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-level-maps/live-${mode}/stage-4-variants.json`))).filter(v=>{const [x,y]=v.cell.split(',').map(Number);return y===12&&x<=3;}),sources=[...new Map(values.map(v=>[`${v.cell}/${v.chrIndex}/${v.paletteSlot}/${v.signature}/${v.palette.join(',')}`,v])).values()];
fs.copyFileSync(source,`${root}/${id}-v2.png`);fs.writeFileSync(`${root}/${id}-sources.json`,JSON.stringify({method:'Independent original local-cell CHR/index/palette proof; destructible ceiling remains independently owned.',sources}));
const m=JSON.parse(fs.readFileSync(`${root}/manifest.json`));m.regions=m.regions.filter(r=>r.id!==id);m.regions.push({id,stage:4,image:`/hdpack/scenes/world/${id}-v2.png`,source:`/hdpack/scenes/world/${id}-sources.json`,coordinateSpace:'native-camera',clip:{x:0,y:2880,w:1024,h:240},registration:{x:0,y:2880,w:1024,h:240},mesh,preserveRects:[{x:816,y:2896,w:160,h:16}],preserveModules:Array.from({length:13},(_,i)=>i+1)});m.enabled=false;fs.writeFileSync(`${root}/manifest.json`,JSON.stringify(m,null,2));
const path='output/whole-map-redesign/stage-4-entry-corridor-fix-job.json',job=JSON.parse(fs.readFileSync(path));Object.assign(job,{status:'internal-candidate-awaiting-gameplay-edge-verification',actualSize:[w,h],mesh,installed:`${root}/${id}-v2.png`});fs.writeFileSync(path,JSON.stringify(job,null,2));fs.writeFileSync(`${root}/${id}-v2-provenance.json`,JSON.stringify(job,null,2));console.log({id,w,h,landmarks:pairs.length,sources:sources.length});
