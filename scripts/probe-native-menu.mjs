import fs from 'node:fs';import jsnes from 'jsnes';import assert from 'node:assert/strict';import {importTs} from './lib/import-ts.mjs';
const {NativeMenuDriver}=await importTs('src/emu/NativeMenuDriver.ts');
const binary=fs.readFileSync('public/roms/superc.nes').toString('binary');
for(const players of [1,2]){
 const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(binary);const menu=new NativeMenuDriver(players);let frames=0,done=false;
 for(;frames<2000;frames++){const next=menu.next(n.cpu.mem);n.buttonUp(1,3);n.buttonUp(1,2);if(next.done){done=true;break;}if(next.button)n.buttonDown(1,next.button==='START'?3:2);n.frame();}
 const r=n.cpu.mem;console.log(JSON.stringify({players,frames,actual:r[0x20]+1,routine:r[0x18],levelRoutine:r[0x38],states:r.slice(0xa0,0xa2),sprites:r.slice(0x518,0x51a),lives:r.slice(0x53,0x55)}));assert(done);assert.equal(r[0x20]+1,players);assert.equal(r[0x18],4);assert.equal(r[0x38],3);assert.equal(r[0xa0],2);if(players===2)assert.equal(r[0xa1],2);assert(r[0x53]<30);
}
