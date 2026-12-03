import fs from 'node:fs';import assert from 'node:assert/strict';import jsnes from 'jsnes';import {importTs} from './lib/import-ts.mjs';
const{NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts'),{nativeOamOwnership}=await importTs('src/render/NativeMetasprites.ts'),catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json')),n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));const observer=new NativeSceneObserver(n);observer.verified=true;const results=[];
for(const mode of ['solo','coop']){
 const pads=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'?1<<(7-i):0),0)));
 for(const[stage,frame]of(mode==='solo'?[[1,754],[6,61138],[6,61146],[7,77459],[7,77464],[7,77469]]:[[7,78878],[8,87352]])){
  n.fromJSON(JSON.parse(fs.readFileSync(`output/production-3-${mode}-continuous/stage-${stage}-frame-${frame}.previous.state.json`)));observer.reset();const pad=pads[frame-1];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);n.frame();
  const before=JSON.stringify(n.toJSON()),valid=nativeOamOwnership(observer.scene,observer.ram,catalog,observer.oam);assert.equal(valid.conflicts.length,0);assert(valid.owners.size);
  let rejected=0;for(const indices of valid.owners.values())for(const index of indices)for(let byte=0;byte<4;byte++){
   const altered=Array.from(observer.oam);altered[index*4+byte]^=1;const invalid=nativeOamOwnership(observer.scene,observer.ram,catalog,altered);assert(invalid.conflicts.includes(index));assert.equal(invalid.owners.size,0);rejected++;
  }
  assert.equal(JSON.stringify(n.toJSON()),before);results.push({mode,stage,frame,writes:valid.writes,actors:valid.owners.size,invalidTuplesRejected:rejected,readOnly:true});
 }
}
fs.writeFileSync('output/native-reference/oam-ownership-verification.json',JSON.stringify({status:'PASS',results},null,2));console.log(results);
