import fs from 'node:fs';import assert from 'node:assert/strict';import {importTs} from './lib/import-ts.mjs';
const {locateNativeBoss,nativeBossTileMatches,matchNativeBossRegion}=await importTs('src/render/NativeBossFrames.ts');
const reference=JSON.parse(fs.readFileSync('output/boss-references/stage-1/rotor-frames.json')),parts=JSON.parse(fs.readFileSync('output/boss-references/stage-1/parts.json')).parts;
const results=[];
for(const frame of [9000,9300,9600,9900,10088]){
 const capture=JSON.parse(fs.readFileSync(`output/movie-presentation/frame-${frame}.json`)),observer=capture.background,before=JSON.stringify(observer);
 const ignored=[...reference.dynamicRegions,{kind:'rotor',x:0,y:0,width:272,height:16}],location=locateNativeBoss(observer,reference.frames[0],ignored);assert(location,`No boss anchor ${frame}`);
 const choices=reference.frames.map(p=>p.signatures.reduce((sum,s,i)=>sum+(nativeBossTileMatches(observer,s,location.x+i%p.columns*8,location.y+Math.floor(i/p.columns)*8)?1:0),0));
 const dynamic=reference.dynamicRegions.map(r=>({kind:r.kind,slot:r.slot,frames:parts.filter(p=>p.kind===r.kind&&matchNativeBossRegion(observer,p,location.x+r.x,location.y+r.y)).map(p=>p.frame)}));
 assert.equal(JSON.stringify(observer),before);results.push({frame,location,rotorMatches:choices,dynamic});
}
const changed=JSON.parse(fs.readFileSync('output/movie-presentation/frame-9600.json')).background;for(const row of changed.rows)if(row)row.tiles.fill(-1);assert.equal(locateNativeBoss(changed,reference.frames[0],reference.dynamicRegions),null);
fs.writeFileSync('output/boss-references/stage-1/matching-verification.json',JSON.stringify({status:'PASS',scope:'Recorded actual stage 1 boss frames and wrong-CHR rejection; not complete artwork coverage.',results},null,2));console.log(JSON.stringify(results));

