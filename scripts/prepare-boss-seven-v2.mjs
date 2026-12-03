import fs from 'node:fs';
const m=JSON.parse(fs.readFileSync('public/hdpack/bosses/stage-7/manifest.json'));
fs.copyFileSync('output/production-6/final-art/boss7-body-v2.png','public/hdpack/bosses/stage-7/body-0-v2.png');fs.copyFileSync('output/production-6/final-art/boss7-parts-v2.png','public/hdpack/bosses/stage-7/parts-v2.png');
for(const f of m.frames)if(f.image)f.image='/hdpack/bosses/stage-7/body-0-v2.png';m.parts.image='/hdpack/bosses/stage-7/parts-v2.png';fs.writeFileSync('output/production-6/final-art/boss7-candidate.json',JSON.stringify(m,null,2));
