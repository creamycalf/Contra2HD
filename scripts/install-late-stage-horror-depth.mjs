import fs from 'node:fs';
const path='public/hdpack/scenes/depth/manifest.json',record='output/whole-map-redesign/late-stage-horror/jobs.json',jobs=JSON.parse(fs.readFileSync(record)).jobs,m=JSON.parse(fs.readFileSync(path));
const backup='output/whole-map-redesign/late-stage-horror/depth-manifest-before-horror.json';if(!fs.existsSync(backup))fs.copyFileSync(path,backup);
for(const job of jobs){if(!job.source||!fs.existsSync(job.source))throw Error(`Missing stage ${job.stage} source`);fs.copyFileSync(job.source,job.installed);const plane=m.planes.find(p=>p.stage===job.stage);Object.assign(plane,{image:'/'+job.installed.replace(/^public\//,''),prompt:job.prompt,source:job.source,method:job.method,provenance:record});}
fs.writeFileSync(path,JSON.stringify(m,null,2));console.log(jobs.map(j=>({stage:j.stage,image:j.installed,status:j.status})));
