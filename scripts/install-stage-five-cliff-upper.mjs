import fs from 'node:fs';import {importTs} from './lib/import-ts.mjs';const {registrationTriangles}=await importTs('src/render/NativeSceneRegistration.ts');
const root='public/hdpack/scenes/world',id='stage-5-cliff-upper',pairs=[];
const add=(sx,sy,tx,ty)=>{if(!pairs.some(p=>p[0][0]===sx&&p[0][1]===sy||p[1][0]===tx&&p[1][1]===ty))pairs.push([[sx,sy],[tx,ty]]);};
const line=(a,b,c,d,n=10)=>{for(let i=0;i<=n;i++)add(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,c[0]+(d[0]-c[0])*i/n,c[1]+(d[1]-c[1])*i/n);};
for(const[sx,tx]of[[0,0],[8,8],[840,248],[848,256]]){add(sx,0,tx,0);add(sx,1855,tx,560);}
line([390,310],[840,96],[128,96],[248,40],20);line([390,438],[840,438],[128,136],[248,136],20);
line([70,480],[295,384],[32,144],[96,120]);line([70,544],[295,544],[32,168],[96,168]);
line([8,592],[310,742],[8,184],[96,232]);line([8,812],[310,812],[8,248],[96,248]);
line([402,755],[622,844],[128,232],[192,264]);line([402,896],[622,896],[128,272],[192,272]);
line([190,1160],[724,906],[64,352],[224,280],20);line([190,1232],[724,1232],[64,376],[224,376],20);
line([74,1265],[296,1360],[32,392],[96,424]);line([74,1426],[296,1426],[32,440],[96,440]);
line([498,1416],[724,1510],[160,440],[224,472]);line([498,1552],[724,1552],[160,480],[224,480]);
line([178,1568],[402,1465],[64,488],[128,456]);line([178,1628],[402,1628],[64,504],[128,504]);
line([604,1670],[840,1558],[192,520],[248,488]);line([314,1810],[515,1730],[96,556],[160,536]);
const mesh={source:pairs.map(p=>p[0]),target:pairs.map(p=>p[1])},cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(const t of registrationTriangles(mesh.source))if(cross(...t.map(i=>mesh.target[i]))<=0)throw Error(`Folded ${JSON.stringify(t.map(i=>pairs[i]))}`);
const all=['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-level-maps/live-${mode}/stage-5-variants.json`))).filter(v=>{const[x,y]=v.cell.split(',').map(Number);return x===0&&y<=3;}),sources=[...new Map(all.map(v=>[JSON.stringify(v),v])).values()];
fs.copyFileSync('output/whole-map-redesign/stage-5-cliff/upper-v1.png',`${root}/${id}-v1.png`);fs.writeFileSync(`${root}/${id}-sources.json`,JSON.stringify({method:'Independent original local-cell evidence.',sources}));
const m=JSON.parse(fs.readFileSync(`${root}/manifest.json`));m.regions=m.regions.filter(r=>r.id!==id);m.regions.push({id,stage:5,image:`/hdpack/scenes/world/${id}-v1.png`,source:`/hdpack/scenes/world/${id}-sources.json`,coordinateSpace:'native-camera',clip:{x:0,y:128,w:256,h:560},registration:{x:0,y:128,w:256,h:560},blendBottom:64,mesh,preserveModules:Array.from({length:18},(_,i)=>i+1)});m.enabled=false;fs.writeFileSync(`${root}/manifest.json`,JSON.stringify(m,null,2));
const path='output/whole-map-redesign/stage-5-cliff/upper-job.json',job=JSON.parse(fs.readFileSync(path));Object.assign(job,{status:'internal-mesh-candidate-art-review-required',installed:`${root}/${id}-v1.png`,mesh});fs.writeFileSync(path,JSON.stringify(job,null,2));fs.writeFileSync(`${root}/${id}-provenance.json`,JSON.stringify(job,null,2));console.log({id,landmarks:pairs.length,sources:sources.length});
