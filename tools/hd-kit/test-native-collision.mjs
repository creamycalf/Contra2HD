import fs from 'node:fs';
import assert from 'node:assert/strict';
import {importTs} from '../../scripts/lib/import-ts.mjs';
import {collisionOracle} from './collision-oracle.mjs';
const {readNativeCollision}=await importTs('src/emu/NativeCollisionReader.ts');
const oracle=collisionOracle(),ram=new Uint8Array(2048);let checked=0;
for(let i=0x400;i<0x500;i++)ram[i]=((i*7)&15)<<4|((i*11+3)&15);
for(const mirror of [0,1])for(const control of [0,1,2,3])for(const sx of [0,7,128,255])for(const sy of [0,96,224,239,255]){
 Object.assign(ram,{0x26:mirror,0xff:control,0xfb:control^3,0xfd:sx,0xfa:sx^255,0xfc:sy,0xf9:sy,0x45:80,0x49:208});
 for(const y of [0,79,80,175,207,208,239])for(const x of [0,15,16,127,239,255]){
  const actual=readNativeCollision(ram,x,y),expected=oracle.read(ram,x,y);
  assert.equal(actual.code,expected.code,JSON.stringify({mirror,control,sx,sy,x,y}));
  if(actual.address!==null){assert.equal(actual.address,expected.address);assert.equal(actual.localX,expected.localX);assert.equal(actual.localY,expected.localY);}
  checked++;
 }
}
const report={status:'pass',checked,routineAddress:oracle.address,scope:'Independent original ROM CPU vs read-only collision address reader; scroll, mirroring, IRQ boundaries, FF sentinel and ADC overflow.'};
fs.writeFileSync('verification/hd-kit/native-collision-oracle.json',JSON.stringify(report,null,2));console.log(report);
