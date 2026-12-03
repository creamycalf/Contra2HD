import fs from 'node:fs';
const jobs=JSON.parse(fs.readFileSync(process.argv[2])),file='public/hdpack/scenes/manifest.json',manifest=JSON.parse(fs.readFileSync(file));
for(const j of jobs){const dir=`public/hdpack/scenes/stage-${j.stage}`,url=`/hdpack/scenes/stage-${j.stage}`,name=`environment-${j.n}`;fs.mkdirSync(dir,{recursive:true});
 fs.copyFileSync(j.path,`${dir}/${name}-v1.png`);fs.copyFileSync(`output/scene-atlas-references/stage-${j.stage}-page-${j.n}.json`,`${dir}/${name}.json`);
 fs.writeFileSync(`${dir}/provenance-${j.n}.json`,JSON.stringify({generator:'image_gen',source:j.path,prompt:j.prompt},null,2));
 let stage=manifest.stages.find(s=>s.stage===j.stage);if(!stage){stage={stage:j.stage,source:`${url}/modules.json`,pages:[]};manifest.stages.push(stage);fs.copyFileSync(`output/scene-production-observed/stage-${j.stage}/modules.json`,`${dir}/modules.json`);}
 if(!stage.pages.some(p=>p.source===`${url}/${name}.json`))stage.pages.push({image:`${url}/${name}-v1.png`,source:`${url}/${name}.json`});stage.pages.sort((a,b)=>a.image.localeCompare(b.image));
}
fs.writeFileSync(file,JSON.stringify(manifest,null,2));console.log(manifest.stages.map(s=>({stage:s.stage,pages:s.pages.length})));
