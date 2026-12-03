import fs from 'node:fs';import assert from 'node:assert/strict';import jsnes from 'jsnes';import {importTs} from './lib/import-ts.mjs';
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts'),{NativePresentationObserver}=await importTs('src/emu/NativePresentationObserver.ts');
const references=JSON.parse(fs.readFileSync('output/production-sprites/manifest.json'));
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes').toString('binary'));n.fromJSON(JSON.parse(fs.readFileSync('output/native-reference/stage-1.state.json')));
const scene=new NativeSceneObserver(n),presentation=new NativePresentationObserver(n.ppu,scene);scene.verified=true;n.frame();
const before=JSON.stringify(n.toJSON());let matched=0,rejected=0;
for(const page of references.pages)for(const frame of page.frames){assert(presentation.matchesChrPattern(frame.chrPattern),`Source bank no longer matches ${frame.code}`);matched++;
 const changed=structuredClone(frame.chrPattern);changed[0].signature=(changed[0].signature[0]==='0'?'1':'0')+changed[0].signature.slice(1);assert(!presentation.matchesChrPattern(changed));rejected++;
}
assert(!presentation.matchesChrPattern([]));assert.equal(JSON.stringify(n.toJSON()),before);
fs.mkdirSync('output/production-sprites',{recursive:true});fs.writeFileSync('output/production-sprites/bank-guard-verification.json',JSON.stringify({status:'PASS',matched,rejected,readOnly:true,scope:'CHR identity guard, not all-effect appearance or playthrough verification'},null,2));console.log({matched,rejected});
