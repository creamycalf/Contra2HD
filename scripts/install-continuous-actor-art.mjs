import fs from 'node:fs';
const root=process.argv[2]||'output/production-3-continuous-actors-solo',atlas=JSON.parse(fs.readFileSync(`${root}/page-0.json`)),job=JSON.parse(fs.readFileSync(`${root}/${fs.existsSync(`${root}/page-0-job.json`)?'page-0-job.json':'job.json'}`)),source=process.argv[3]||'C:/Users/lxx/.codex/generated_images/01a215bb-10e2-7351-a9bc-857ed0ccb282/exec-f6f62818-c686-4374-b48b-6e34c85adbe0.png',image='/hdpack/effects/'+(process.argv[4]||'continuous-observed-v1.png');
fs.copyFileSync(source,'public'+image);fs.writeFileSync('public'+image.replace('.png','-provenance.json'),JSON.stringify({...job,status:'installed',source,revision:fs.existsSync(`${root}/fix-job.json`)?JSON.parse(fs.readFileSync(`${root}/fix-job.json`)):undefined},null,2));
const file='public/hdpack/effects/manifest.json',pack=JSON.parse(fs.readFileSync(file));pack.pages=pack.pages.filter(p=>p.image!==image);
for(const palette of [...new Set(atlas.frames.map(f=>f.palette))])pack.pages.push({kind:'shared',palette,image,columns:atlas.columns,rows:atlas.rows,frames:atlas.frames.filter(f=>f.palette===palette)});
fs.writeFileSync(file,JSON.stringify(pack,null,2));
