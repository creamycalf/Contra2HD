import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const original=JSON.parse(fs.readFileSync('output/art-gate/installed/report.json'));
const inventory=JSON.parse(fs.readFileSync('output/art-gate/installed/inventory.json'));
const specs=new Map(inventory.assets.map(s=>[s.id,s])),images=new Map(),failures=[];
const bindings=original.assets.map(a=>{
 const spec=specs.get(a.id);assert(spec,`Missing original spec: ${a.id}`);
 const file=spec.image.replaceAll('\\','/');
 let image=images.get(file);
 if(!image){let actual=null;try{actual=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}catch{}
 image={image:file,measuredSha256:a.sha256||null,currentSha256:actual};images.set(file,image);}
 const matches=!!a.sha256&&image.currentSha256===a.sha256;
 if(!matches)failures.push({id:a.id,image:file,measuredSha256:a.sha256||null,currentSha256:image.currentSha256});
 return {id:a.id,image:file,measuredSha256:a.sha256||null,crop:spec.crop||null,nativeSize:spec.nativeSize||null,currentMatches:matches};
});
const report={status:failures.length?'否定':'候选',scope:'Historical original gate image fingerprints and crop/native bounds compared with current local bytes. No image mutation or new gate acceptance. Requires original local gate report/inventory for regeneration.',images:[...images.values()],bindings,failures};
fs.writeFileSync('verification/hd-kit/installed-audit-sources.json',JSON.stringify(report,null,2));
console.log({images:images.size,bindings:bindings.length,failures:failures.length});assert.equal(failures.length,0);
