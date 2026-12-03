import fs from 'node:fs';import crypto from 'node:crypto';import jsnes from 'jsnes';import {machineCheckpoint} from './lib/machine-checkpoint.mjs';
// Offline input planning only. Accepted evidence must be a separate, fresh
// power-on replay of the exported controller stream, with no checkpoints.
const original=process.argv[3]||'output/validation-inputs/xipo-2480/xipo-superc-1p.fm2',text=fs.readFileSync(original,'utf8'),lines=text.split(/\r?\n/),rom=fs.readFileSync('public/roms/superc.nes');
const frames=lines.filter(s=>s.startsWith('|')).map(line=>line.split('|').slice(2,4).map(pad=>[...pad].reduce((mask,c,i)=>mask|((c!=='.'&&c!==' ')?1<<(7-i):0),0)));
const output='output/controller-validation/adapted-stage-1.fm2',edits=fs.existsSync(original+'.json')?JSON.parse(fs.readFileSync(original+'.json')).edits:[];
const names='RLDUTSBA';
function make(){const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom.toString('binary'));return n;}
function step(n,f,edit){const index=edit?.mode==='insert'&&f>=edit.start?f<edit.start+edit.length?edit.start:f-edit.length:f;for(let player=1;player<=2;player++){let mask=frames[index][player-1];if(player===1&&edit&&f>=edit.start&&f<edit.start+edit.length)mask=(mask|edit.add)&~edit.remove;for(let bit=0;bit<8;bit++)n[mask&(1<<bit)?'buttonDown':'buttonUp'](player,bit);}n.frame();}
function dead(n){return n.cpu.mem[0xa0]>=3&&n.cpu.mem[0xa0]<=5;}
function save(){const header=lines.filter(s=>s&&!s.startsWith('|')&&!s.startsWith('comment '));header.push('comment Adapted controller diagnostic from Xipo 2480M; not a claimed completed TAS or full-game acceptance');const data=frames.map(pads=>'|0|'+pads.map(mask=>[...names].map((c,i)=>mask&(1<<(7-i))?c:'.').join('')).join('|')+'||');fs.writeFileSync(output,header.join('\n')+'\n'+data.join('\n')+'\n');fs.writeFileSync(output+'.json',JSON.stringify({source:original,romSha256:crypto.createHash('sha256').update(rom).digest('hex'),edits,scope:'Controller-only planning; replay exported file from power-on before accepting any result'},null,2));}
for(let iteration=0;iteration<Number(process.argv[2]||12);iteration++){
 const n=make(),checkpoints=[];let failure=null;
 for(let f=0;f<6500;f++){
  if(f>=400&&f%60===0){checkpoints.push({frame:f,restore:machineCheckpoint(n)});if(checkpoints.length>4)checkpoints.shift();}
  step(n,f);if(n.cpu.mem[0x50]===1){save();console.log(JSON.stringify({status:'STAGE-2-REACHED-BY-POWER-ON',frame:f,edits:edits.length,output}));process.exit(0);}
  if(dead(n)){failure=f;break;}
 }
 if(failure===null){save();console.log('No death, but no verified stage transition within planning horizon');break;}
 console.log(JSON.stringify({failure,screen:n.cpu.mem[0x63],verticalScreen:n.cpu.mem[0x82],x:n.cpu.mem[0xcc],y:n.cpu.mem[0xce],weapon:n.cpu.mem[0xb8]}));
 const checkpoint=[...checkpoints].reverse().find(c=>c.frame<=failure-180)||checkpoints[0];if(!checkpoint)throw Error('Death before planner anchor');
 let best=null,bestDeath=failure;
 const actions=[{name:'jump',add:1,remove:32,lengths:[2,5,20]},{name:'jump-right',add:128|2|1,remove:32|64,lengths:[8,24,48]},{name:'jump-left',add:64|2|1,remove:32|128,lengths:[8,24,48]},{name:'duck',add:32|2,remove:128|16|1,lengths:[8,24,48]},{name:'brake',add:2,remove:128|64,lengths:[16,32]},{name:'aim-up',add:16|2,remove:32,lengths:[16,32]},{name:'turn-left',add:64|2,remove:128,lengths:[12,24,48]}];
 for(let start=Math.max(checkpoint.frame,failure-180);start<failure;start+=12)for(const action of actions)for(const length of action.lengths)for(const mode of ['insert','override']){
  const edit={start,length,add:action.add,remove:action.remove,name:action.name,mode};checkpoint.restore();let died=null,cleared=false;
  for(let f=checkpoint.frame;f<Math.min(6500,failure+900);f++){step(n,f,edit);if(n.cpu.mem[0x50]===1){cleared=true;break;}if(dead(n)){died=f;break;}}
  const survival=cleared?100000:(died??failure+900)-(mode==='insert'?length:0);
  if(survival>bestDeath){bestDeath=survival;best={...edit,survivesUntil:died,stage2:cleared};}
 }
 console.log(JSON.stringify({iteration,failure,best}));
 if(!best||bestDeath<failure+24){save();console.log('No useful local controller correction found; no completion claim');break;}
 if(best.mode==='insert'){const pads=frames[best.start].slice();pads[0]=(pads[0]|best.add)&~best.remove;frames.splice(best.start,0,...Array.from({length:best.length},()=>pads.slice()));}
 else for(let f=best.start;f<best.start+best.length;f++)frames[f][0]=(frames[f][0]|best.add)&~best.remove;
 edits.push(best);save();
}
