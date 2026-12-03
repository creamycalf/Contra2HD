import fs from 'node:fs';import {importTs} from './lib/import-ts.mjs';
const {registrationTriangles}=await importTs('src/render/NativeSceneRegistration.ts'),root='public/hdpack/scenes/world',id='stage-5-cliff-middle',pairs=[];
const add=(sx,sy,tx,ty)=>{if(!pairs.some(p=>p[0][0]===sx&&p[0][1]===sy||p[1][0]===tx&&p[1][1]===ty))pairs.push([[sx,sy],[tx,ty]]);};
const line=(a,b,c,d,n=10)=>{for(let i=0;i<=n;i++)add(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,c[0]+(d[0]-c[0])*i/n,c[1]+(d[1]-c[1])*i/n);};
for(const [sx,tx]of [[0,0],[16,8],[789,248],[803,256]]){add(sx,0,tx,0);add(sx,1958,tx,624);}
// UV landmarks read against the enlarged original-ROM reference. No gameplay geometry.
line([260,210],[485,128],[96,64],[160,40]);line([260,280],[478,280],[96,80],[160,80]);
line([574,68],[789,0],[192,24],[248,0]);line([574,270],[789,270],[192,80],[248,80]);
line([158,340],[478,500],[64,104],[160,152]);line([158,650],[478,650],[64,192],[160,192]);
line([370,700],[594,615],[128,216],[192,184]);line([370,766],[594,766],[128,224],[192,224]);
line([158,730],[590,945],[64,216],[192,280]);line([158,998],[590,998],[64,296],[192,296]);
line([78,1320],[789,935],[32,392],[248,280],24);line([78,1358],[789,1358],[32,400],[248,400],24);
line([16,1375],[276,1505],[8,408],[96,456]);line([16,1556],[276,1556],[8,464],[96,464]);
line([478,1472],[789,1472],[160,440],[248,440]);line([478,1570],[789,1570],[160,472],[248,472]);
line([370,1580],[685,1728],[128,472],[224,520]);line([370,1750],[685,1750],[128,528],[224,528]);
line([115,1650],[276,1650],[48,504],[96,504]);
line([16,1685],[276,1817],[8,504],[96,552]);
line([276,1888],[478,1888],[96,584],[160,584]);line([574,1870],[789,1750],[192,576],[248,544]);
const mesh={source:pairs.map(p=>p[0]),target:pairs.map(p=>p[1])},cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(const t of registrationTriangles(mesh.source))if(cross(...t.map(i=>mesh.target[i]))<=0)throw Error(`Folded ${JSON.stringify(t.map(i=>pairs[i]))}`);
const all=['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-level-maps/live-${mode}/stage-5-variants.json`))).filter(v=>{const[x,y]=v.cell.split(',').map(Number);return x===0&&y>=2&&y<=5;}),sources=[...new Map(all.map(v=>[JSON.stringify(v),v])).values()];
fs.copyFileSync('output/whole-map-redesign/stage-5-cliff/middle-v2.png',`${root}/${id}-v2.png`);fs.writeFileSync(`${root}/${id}-sources.json`,JSON.stringify({method:'Independent local-cell original CHR/index/palette evidence.',sources}));
const m=JSON.parse(fs.readFileSync(`${root}/manifest.json`));m.regions=m.regions.filter(r=>r.id!==id);m.regions.push({id,stage:5,image:`/hdpack/scenes/world/${id}-v2.png`,source:`/hdpack/scenes/world/${id}-sources.json`,coordinateSpace:'native-camera',clip:{x:0,y:624,w:256,h:576},registration:{x:0,y:624,w:256,h:624},blendBottom:16,mesh,preserveModules:Array.from({length:18},(_,i)=>i+1)});m.enabled=false;fs.writeFileSync(`${root}/manifest.json`,JSON.stringify(m,null,2));
const path='output/whole-map-redesign/stage-5-cliff/middle-correction-job.json',job=JSON.parse(fs.readFileSync(path));Object.assign(job,{status:'internal-mesh-candidate-art-review-required',installed:`${root}/${id}-v2.png`,actualSize:[803,1958],mesh,clip:{x:0,y:624,w:256,h:576},limitations:['Lower48 native rows excluded; overlap16 with entry.','Alpha and complete silhouette/platform contact remain unaccepted.']});fs.writeFileSync(path,JSON.stringify(job,null,2));fs.writeFileSync(`${root}/${id}-provenance.json`,JSON.stringify(job,null,2));console.log({id,landmarks:pairs.length,sources:sources.length});
