import fs from 'node:fs';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
import {importTs} from './lib/import-ts.mjs';
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts'),{matchActorOam}=await importTs('src/render/NativeMetasprites.ts');
const catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json')),compact=new Map(catalog.sprites.filter(s=>s.compact).map(s=>[s.code,s]));
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));const observer=new NativeSceneObserver(n);observer.verified=true;
const root='output/production-3-coop-visual',report=JSON.parse(fs.readFileSync(`${root}/report.json`)),results=[],failures=[];let matched=0;
for(const sample of report.samples){if(sample.noDma)continue;n.fromJSON(JSON.parse(fs.readFileSync(`${root}/${sample.name}.state.json`)));observer.reset();n.frame();const s=observer.scene;if(!s||![3,4].includes(s.levelRoutine))continue;
 for(const actor of [...s.enemies,...s.projectiles]){const sprite=compact.get(actor.code);if(!actor.visible||!sprite)continue;const indices=matchActorOam(actor,sprite,observer.oam),record={frame:sample.frame,stage:s.stage+1,code:actor.code,attr:actor.attr,x:actor.x,y:actor.y,matched:!!indices?.length};results.push(record);if(record.matched)matched++;else failures.push(record);}
}
fs.writeFileSync('output/native-reference/compact-sprite-audit.json',JSON.stringify({matched,total:results.length,failures,results},null,2));console.log({matched,total:results.length,failures:failures.slice(0,10)});assert(matched>0);assert.equal(failures.length,0);
