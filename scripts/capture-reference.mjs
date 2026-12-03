import fs from 'node:fs';
import crypto from 'node:crypto';
import jsnes from 'jsnes';
import { encodePng } from './png-utils.mjs';
const rom = fs.readFileSync(new URL('../public/roms/superc.nes', import.meta.url));
const out = new URL('../output/original-reference/', import.meta.url);
fs.mkdirSync(out, {recursive:true});
let pixels;
const nes = new jsnes.NES({onFrame: f => {pixels = [...f];}, onAudioSample:()=>{}});
nes.loadROM(rom.toString('binary'));
function save(name) {
 const rgba = Buffer.alloc(256*240*4);
 pixels.forEach((p,i)=>{rgba[i*4]=p&255;rgba[i*4+1]=(p>>>8)&255;rgba[i*4+2]=(p>>>16)&255;rgba[i*4+3]=255;});
 fs.writeFileSync(new URL(name+'.png',out),encodePng(256,240,rgba));
 fs.writeFileSync(new URL(name+'.json',out),JSON.stringify({width:256,height:240,pixels}));
}
for(let i=0;i<600;i++)nes.frame();
save('title');
nes.buttonDown(1,jsnes.Controller.BUTTON_A);
for(let i=0;i<10;i++)nes.frame();
nes.buttonUp(1,jsnes.Controller.BUTTON_A);
for(let i=0;i<220;i++)nes.frame();
save('stage1-start');
fs.writeFileSync(new URL('capture.json',out),JSON.stringify({romSha256:crypto.createHash('sha256').update(rom).digest('hex'),frames:830,input:'600 neutral, 10 A, 220 neutral',source:'Current workspace ROM attract-mode capture; NOT validated player-controlled gameplay; no RAM writes'},null,2));
console.log('Captured title and stage 1 attract-mode reference from workspace ROM');







