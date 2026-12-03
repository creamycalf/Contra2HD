import fs from 'node:fs';
const dir='public/hdpack/scenes/world',root='output/production-6/final-art';
const m=JSON.parse(fs.readFileSync('output/production-6/stage7-throat/candidate-manifest.json'));m.regions=m.regions.filter(r=>r.stage!==7);
const evidence=fs.existsSync(root+'/stage7-complete-sources.json')?JSON.parse(fs.readFileSync(root+'/stage7-complete-sources.json')).sources:['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-level-maps/live-${mode}/stage-7-variants.json`))),sources=[...new Map(evidence.filter(v=>!(v.chrIndex>=106&&v.chrIndex<=113)).map(v=>[JSON.stringify(v),v])).values()];
fs.writeFileSync(`${dir}/stage-7-complete-sources.json`,JSON.stringify({method:'Original actually observed exact local source tuples; no removed zero tiles or damage pattern assumptions.',sources}));
const patterns=[...JSON.parse(fs.readFileSync('output/production-6/stage7-throat/intact-patterns.json')).patterns,...['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`output/whole-map-redesign/production-5/shell-${mode}/evidence.json`)).frames.filter(f=>f.state===2||f.state===3))];
const meshY=(x1,x2,w,ys)=>({source:ys.flatMap(([sy])=>[[x1,sy],[x2,sy]]),target:ys.flatMap(([,ty])=>[[0,ty],[256,ty]])});
for(const r of [{id:'stage-7-entry-continuous',input:`${root}/nest-entry-v1.png`,y:0,h:1568,mesh:meshY(146,578,724,[[0,0],[280,176],[790,456],[820,480],[960,608],[1160,752],[1300,864],[1460,976],[1660,1120],[1820,1248],[1980,1408],[2171,1568]])},{id:'stage-7-throat-angular',input:'output/production-6/stage7-throat/throat-angular-v4.png',y:1504,h:688,blendTop:48},{id:'stage-7-lower-continuous',input:`${root}/nest-exit-v1.png`,y:2112,h:1248,blendTop:80,mesh:meshY(0,724,724,[[0,0],[165,96],[275,128],[416,208],[548,288],[698,368],[834,448],[1020,544],[1218,640],[1400,720],[2172,1248]])}]){
const image=`/hdpack/scenes/world/${r.id}-v1.png`;fs.copyFileSync(r.input,'public'+image);m.regions.push({id:r.id,stage:7,image,source:'/hdpack/scenes/world/stage-7-complete-sources.json',coordinateSpace:'native-camera',registration:{x:0,y:r.y,w:256,h:r.id==='stage-7-lower-continuous'?1248:r.h},clip:{x:8,y:r.y,w:240,h:r.h},mesh:r.mesh,blendTop:r.blendTop,nativeBackdropBelowThreshold:true,damagePatterns:patterns});}
fs.writeFileSync('output/production-6/stage7-throat/candidate-manifest.json',JSON.stringify(m,null,2));console.log({sources:sources.length,patterns:patterns.length,regions:m.regions.filter(r=>r.stage===7).map(r=>r.id)});



