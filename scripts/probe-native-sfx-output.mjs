import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import jsnes from 'jsnes';
// Experimental output-only mix. Original PAPU runs unmodified. Not installed.
// Called from onAudioSample before JSNES clears its integrated channel values.
const root='output/music-hd';fs.mkdirSync(root,{recursive:true});
let n,frame=0,checks=0,quiet=0,active=0,energy=0,noiseIntegrated=0;const samples=[],original=[],previous=[0,0],acc=[0,0];
function effect(slot){const r=n.cpu.mem;return r[0x10a+slot]!==0&&!!(r[0x116+slot]&1);}
function sample(left,right){
 if(frame<300||frame>=900)return;
 const a=n.papu,r=n.cpu.mem;
 const owners=[r[0x10e]?4:0,1,2,r[0x10f]?5:3,3];
 const gates=owners.map(effect),values=[a.smpSquare1,a.smpSquare2,a.smpTriangle,noiseIntegrated,a.smpDmc].map((v,i)=>gates[i]?v:0);
 const out=['L','R'].map((side,i)=>{
  const sq=(values[0]*a[`stereoPos${side}Square1`]+values[1]*a[`stereoPos${side}Square2`])>>8;
  const tnd=(3*values[2]*a[`stereoPos${side}Triangle`]+2*values[3]*a[`stereoPos${side}Noise`]+values[4]*a[`stereoPos${side}DMC`])>>8;
  const raw=a.square_table[Math.min(sq,a.square_table.length-1)]+a.tnd_table[Math.min(tnd,a.tnd_table.length-1)];
  const diff=raw-previous[i];previous[i]=raw;acc[i]+=diff-(acc[i]>>10);return acc[i]/32768;
 });
 assert(out.every(Number.isFinite));if(gates.some(Boolean))active++;else quiet++;energy+=out[0]*out[0]+out[1]*out[1];samples.push(...out);original.push(left,right);
}
n=new jsnes.NES({onFrame:()=>{},onAudioSample:sample});n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));
// Read the exact noise integral before the original sample function discards
// its fractional bits; delegate immediately without writing any PAPU fields.
const originalSample=n.papu.sample;n.papu.sample=function(){noiseIntegrated=Math.floor((this.noise.accValue<<4)/this.noise.accCount);return originalSample.call(this);};
const movie=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).slice(0,900);
for(frame=0;frame<movie.length;frame++){
 const pads=movie[frame].split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0));for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[pads[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);n.frame();
 if(frame%120===0){const before=JSON.stringify(n.toJSON());ownersRead();assert.equal(before,JSON.stringify(n.toJSON()));checks++;}
}
function ownersRead(){return Array.from({length:6},(_,i)=>effect(i));}
function wav(path,values){const b=Buffer.alloc(44+values.length*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(44100,24);b.writeUInt32LE(176400,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(values.length*2,40);values.forEach((v,i)=>b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),44+i*2));fs.writeFileSync(path,b);}
const baselineSamples=[],baseline=new jsnes.NES({onFrame:()=>{},onAudioSample:(l,r)=>{if(frame>=300&&frame<900)baselineSamples.push(l,r);}});baseline.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));
for(frame=0;frame<movie.length;frame++){const pads=movie[frame].split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0));for(let p=1;p<=2;p++)for(let b=0;b<8;b++)baseline[pads[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);baseline.frame();}
const hash=v=>createHash('sha256').update(Buffer.from(new Float64Array(v).buffer)).digest('hex');
assert.equal(hash(original),hash(baselineSamples));assert.equal(JSON.stringify(n.toJSON()),JSON.stringify(baseline.toJSON()));
fs.writeFileSync(`${root}/sfx-output-parity.json`,JSON.stringify({status:'PASS',frames:900,scope:'Independent baseline against output probe: original mixed audio samples bit-identical and serialized CPU/PPU state identical. Does not certify SFX separation quality.',originalAudioSha256:hash(original)},null,2));
assert(active>0&&energy>0);wav(`${root}/sfx-output-probe.wav`,samples);wav(`${root}/original-output-probe.wav`,original);
const report={status:'EXPERIMENTAL-NOT-PRODUCTION',frames:movie.length,capture:[301,900],samples:samples.length/2,active,quiet,checks,rms:Math.sqrt(energy/samples.length),limitations:['Not listened or accepted.','Exact noise integral is now read before the original PAPU sample function discards fractional bits; hardware ownership boundaries still need verification.','Per-sample gate uses current RAM ownership; register-change boundaries require exact write ownership verification.','Output filter tails are independent from original mixed audio.','No HD tracks connected.'],scope:'Original APU/CPU/ROM untouched; only secondary output waveform derived from original integrated channels.'};fs.writeFileSync(`${root}/sfx-output-probe.json`,JSON.stringify(report,null,2));console.log(report);
