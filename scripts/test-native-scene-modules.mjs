import fs from 'node:fs';import assert from 'node:assert/strict';import {importTs} from './lib/import-ts.mjs';
const {resolveNativeSceneModules}=await importTs('src/render/NativeSceneModules.ts');
const results=[];
for(let stage=1;stage<=8;stage++){
 const source=JSON.parse(fs.readFileSync(`output/native-background/stage-${stage}-source.json`));
 const {modules}=JSON.parse(fs.readFileSync(`output/scene-production/stage-${stage}/modules.json`));
 const placements=resolveNativeSceneModules(source,modules);
 assert(placements.length>0,`No source modules in stage ${stage}`);
 // A middle scanline changed by raster effects must invalidate a full module.
 const p=placements.find(p=>p.ids.some(id=>modules[id].signatures.some(s=>/[123]/.test(s))));assert(p);
 const altered=structuredClone(source),row=altered.rows[p.y+5],col=(p.x+row.fineX)/8;
 row.tiles[col]=-1;
 assert(!resolveNativeSceneModules(altered,modules).some(q=>q.x===p.x&&q.y===p.y));
 // A palette change likewise cannot reuse art for the old material variant.
 const recolored=structuredClone(source);recolored.rows[p.y+7].palettes[col][1]^=1;
 assert(!resolveNativeSceneModules(recolored,modules).some(q=>q.x===p.x&&q.y===p.y));
 results.push({stage,placements:placements.length,ambiguous:placements.filter(p=>p.ids.length>1).length,chrChangeRejected:true,paletteChangeRejected:true});
}
fs.writeFileSync('output/native-background/module-verification.json',JSON.stringify({status:'PASS',scope:'Entry fixtures; no HD art or complete-playthrough claim',results},null,2));console.log(JSON.stringify(results));
