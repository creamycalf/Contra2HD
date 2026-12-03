import fs from 'node:fs';
import jsnes from 'jsnes';
import {encodePng} from './png-utils.mjs';
const [input,out,list]=process.argv.slice(2),targets=new Set(list.split(',').map(Number));
fs.mkdirSync(out,{recursive:true});
const lines=fs.readFileSync(input,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|'));
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));
for(let i=0;i<lines.length&&i<Math.max(...targets);i++){
 const pads=lines[i].split('|').slice(2,4);for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[pads[p-1][7-b]!=='.'?'buttonDown':'buttonUp'](p,b);n.frame();
 if(!targets.has(i+1))continue;
 const r=n.cpu.mem,rgba=Buffer.alloc(245760);n.ppu.buffer.forEach((v,j)=>{rgba[j*4]=v&255;rgba[j*4+1]=v>>8&255;rgba[j*4+2]=v>>16&255;rgba[j*4+3]=255;});
 fs.writeFileSync(`${out}/frame-${i+1}.png`,encodePng(256,240,rgba));fs.writeFileSync(`${out}/frame-${i+1}.json`,JSON.stringify({ram:r.slice(0,2048)}));
 console.log(JSON.stringify({frame:i+1,screen:r[0x63],scroll:r[0xfd],yscreen:r[0x82],lives:r[0x53],level:r[0x38],x:r[0x54c],y:r[0x532],stomp:Array.from({length:14},(_,j)=>({type:r[0x6d8+j],state:r[0x668+j],x:r[0x53c+j],y:r[0x522+j],high:r[0x79c+j]})).filter(e=>e.type===0x49&&e.state)}));
}
