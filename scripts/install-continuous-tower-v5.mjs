import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const root='output/production-7/continuous',file='public/hdpack/scenes/world/manifest.json',before=fs.readFileSync(file),base=JSON.parse(before),candidate=JSON.parse(fs.readFileSync(`${root}/tower-only-candidate.json`));
const ids=['stage-1-tower-storey-v5','stage-1-tower-supports-v5'];
assert.deepEqual(candidate.regions.filter(r=>!ids.includes(r.id)),base.regions,'Production baseline changed since candidate review');
for(const mode of ['solo','coop']){const r=JSON.parse(fs.readFileSync(`${root}/tower-only-identity-${mode}/verification.json`));assert(r.status==='PASS'&&r.expectedCount===2&&r.manifestPath.endsWith('tower-only-candidate.json'));}
assert.equal(JSON.parse(fs.readFileSync(`${root}/tower-only-density/density-gate.json`)).status,'PASS');
assert.equal(JSON.parse(fs.readFileSync(`${root}/tower-only-gameplay/verification.json`)).status,'TECHNICAL-CHECKS-PASS-ART-REVIEW-REQUIRED');
assert(!fs.existsSync(`${root}/manifest-before-install.json`),'Refuse to overwrite original installation backup');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),assets=[];
for(const id of ids){
 const r=candidate.regions.find(r=>r.id===id);assert(r&&!base.regions.some(b=>b.id===id));
 const bytes=fs.readFileSync(r.image.slice(1)),name=id.replace('stage-1-','stage-1-')+'.png',url='/hdpack/scenes/world/'+name;
 assert(!fs.existsSync('public'+url),'Refuse to overwrite an existing versioned asset');
 assets.push({id,source:r.image.slice(1),image:url,w:bytes.readUInt32BE(16),h:bytes.readUInt32BE(20),sha256:sha(bytes)});
 fs.writeFileSync('public'+url,bytes);base.regions.push({...r,image:url});
}
fs.writeFileSync(`${root}/manifest-before-install.json`,before);
fs.writeFileSync(file+'.tmp',JSON.stringify(base,null,2));fs.renameSync(file+'.tmp',file);
fs.writeFileSync(`${root}/installation.json`,JSON.stringify({status:'INSTALLED-PARTIAL-ART-IMPROVEMENT',assets,manifestBeforeSha256:sha(before),manifestAfterSha256:sha(fs.readFileSync(file)),visualReview:'Tower-only candidate frames2600/2721/2800/3000 inspected. Straight columns, aligned roof/porch/feet; previous left gray fragments absent at2721. Existing adjacent ground remains low density and unaccepted; deck/ramp candidates deliberately excluded.',scope:'Only first tower storey/support static scene material; no gameplay or collision changes. Not whole-stage/whole-game art acceptance, not final delivery, not widescreen combat.',tool:'built-in image_gen',prompts:`${root}/prompts.json`},null,2));
console.log(assets);
