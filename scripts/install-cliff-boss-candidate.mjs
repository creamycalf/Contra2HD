import fs from 'node:fs';const root='public/hdpack/bosses/stage-5',source='output/whole-map-redesign/stage-5-cliff',path=`${root}/manifest.json`,pack=JSON.parse(fs.readFileSync(path)),evidence=JSON.parse(fs.readFileSync('output/boss-references/stage-5/frames.json'));
if(!fs.existsSync(`${source}/boss-manifest-before-candidate.json`))fs.writeFileSync(`${source}/boss-manifest-before-candidate.json`,JSON.stringify(pack,null,2));
fs.copyFileSync(`${source}/boss-atlas-v2.png`,`${root}/whole-five-states-v2.png`);
// Each authored cell is a complete pose. Mixing its side rectangles with
// another generated head creates seams even when source ROM arms match.
pack.wholeFrames=true;pack.rotorRegions=[];
for(const f of pack.frames){const index=evidence.frames.findIndex(g=>g.signatures.join('')===f.signatures.join(''));if(index<0)throw Error('Unknown original Boss pattern');f.image='/hdpack/bosses/stage-5/whole-five-states-v2.png';f.cell=index;f.atlasColumns=3;f.atlasRows=2;}
fs.writeFileSync(path,JSON.stringify(pack,null,2));const job=JSON.parse(fs.readFileSync(`${source}/boss-alpha-job.json`));job.status='internal-five-state-candidate-not-final-art-acceptance';job.mapping=pack.frames.map(f=>({frame:f.frame,cell:f.cell}));job.limitations=['Partial body alpha remains; no final opacity acceptance.','Full rolling continuity and original every-action validation remain.'];fs.writeFileSync(`${root}/whole-five-states-provenance.json`,JSON.stringify(job,null,2));console.log(job.mapping);
