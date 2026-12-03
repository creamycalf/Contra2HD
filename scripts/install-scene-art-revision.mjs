import fs from 'node:fs';
const jobs=JSON.parse(fs.readFileSync(process.argv[2])),file='public/hdpack/scenes/manifest.json',manifest=JSON.parse(fs.readFileSync(file));
for(const job of jobs){const name=`environment-${String(job.page).padStart(2,'0')}`,base=`/hdpack/scenes/stage-${job.stage}/${name}`,image=`${base}-v${job.version}.png`,stage=manifest.stages.find(s=>s.stage===job.stage),page=stage.pages.find(p=>p.source===`${base}.json`);if(!page)throw Error('Missing original atlas');fs.copyFileSync(job.path,'public'+image);fs.writeFileSync(`public${base}-v${job.version}-provenance.json`,JSON.stringify({generator:'image_gen',...job},null,2));page.image=image;}
fs.writeFileSync(file,JSON.stringify(manifest,null,2));console.log(jobs.map(j=>({stage:j.stage,page:j.page,version:j.version})));
