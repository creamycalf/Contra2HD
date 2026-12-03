import fs from 'node:fs';
const dir='public/hdpack/bosses/stage-7',reference='output/boss-references/stage-7/dark-parts',job=JSON.parse(fs.readFileSync('output/boss-references/stage-7/dark-parts-job-pending.json'));
const source='C:/Users/lxx/.codex/generated_images/01a215bb-10e2-7351-a9bc-857ed0ccb282/exec-fa038b64-b459-4304-b860-0a0d8c5fc390.png';
const data=JSON.parse(fs.readFileSync(reference+'.json')),manifest=JSON.parse(fs.readFileSync(`${dir}/manifest.json`));
fs.copyFileSync(source,`${dir}/dark-parts-v1.png`);
manifest.extraPartSheets=[{columns:2,rows:1,image:'/hdpack/bosses/stage-7/dark-parts-v1.png',parts:data.parts}];
fs.writeFileSync(`${dir}/manifest.json`,JSON.stringify(manifest,null,2));
fs.writeFileSync(`${dir}/dark-parts-provenance.json`,JSON.stringify({generator:'image_gen',source,...job,reference:reference+'.png',nativeState:'output/production-3-solo-visual/stage-7-frame-78300.state.json'},null,2));
