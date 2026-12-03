import fs from 'node:fs';
const dir='public/hdpack/bosses/stage-7',reference='output/boss-references/stage-7/floor-band-dark',job=JSON.parse(fs.readFileSync('output/boss-references/stage-7/dark-floor-job-pending.json'));
const source='C:/Users/lxx/.codex/generated_images/01a215bb-10e2-7351-a9bc-857ed0ccb282/exec-65722efa-4847-4987-af90-a2c6639982f9.png';
fs.copyFileSync(source,`${dir}/floor-band-dark-v1.png`);
const band=JSON.parse(fs.readFileSync(`${dir}/floor-band.json`));band.variants=[{...JSON.parse(fs.readFileSync(reference+'.json')),image:'/hdpack/bosses/stage-7/floor-band-dark-v1.png'}];fs.writeFileSync(`${dir}/floor-band.json`,JSON.stringify(band,null,2));
fs.writeFileSync(`${dir}/floor-band-dark-provenance.json`,JSON.stringify({generator:'image_gen',source,...job,reference:reference+'.png'},null,2));
