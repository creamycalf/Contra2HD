import fs from 'node:fs';import assert from 'node:assert/strict';import jsnes from 'jsnes';import {importTs} from './lib/import-ts.mjs';
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts'),{NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts'),{NativeWorldMapResolver}=await importTs('src/emu/NativeWorldMapResolver.ts');
const limit=Number(process.argv[2]||60000),n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));const scene=new NativeSceneObserver(n),bg=new NativeBackgroundObserver(n.ppu,false),resolver=new NativeWorldMapResolver(JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).levels);
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).slice(0,limit).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0))),stats=new Map();
for(let f=0;f<frames.length;f++){
 bg.enabled=f%32===0;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[frames[f][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);n.frame();if(!bg.enabled)continue;
 const ram=scene.ram,stage=ram[0x50]+1;if(ram[0x18]!==4||ram[0x38]!==3||![2,4,6].includes(stage)||ram[0x61]!==1)continue;
 const before=JSON.stringify(n.toJSON()),rows=resolver.resolve(stage,ram,bg.rows);assert.deepEqual(rows,resolver.resolve(stage,ram,bg.rows));assert.equal(before,JSON.stringify(n.toJSON()));let s=stats.get(stage);if(!s)stats.set(stage,s={stage,samples:0,rows:0,matchedColumns:0,modifiedColumnsRejected:0,phaseRowsRejected:0,wrapSamples:0});s.samples++;s.rows+=rows.length;
 for(const row of rows){assert.equal(row.sourceMode,'native-vertical-address');s.matchedColumns+=row.columns.filter(Boolean).length;}
 const bad=bg.rows.map(r=>r?{...r,indices:Array(32).fill(-42)}:null);assert.deepEqual(resolver.resolve(stage,ram,bad),[]);
 const sample=rows.find(r=>r.columns[10]);if(sample){const mixed=bg.rows.slice(),r=mixed[sample.y];mixed[sample.y]={...r,indices:r.indices.map((v,i)=>i===10?-42:v)};const changed=resolver.resolve(stage,ram,mixed).find(v=>v.y===sample.y);assert(changed&&!changed.columns[10]);assert.deepEqual(changed.columns.filter((_,i)=>i!==10),sample.columns.filter((_,i)=>i!==10));s.modifiedColumnsRejected++;
  const wrongPhase=bg.rows.slice();wrongPhase[sample.y]={...r,fineY:(r.fineY+1)&7};assert(!resolver.resolve(stage,ram,wrongPhase).some(v=>v.y===sample.y));s.phaseRowsRejected++;
 }
 if(new Set(rows.map(r=>Math.floor(r.worldY/256))).size>1)s.wrapSamples++;
}
for(const s of stats.values()){assert(s.samples>10&&s.modifiedColumnsRejected>10&&s.wrapSamples>0);}
assert(stats.has(2));if(limit>=47000)assert(stats.has(4));if(limit>=60000)assert(stats.has(6));const result={status:'PASS',frames:frames.length,scope:'Independent original controller power-on replay. Resolver deterministic and emulator serialized state unchanged. Original vertical row addressing (overhead stages 2/6 and side-view stage 4 shaft), per-column dynamic overwrite rejection and fine-scroll mismatch tested. Not final art acceptance.',stages:[...stats.values()]};fs.writeFileSync('output/whole-level-maps/vertical-address-verification.json',JSON.stringify(result,null,2));console.log(result);
