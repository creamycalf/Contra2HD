import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {importTs} from './lib/import-ts.mjs';
const rom=fs.readFileSync('public/roms/superc.nes'),hash=(algorithm,data)=>crypto.createHash(algorithm).update(data).digest('hex');
const {NATIVE_ROM_SHA256}=await importTs('src/emu/NativeSceneReader.ts');
assert.equal(rom.length,262160);assert.equal(rom[4],8);assert.equal(rom[5],16);
assert.equal(hash('sha1',rom.subarray(16,131088)),'2653456c91031dfa73a50cab3835068a7bface8d','Program differs from the verified US cartridge program');
assert.equal(hash('sha256',rom),NATIVE_ROM_SHA256);
for(const file of ['catalog.json','levels.json'])assert.equal(JSON.parse(fs.readFileSync('public/hdpack/native/'+file)).romSha256,NATIVE_ROM_SHA256);
const report={status:'PASS',romSha256:NATIVE_ROM_SHA256,prgSha1:hash('sha1',rom.subarray(16,131088)),chrSha1:hash('sha1',rom.subarray(131088)),source:'https://nesdir.github.io/305B4E62_USA.html',scope:'Authentic US program bytes verified, local modified graphics retained; not a complete unmodified cartridge dump or playthrough acceptance'};
fs.writeFileSync('output/rom-audit/program-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
