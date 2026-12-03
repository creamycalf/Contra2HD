import fs from 'node:fs';import assert from 'node:assert/strict';import j from 'jsnes';import ts from 'typescript';
const js=ts.transpileModule(fs.readFileSync('src/emu/BackgroundObserver.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {BackgroundObserver}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const rom=fs.readFileSync('public/roms/superc.nes').toString('binary');let f1,f2;
const a=new j.NES({onFrame:f=>f1=f.slice(),onAudioSample:()=>{}}),b=new j.NES({onFrame:f=>f2=f.slice(),onAudioSample:()=>{}});
a.loadROM(rom);b.loadROM(rom);const observer=new BackgroundObserver(b.ppu);
for(let i=0;i<1350;i++) {
 for(const n of [a,b]){if(i===600||i===790)n.buttonDown(1,3);if(i===610||i===800)n.buttonUp(1,3);if(i===1250)n.buttonDown(1,7);if(i===1280)n.buttonDown(1,0);if(i===1300){n.buttonUp(1,0);n.buttonUp(1,7);}n.frame();}
 const mask=observer.finish();
 assert.deepEqual(f1,f2,'Observer must preserve native output');
 assert.deepEqual(a.cpu.mem,b.cpu.mem,'Observer must preserve RAM');
 if(i===1349){fs.writeFileSync('output/original-reference/stage1-background-frame.json',JSON.stringify({pixels:f2,mask:[...mask],scrollX:(b.ppu.regHT<<3)|b.ppu.regFH}));console.log('Captured safe background pixels',mask.reduce((a,b)=>a+b,0));}
}
assert.deepEqual(a.toJSON(),b.toJSON(),'Full emulation state must remain identical');
console.log('PASS: 1350 same-input frames, framebuffer/RAM parity each frame, final full emulator-state parity, movement and jump input included');

