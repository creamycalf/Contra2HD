import fs from 'node:fs';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';

/** Isolated diagnostic CPU only. Actual campaign CPU/state is never changed. */
export function collisionOracle(){
 const rom=fs.readFileSync('public/roms/superc.nes');
 const bank=rom.subarray(16+3*8192,16+4*8192);
 const signature=[0x85,0x00,0x84,0x06,0xc4,0x45];
 const hits=[];for(let i=0;i<bank.length-signature.length;i++)if(signature.every((v,j)=>bank[i+j]===v))hits.push(i);
 assert.equal(hits.length,1,'bank-3 get_bg_collision signature');
 const nes=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});nes.loadROM(rom.toString('binary'));
 nes.cpu.mem.splice(0xa000,8192,...bank);
 const address=0xa000+hits[0];
 return {address,read(ram,x,y){
   const cpu=nes.cpu;for(let i=0;i<2048;i++)cpu.mem[i]=ram[i];
   cpu.irqRequested=false;cpu.REG_SP=0x1ff;cpu.push(0x7f);cpu.push(0xfe);cpu.REG_PC=address-1;cpu.REG_ACC=x;cpu.REG_Y=y;
   let steps=0;while(cpu.REG_PC!==0x7ffe&&steps++<200)cpu.emulate();
   assert(steps<200,'Collision routine must return');
   return {code:cpu.REG_ACC,address:0x400+cpu.mem[4],localX:cpu.mem[0],localY:cpu.mem[1]};
 }};
}
