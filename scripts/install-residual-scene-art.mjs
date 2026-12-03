import fs from 'node:fs';
import crypto from 'node:crypto';
const jobs=JSON.parse(fs.readFileSync(process.argv[2])),manifestPath='public/hdpack/scenes/manifest.json',manifest=JSON.parse(fs.readFileSync(manifestPath));
for(const job of jobs){
 const root=`public/hdpack/scenes/stage-${job.stage}`,name=job.name||`residual-${job.page}`,reference=job.reference||`output/production-3-residual-audit/stage-${job.stage}/palette-${job.page}`,source=`/hdpack/scenes/stage-${job.stage}/${name}.json`,image=`/hdpack/scenes/stage-${job.stage}/${name}-v1.png`,pack=JSON.parse(fs.readFileSync(`${root}/modules.json`)),atlas=JSON.parse(fs.readFileSync(`${reference}.json`));
 atlas.frames=atlas.frames.filter(f=>!job.excludeCells?.includes(f.cell));
 for(const frame of atlas.frames){
  const key=JSON.stringify([frame.signatures,frame.palettes]),same=pack.modules.filter(m=>JSON.stringify([m.signatures,m.palettes])===key);
  frame.identity ||= crypto.createHash('sha256').update(key).digest('hex');
  frame.aliases=[...new Set([frame.id,...same.map(m=>m.id)])];
  if(!same.some(m=>m.id===frame.id))pack.modules.push({id:frame.id,signatures:frame.signatures,palettes:frame.palettes});
 }
 fs.copyFileSync(job.path,'public'+image);fs.writeFileSync('public'+source,JSON.stringify(atlas,null,2));fs.writeFileSync(`${root}/modules.json`,JSON.stringify(pack));
 fs.writeFileSync(`${root}/${name}-provenance.json`,JSON.stringify({generator:'image_gen',...job,reference:`${reference}.png`},null,2));
 const stage=manifest.stages.find(s=>s.stage===job.stage),existing=stage.pages.find(p=>p.source===source);if(existing)existing.image=image;else stage.pages.push({source,image});
 console.log({stage:job.stage,page:job.page,frames:atlas.frames.length});
}
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2));
