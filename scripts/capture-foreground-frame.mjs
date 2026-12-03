import fs from 'node:fs';import assert from 'node:assert/strict';import j from 'jsnes';import ts from 'typescript';
const js=ts.transpileModule(fs.readFileSync('src/emu/BackgroundObserver.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {BackgroundObserver}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
let pixels;const n=new j.NES({onFrame:f=>pixels=f.slice(),onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes').toString('binary'));const observer=new BackgroundObserver(n.ppu);
for(let i=0;i<830;i++){if(i===600)n.buttonDown(1,0);if(i===610)n.buttonUp(1,0);n.frame();}
assert.deepEqual(pixels,JSON.parse(fs.readFileSync('output/original-reference/stage1-start.json','utf8')).pixels);
fs.writeFileSync('output/original-reference/stage1-foreground-frame.json',JSON.stringify({pixels,mask:[...observer.finish()],scrollX:(n.ppu.regHT<<3)|n.ppu.regFH}));console.log('Reference frame reproduced exactly with PPU mask');
