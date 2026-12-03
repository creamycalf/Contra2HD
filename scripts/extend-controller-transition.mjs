import fs from 'node:fs';
import jsnes from 'jsnes';
import {encodePng} from './png-utils.mjs';
const [input,output]=process.argv.slice(2),lines=fs.readFileSync(input,'utf8').split(/\r?\n/),records=lines.filter(s=>s.startsWith('|'));
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));
function step(line){const pads=line.split('|').slice(2,4);for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[pads[p-1][7-b]!=='.'?'buttonDown':'buttonUp'](p,b);n.frame();}
for(const line of records)step(line);
const stage=n.cpu.mem[0x50];if(n.cpu.mem[0x38]!==4)throw Error('Input must end in native level-clear routine');
let credits=0,completedCredits=0;
for(let i=0;i<12000;i++){const line='|0|........|........||';records.push(line);step(line);if(stage===7){if(n.cpu.mem[0x38]===8&&n.cpu.mem[0x51]===1){credits++;if(n.cpu.mem[0x61]===4)completedCredits++;
 if(credits%600===0||completedCredits===1){const dir='output/ending-native';fs.mkdirSync(dir,{recursive:true});const rgba=Buffer.alloc(245760);n.ppu.buffer.forEach((v,j)=>{rgba[j*4]=v&255;rgba[j*4+1]=v>>8&255;rgba[j*4+2]=v>>16&255;rgba[j*4+3]=255;});fs.writeFileSync(`${dir}/credits-${credits}.png`,encodePng(256,240,rgba));fs.writeFileSync(`${dir}/credits-${credits}.state.json`,JSON.stringify(n.toJSON()));}
 if(completedCredits>=180)break;}}else if(n.cpu.mem[0x50]!==stage&&n.cpu.mem[0x38]===3)break;}
if(stage===7?completedCredits<180:n.cpu.mem[0x50]===stage||n.cpu.mem[0x38]!==3)throw Error('Next native stage or complete credits not observed');
fs.writeFileSync(output,lines.filter(s=>s&&!s.startsWith('|')).join('\n')+'\n'+records.join('\n')+'\n');
console.log({file:output,frames:records.length,stage:n.cpu.mem[0x50]+1,level:n.cpu.mem[0x38],lives:n.cpu.mem.slice(0x53,0x55)});
