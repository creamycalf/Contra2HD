import fs from 'node:fs';import assert from 'node:assert/strict';import ts from 'typescript';
const js=ts.transpileModule(fs.readFileSync('src/emu/BoundPlayerReader.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;const {readBoundPlayer}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const cases=JSON.parse(fs.readFileSync('output/original-reference/player-state-probes.json','utf8'));
let checked=0;
for(const[name,rows]of Object.entries(cases))for(const row of rows){const r=new Uint8Array(256);r[0x18]=row.mode;r[0xcc]=row.x;r[0xce]=row.y;r[0xfd]=row.scroll;r[0xb0]=row.flags;r[0xba]=row.aim;r[0xac]=row.move;r[0xb4]=row.anim;r[0xb6]=row.pose;const before=r.slice(),s=readBoundPlayer(r,true);assert.deepEqual(r,before);assert.equal(s.x,row.x);assert.equal(s.y,row.y);assert.equal(s.camera,row.scroll);if(row.i>0)assert.equal(row.ppu,rows[row.i-1].scroll,'PPU displays previous logic-frame camera');assert(s.active);if(row.i<20){const expected={idle:'idle',left:'run',right:'run',up:'up',down:'prone',jump:'jump',leftJump:'jump',fire:'idle',leftProne:'prone',leftUp:'up'}[name];assert.equal(s.pose,expected);}assert(!readBoundPlayer(r,false).active);r[0x50]=1;assert(!readBoundPlayer(r,true).active);checked++;}
assert.equal(cases.left[19].x,108);assert.equal(cases.right[19].x,128);assert.equal(cases.right[19].scroll,61);assert.equal(Math.min(...cases.jump.map(r=>r.y)),100);assert.equal(cases.jump[79].y,158);assert.equal(cases.leftJump[19].flags,2);assert.equal(cases.jump[19].flags,128);
fs.writeFileSync('output/original-reference/player-binding-verification.json',JSON.stringify({status:'PASS',samples:checked,cases:Object.keys(cases),scope:'Bundled ROM, first-stage 1P controlled probes; not all states'},null,2));console.log('PASS',checked,'samples: read-only coordinates, camera vs PPU, movement/jump/aim/landing, unsupported-profile/stage rejection');



