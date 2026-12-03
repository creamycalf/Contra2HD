import fs from 'node:fs';import j from 'jsnes';import {encodePng} from './png-utils.mjs';
let frame;const n=new j.NES({onFrame:x=>frame=x.slice(),onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes').toString('binary'));
for(let i=0;i<600;i++)n.frame();
for(let k=0;k<2;k++){n.buttonDown(1,3);for(let i=0;i<10;i++)n.frame();n.buttonUp(1,3);for(let i=0;i<(k===0?180:480);i++)n.frame();}
console.log([0x18,0x19,0x48,0x49,0x50,0x53,0x54].map(a=>a.toString(16)+'='+n.cpu.mem[a]).join(' '));
const rgba=Buffer.alloc(256*240*4);frame.forEach((p,i)=>{rgba[i*4]=p&255;rgba[i*4+1]=(p>>>8)&255;rgba[i*4+2]=(p>>>16)&255;rgba[i*4+3]=255});fs.writeFileSync('output/original-reference/double-start.png',encodePng(256,240,rgba));


