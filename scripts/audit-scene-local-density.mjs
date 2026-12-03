import fs from 'node:fs';
import assert from 'node:assert/strict';
import {importTs} from './lib/import-ts.mjs';
import {triangleDensity} from './lib/scene-density.mjs';
const {registrationTriangles}=await importTs('src/render/NativeSceneRegistration.ts');
const native=[[0,0],[1,0],[0,1]];
assert.equal(triangleDensity(native.map(([x,y])=>[6*x,6*y]),native).min,6);
assert.equal(triangleDensity(native.map(([x,y])=>[-6*y,6*x]),native).min,6);
assert(triangleDensity([[0,0],[6,0],[6,6]],native).min<4.5);
assert.throws(()=>triangleDensity(native,[[0,0],[1,0],[2,0]]));
const manifestPath=process.argv[2]||'public/hdpack/scenes/world/manifest.json',root=process.argv[3]||'output/production-7/resolution';
const regions=JSON.parse(fs.readFileSync(manifestPath)).regions.map(r=>{
 const file=fs.existsSync('public'+r.image)?'public'+r.image:r.image.replace(/^\//,'');
 const png=fs.readFileSync(file),w=png.readUInt32BE(16),h=png.readUInt32BE(20);
 assert.equal(png.toString('ascii',1,4),'PNG');
 const triangles=r.mesh?registrationTriangles(r.mesh.source).map(indices=>({indices,...triangleDensity(indices.map(i=>r.mesh.source[i]),indices.map(i=>r.mesh.target[i]))})):[];
 const globalMinimum=Math.min(w/r.registration.w,h/r.registration.h),localMinimum=triangles.length?Math.min(...triangles.map(t=>t.min)):globalMinimum;
 return{id:r.id,stage:r.stage,image:r.image,pixels:{w,h},registration:r.registration,restorationOnly:!!r.restoreEmptyBackdrop,globalMinimum,localMinimum,invalidTriangles:triangles.filter(t=>t.orientation!==1),triangles,meets1080:localMinimum>=4.5,meets1440:localMinimum>=6,meets2160:localMinimum>=9};
});
fs.mkdirSync(root,{recursive:true});fs.writeFileSync(`${root}/local-density.json`,JSON.stringify({manifestPath,scope:'Actual immutable PNG dimensions and weakest singular value per renderer source triangle. Includes transparent margins conservatively; no alpha or crop exemption. Canvas interpolation adds no source detail. Backdrop-restoration-only entries are not material replacement assets. Density does not certify artistic quality.',regions},null,2));
console.log(regions.map(r=>({id:r.id,global:+r.globalMinimum.toFixed(3),local:+r.localMinimum.toFixed(3),meets1440:r.meets1440,invalid:r.invalidTriangles.length})));
const required=process.argv.find(v=>v.startsWith('--require-changed-density='));
if(required){
 const minimum=Number(required.split('=')[1]);assert(Number.isFinite(minimum)&&minimum>0);
 const installed=JSON.parse(fs.readFileSync('public/hdpack/scenes/world/manifest.json')).regions;
 const candidate=JSON.parse(fs.readFileSync(manifestPath)).regions;
 const changed=regions.filter(r=>!r.restorationOnly&&JSON.stringify(candidate.find(c=>c.id===r.id))!==JSON.stringify(installed.find(c=>c.id===r.id)));
 const passed=changed.length>0&&changed.every(r=>r.localMinimum>=minimum&&r.invalidTriangles.length===0);
 fs.writeFileSync(`${root}/density-gate.json`,JSON.stringify({status:passed?'PASS':'FAIL',minimum,scope:'Changed material regions only; restoration-only regions excluded. Conservative full-mesh local density gate, no transparency/crop exceptions.',regions:changed.map(r=>({id:r.id,localMinimum:r.localMinimum,invalidTriangles:r.invalidTriangles.length}))},null,2));
 assert(passed,'Changed scene artwork fails the required local source-density gate');
}
