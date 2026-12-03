import fs from 'node:fs';
const jobs=JSON.parse(fs.readFileSync(process.argv[2])),file='public/hdpack/scenes/manifest.json',manifest=JSON.parse(fs.readFileSync(file));
for(const job of jobs){const stage=manifest.stages.find(s=>s.stage===job.stage),name=`missing-${String(job.page).padStart(2,'0')}`,dir=`public/hdpack/scenes/stage-${job.stage}`,source=`/hdpack/scenes/stage-${job.stage}/${name}.json`,image=`/hdpack/scenes/stage-${job.stage}/${name}-v1.png`;
 fs.copyFileSync(job.path,'public'+image);fs.copyFileSync(`output/scene-missing/stage-${job.stage}/${name}.json`,'public'+source);fs.writeFileSync(`${dir}/${name}-provenance.json`,JSON.stringify({generator:'image_gen',...job},null,2));
 const existing=stage.pages.find(p=>p.source===source);if(existing)existing.image=image;else stage.pages.push({source,image});
}
fs.writeFileSync(file,JSON.stringify(manifest,null,2));console.log(jobs.map(j=>({stage:j.stage,page:j.page})));
