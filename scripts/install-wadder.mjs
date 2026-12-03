import fs from 'node:fs';
const source='output/whole-map-redesign/production-5',root='public/hdpack/props/wadder';fs.mkdirSync(root,{recursive:true});
const observed=['solo','coop'].flatMap(mode=>JSON.parse(fs.readFileSync(`${source}/wadder-${mode}/evidence.json`)).frames),unique=[...new Map(observed.map(f=>[JSON.stringify([f.id,f.signatures,f.palettes]),f])).values()];
const frames=unique.map(f=>({id:f.id,kind:'wadder',stage:8,nativeAttr:f.attr,columns:4,rows:f.rows,signatures:f.signatures,palettes:f.palettes,image:'/hdpack/props/wadder/five-states-v1.png',cell:f.state,atlasColumns:5,atlasRows:1,bounds:{x:0,y:f.attr===0?0:f.attr===1?16:24,w:32,h:32},evidence:{frame:f.frame,attr:f.attr,state:f.state,order:f.order}}));
fs.copyFileSync(`${source}/wadder-five-v1.png`,`${root}/five-states-v1.png`);fs.writeFileSync(`${root}/manifest.json`,JSON.stringify({scope:'Independent actual native full footprints, four installation types with five original states each. Internal world preview only; complete art acceptance pending.',frames},null,2));
const p=`${source}/wadder-job.json`,j=JSON.parse(fs.readFileSync(p));Object.assign(j,{status:'internal-candidate-awaiting-gameplay-review',source:'C:/Users/lxx/.codex/generated_images/01a226c5-e545-79b1-af6b-89e5a042a7d5/exec-0d8a213b-2e94-4621-af0c-d23c961a6735.png',output:`${source}/wadder-five-v1.png`,installed:`${root}/five-states-v1.png`,variants:frames.length});fs.writeFileSync(p,JSON.stringify(j,null,2));fs.writeFileSync(`${root}/provenance.json`,JSON.stringify(j,null,2));console.log({variants:frames.length});


