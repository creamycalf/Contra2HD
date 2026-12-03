import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import jsnes from 'jsnes';import {machineCheckpoint} from './lib/machine-checkpoint.mjs';
const rom=fs.readFileSync('public/roms/superc.nes').toString('binary'),movie=fs.readFileSync('output/validation-inputs/xipo-2480/xipo-superc-1p.fm2','utf8').split(/\r?\n/).filter(s=>s.startsWith('|')).map(s=>s.split('|').slice(2,4));
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom);
function step(f){for(let p=1;p<=2;p++)for(let bit=0;bit<8;bit++)n[movie[f][p-1][bit]!=='.'&&movie[f][p-1][bit]!==' '?'buttonDown':'buttonUp'](p,7-bit);n.frame();}
for(let f=0;f<400;f++)step(f);const restore=machineCheckpoint(n),expected=[];
for(let f=400;f<1600;f++){step(f);expected.push(crypto.createHash('sha256').update(JSON.stringify(n.toJSON())).digest('hex'));}
restore();for(let f=400;f<1600;f++){step(f);assert.equal(crypto.createHash('sha256').update(JSON.stringify(n.toJSON())).digest('hex'),expected[f-400],`Checkpoint continuity differs at ${f}`);}
const result={status:'PASS',frames:1200,scope:'In-memory diagnostic checkpoint vs uninterrupted same-machine execution. Does not validate FCEUX timing or full playthrough.'};fs.writeFileSync('output/controller-validation/checkpoint-verification.json',JSON.stringify(result,null,2));console.log(result);
