import fs from 'node:fs';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';

/** Execute the original fixed-bank landing routine in an isolated diagnostic
 * CPU, rather than guessing incline heights or changing the running game. */
export function landingContours() {
  const nes=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});
  nes.loadROM(fs.readFileSync('public/roms/superc.nes').toString('binary'));
  const signature=[0xa5,0x01,0x29,0x0f,0x85,0x02,0xa9,0x09,0xa4,0x09,0xc0,0x06];
  const hits=[];
  for(let address=0xe000;address<0xfff0;address++)if(signature.every((v,i)=>nes.mmap.load(address+i)===v))hits.push(address);
  assert.equal(hits.length,1,'Original landing routine must be identified uniquely');
  const cpu=nes.cpu, contours={};
  for(let code=1;code<=11;code++) {
    contours[code]=[];
    for(let x=0;x<16;x++) {
      cpu.irqRequested=false;cpu.REG_SP=0x1ff;cpu.push(0x7f);cpu.push(0xfe);
      cpu.REG_PC=hits[0]-1;
      // A 16px collision strip starts at y=96. Offset9 gives contact surface
      // instead of the original player's center (which uses offset21).
      Object.assign(cpu.mem,{0:x,1:96,6:96,7:9,9:code});
      let count=0;
      while(cpu.REG_PC!==0x7ffe&&count++<300)cpu.emulate();
      assert(count<300,'Landing routine failed to return');
      const relative=(cpu.REG_ACC-96+128&255)-128;
      contours[code].push(relative);
    }
  }
  assert(contours[2].every(y=>y===0));
  return {routineAddress:hits[0],contours,scope:'Original ROM CPU routine, all 16 x offsets for collision codes1..11. Code4 water bobbing and runtime collision overrides remain separate.'};
}
const report=landingContours();fs.mkdirSync('output/masks',{recursive:true});
fs.writeFileSync('output/masks/landing-contours.json',JSON.stringify(report,null,2));console.log(report);
