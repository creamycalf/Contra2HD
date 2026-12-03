import fs from 'node:fs';
import assert from 'node:assert/strict';
import {importTs} from './lib/import-ts.mjs';
const {WideCombatDomain,worldSegmentImpact}=await importTs('src/emu/WideCombatDomain.ts'),results=[];
for(const aspect of [16/9,16/10]){
 const domain=WideCombatDomain.centered({x:1000,y:400},aspect),view=domain.view;
 const native={x:1000,y:400,w:256,h:240},limited=Object.fromEntries(['enemies','projectiles','terrainCollision','enemyCollision','players'].map(k=>[k,native]));
 assert.equal(domain.missingCoverage(limited).length,5);assert.throws(()=>domain.assertCoverage(limited));
 assert.throws(()=>domain.assertCoverage({}));
 const coverage=Object.fromEntries(Object.keys(limited).map(k=>[k,{...view}]));domain.assertCoverage(coverage);
 // A target beyond the original right edge is active and can be struck.
 const target={x:1300,y:500,w:12,h:16};assert(domain.visible(target));
 assert.equal(domain.retireProjectile({x:1280,y:507,w:2,h:2},20,null),null);
 const impact=worldSegmentImpact({x:1250,y:508},{x:1330,y:508},target,1);assert(impact>0&&impact<1);
 assert.equal(worldSegmentImpact({x:1250,y:530},{x:1330,y:530},target,1),null);
 assert.equal(domain.retireProjectile({x:1280,y:507,w:2,h:2},26,26),'range');
 assert.equal(domain.retireProjectile({x:view.x-40,y:507,w:2,h:2},1,null),'outside');
 assert.equal(domain.retireProjectile({x:view.x-12,y:507,w:2,h:2},1,null,16),null);
 const p={x:-500,y:70000};assert.deepEqual(domain.viewToWorld(domain.worldToView(p)),p);
 results.push({aspect,width:view.w,nativeCoverageRejected:true,beyondNativeEnemyVisible:true,beyondNativeProjectileRetained:true,worldImpact:impact,weaponRangePreserved:true,signedWorldCoordinates:true});
}
assert.equal(worldSegmentImpact({x:0,y:0},{x:10,y:0},{x:10,y:-1,w:2,h:2}),1);
assert.equal(worldSegmentImpact({x:0,y:0},{x:0,y:0},{x:10,y:-1,w:2,h:2}),null);
const root='output/production-7/widescreen';fs.mkdirSync(root,{recursive:true});fs.writeFileSync(`${root}/domain-test.json`,JSON.stringify({status:'PASS',scope:'World-space domain/collision primitives only, not wired into gameplay. Tests 16:9/16:10 activation coverage, projectile passage beyond native edge, swept enemy collision, independent weapon expiry, signed coordinates. No claim of completed widescreen mode.',results},null,2));console.log(results);
