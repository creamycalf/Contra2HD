import fs from 'node:fs';
const job=JSON.parse(fs.readFileSync('output/production-3-actors/solo-job.json')),atlas=JSON.parse(fs.readFileSync('output/production-3-actors/solo.json')),file='public/hdpack/effects/manifest.json',pack=JSON.parse(fs.readFileSync(file)),image='/hdpack/effects/solo-observed-v1.png';
fs.copyFileSync(job.path,'public'+image);fs.writeFileSync('public/hdpack/effects/solo-observed-provenance.json',JSON.stringify(job,null,2));
pack.pages=pack.pages.filter(p=>p.image!==image);for(const palette of [...new Set(atlas.frames.map(f=>f.palette))])pack.pages.push({kind:'shared',palette,image,columns:atlas.columns,rows:atlas.rows,frames:atlas.frames.filter(f=>f.palette===palette)});fs.writeFileSync(file,JSON.stringify(pack,null,2));
