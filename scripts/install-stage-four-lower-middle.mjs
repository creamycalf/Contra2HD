import fs from 'node:fs';import {importTs} from './lib/import-ts.mjs';
const {registrationTriangles}=await importTs('src/render/NativeSceneRegistration.ts'),root='public/hdpack/scenes/world',id='stage-4-shaft-lower-middle',source=`output/whole-map-redesign/${id}-v2.png`,b=fs.readFileSync(source),w=b.readUInt32BE(16),h=b.readUInt32BE(20),pairs=[];
const add=(sx,sy,tx,ty)=>{if(!pairs.some(p=>p[0][0]===sx&&p[0][1]===sy))pairs.push([[sx,sy],[tx,ty]]);};
const line=(x1,x2,y,tx1,tx2,ty)=>{add(x1,y,tx1,ty);add(x2,y,tx2,ty);};
const rect=(x1,y1,x2,y2,tx1,ty1,tx2,ty2)=>{line(x1,x2,y1,tx1,tx2,ty1);line(x1,x2,y2,tx1,tx2,ty2);};
for(const [sy,ty]of [[0,0],[539,160],[638,184],[705,208],[775,224],[814,240],[984,288],[1088,320],[1399,416],[1565,464],[h,544]])for(const [sx,tx]of [[0,0],[15,8],[60,16],[800,240],[854,248],[w,256]])add(sx,sy,tx,ty);
rect(74,38,160,60,20,8,48,16);rect(74,60,224,130,20,16,64,32);rect(60,130,224,180,16,32,64,48);
rect(674,92,800,137,224,24,240,32);rect(614,231,800,280,192,64,240,80);rect(506,280,800,337,160,80,240,96);
rect(60,539,800,638,16,160,240,184);rect(76,658,327,705,20,192,96,208);rect(623,658,800,705,192,192,240,208);rect(60,705,800,775,16,208,240,224);
rect(48,814,174,917,12,240,48,272);rect(695,814,823,917,208,240,244,272);
rect(152,927,234,984,48,272,64,288);rect(633,927,714,984,192,272,208,288);
rect(60,1088,330,1146,16,320,96,336);rect(576,1088,656,1146,176,320,192,336);rect(518,1180,600,1238,160,352,176,368);rect(312,1238,438,1297,96,368,128,384);rect(205,1338,545,1399,64,400,160,416);
rect(60,1497,433,1565,16,448,128,464);rect(509,1497,800,1565,160,448,240,464);
rect(78,1582,327,1612,20,472,96,480);rect(509,1606,701,1665,160,480,208,496);rect(205,1655,312,1715,64,496,96,512);rect(637,1707,800,1767,192,512,240,528);rect(60,1760,174,h,16,528,48,544);
add(312,1598,96,480);add(430,1598,128,480);add(430,1707,128,512);add(534,1707,160,512);add(312,h,96,544);add(534,h,160,544);
// Adjacent bevels sharing one original junction use a single control point.
const targets=new Set();for(let i=0;i<pairs.length;){const key=pairs[i][1].join(':');if(targets.has(key))pairs.splice(i,1);else{targets.add(key);i++;}}
for(const sy of new Set(pairs.map(p=>p[0][1]))){const row=pairs.filter(p=>p[0][1]===sy).sort((a,b)=>a[0][0]-b[0][0]);if(new Set(row.map(p=>p[1][1])).size!==1||new Set(pairs.filter(p=>p[1][1]===row[0][1][1]).map(p=>p[0][1])).size!==1)continue;for(let j=1;j<row.length;j++){const a=row[j-1],b=row[j],n=Math.ceil((b[0][0]-a[0][0])/24);for(let k=1;k<n;k++)add(a[0][0]+(b[0][0]-a[0][0])*k/n,sy,a[1][0]+(b[1][0]-a[1][0])*k/n,a[1][1]);}}
const mesh={source:pairs.map(p=>p[0]),target:pairs.map(p=>p[1])},cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(const t of registrationTriangles(mesh.source))if(cross(...t.map(i=>mesh.target[i]))<=0)throw Error(`Folded ${JSON.stringify(t.map(i=>pairs[i]))}`);
const values=['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-level-maps/live-${mode}/stage-4-variants.json`))).filter(v=>{const [x,y]=v.cell.split(',').map(Number);return x===3&&y>=8&&y<=10;}),sources=[...new Map(values.map(v=>[`${v.cell}/${v.chrIndex}/${v.paletteSlot}/${v.signature}/${v.palette.join(',')}`,v])).values()];
fs.copyFileSync(source,`${root}/${id}-v2.png`);fs.writeFileSync(`${root}/${id}-sources.json`,JSON.stringify({method:'Original local cell CHR/palette/index proof. Guns and the second destructible ceiling retain independent ownership.',sources}));
const m=JSON.parse(fs.readFileSync(`${root}/manifest.json`));m.regions=m.regions.filter(r=>r.id!==id);m.regions.push({id,stage:4,image:`/hdpack/scenes/world/${id}-v2.png`,source:`/hdpack/scenes/world/${id}-sources.json`,coordinateSpace:'native-camera',clip:{x:768,y:1920,w:256,h:544},registration:{x:768,y:1920,w:256,h:544},blendBottom:64,preserveModules:Array.from({length:13},(_,i)=>i+1),preserveRects:[{x:816,y:2176,w:160,h:16}],mesh});m.enabled=false;fs.writeFileSync(`${root}/manifest.json`,JSON.stringify(m,null,2));
const path=`output/whole-map-redesign/${id}-fix-job.json`,job=JSON.parse(fs.readFileSync(path));Object.assign(job,{status:'internal-candidate-awaiting-gameplay-validation',actualSize:[w,h],mesh,installed:`${root}/${id}-v2.png`});fs.writeFileSync(path,JSON.stringify(job,null,2));fs.writeFileSync(`${root}/${id}-v2-provenance.json`,JSON.stringify(job,null,2));console.log({w,h,landmarks:pairs.length,sources:sources.length});
