import fs from 'node:fs';import jsnes from 'jsnes';import {machineCheckpoint} from './lib/machine-checkpoint.mjs';import crypto from 'node:crypto';import {encodePng} from './png-utils.mjs';
// Offline controller planning. Only the exported power-on input replay can be
// used as acceptance evidence; no memory or ROM modifications are made.
const input=process.argv[2]||'output/controller-validation/adapted-stage-1.fm2',prefix=Number(process.argv[3]||4400),steps=Number(process.argv[4]||200),lines=fs.readFileSync(input,'utf8').split(/\r?\n/),rom=fs.readFileSync('public/roms/superc.nes');
const frames=lines.filter(s=>s.startsWith('|')).map(line=>line.split('|').slice(2,4).map(pad=>[...pad].reduce((mask,c,i)=>mask|((c!=='.'&&c!==' ')?1<<(7-i):0),0))).slice(0,prefix);
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom.toString('binary'));
const coop=process.argv[5]==='coop';let replayingPrefix=true;
// Diagnostic odometer is part of the checkpoint graph, never emulated RAM.
n.routeTravel={x:0};
function step(pads){if(coop&&!replayingPrefix){pads[1]=pads[0];const r=n.cpu.mem;if(r[0xa1]===2){const dx=r[0x54c]-r[0x54d],dy=r[0x532]-r[0x533];if(r[0x5d]){if(Math.abs(dx)>12||Math.abs(dy)>16)pads[1]=2|(Math.abs(dx)>12?(dx>0?128:64):0)|(Math.abs(dy)>16?(dy>0?32:16):0);}else if(r[0x50]===7){if(Math.abs(dx)>8)pads[1]=(pads[1]&~192)|(dx>0?128:64);if(dy< -24&&r[0xaf]===0)pads[1]|=1;}}}for(let p=1;p<=2;p++)for(let bit=0;bit<8;bit++)n[pads[p-1]&(1<<bit)?'buttonDown':'buttonUp'](p,bit);n.frame();if(n.cpu.mem[0x50]===7)n.routeTravel.x+=n.cpu.mem[0x62];}
const playerDead=p=>n.cpu.mem[0xca+p]!==0||(n.cpu.mem[0xa0+p]>=3&&n.cpu.mem[0xa0+p]<=5);
const dead=()=>playerDead(0)||(coop&&playerDead(1));
for(const f of frames)step(f);
replayingPrefix=false;
const targetStage=n.cpu.mem[0x50];
const output=`output/controller-validation/planned-${coop?'coop-':''}route.fm2`,log=[];
const visits=new Map(),positionKey=s=>`${s.stage}:${Math.floor(s.x/24)}:${Math.floor(s.y/24)}`;
function snapshot(){const r=n.cpu.mem,stomp=Array.from({length:14},(_,i)=>i).find(i=>r[0x6d8+i]===0x49&&r[0x668+i]>=3),overhead=r[0x5d]!==0,boss=overhead?r[0x61]===2:[0x21,0x43,0x47,0x4b,0x4e,0x51,0x59,0x64,0x65,0x6d].some(type=>Array.from({length:14},(_,i)=>i).some(i=>r[0x6d8+i]===type&&r[0x668+i]>=([0x43,0x47].includes(type)?2:3)&&(type===0x51||r[0x676+i]<128)));return {stage:r[0x50],routine:r[0x38],overhead,boss,vertical:r[0x61]!==0,scrollDirection:r[0x77],lives:r[0x53],playerX:r[0x54c],playerY:r[0x532],x:r[0x50]===7?n.routeTravel.x+r[0x54c]:r[0x63]*256+r[0xfd]+r[0x54c],y:r[0x82]*240+r[0xfc]+r[0x532],screen:r[0x63],yscreen:r[0x82],hp:Array.from({length:14},(_,i)=>({slot:i,type:r[0x6d8+i],state:r[0x668+i],hp:r[0x676+i]>=128&&[0x51,0x52].includes(r[0x6d8+i])?r[(r[0x6d8+i]===0x51?0x756:0x748)+i]:r[0x676+i],x:r[0x53c+i],y:r[0x522+i]})).filter(e=>e.state&&e.type>=0x20&&e.hp<128),alive:!dead()};}
function save(){const header=lines.filter(l=>l&&!l.startsWith('|')&&!l.startsWith('comment '));header.push('comment Offline controller route search; validate from power-on independently');const names='RLDUTSBA';fs.writeFileSync(output,header.join('\n')+'\n'+frames.map(pads=>'|0|'+pads.map(mask=>[...names].map((c,i)=>mask&(1<<(7-i))?c:'.').join('')).join('|')+'||').join('\n')+'\n');fs.writeFileSync(output+'.json',JSON.stringify({input,prefix,romSha256:crypto.createHash('sha256').update(rom).digest('hex'),log,scope:'Controller planning only, not accepted full-game evidence.'},null,2));const rgba=Buffer.alloc(61440*4);n.ppu.buffer.forEach((v,i)=>{rgba[i*4]=v&255;rgba[i*4+1]=v>>8&255;rgba[i*4+2]=v>>16&255;rgba[i*4+3]=255;});fs.writeFileSync(output+'.png',encodePng(256,240,rgba));}
const actions=[{name:'right',mask:128},{name:'right-up',mask:128|16},{name:'right-jump',mask:128|1},{name:'jump',mask:1},{name:'jump-left',mask:64|1},{name:'left',mask:64},{name:'down-left',mask:32|64},{name:'down-right',mask:32|128},{name:'duck',mask:32},{name:'up',mask:16},{name:'stand',mask:0},{name:'left-up',mask:64|16},{name:'jump-up',mask:16|1},{name:'jump-up-right',mask:128|16|1},{name:'jump-up-left',mask:64|16|1}];
actions.push({name:'drop',mask:32|1},{name:'drop-right',mask:32|128|1},{name:'drop-left',mask:32|64|1});
for(const a of [...actions].filter(a=>!(a.mask&1)&&a.mask))actions.push({...a,name:'aim-'+a.name,aimOnly:true});
for(const dir of [0,64,128])actions.push({name:`jump-then-fire-down-${dir}`,mask:dir|1,downAfter:6});
const landingActions=[40,64,88].flatMap(duration=>[64,128].map(dir=>({name:`land-${dir===64?'left':'right'}-${duration}`,mask:dir|1,duration})));
function mask(action,f){if(action.downAfter!==undefined)return (action.mask&192)|(f<action.downAfter?1:32)|(f%12<9?2:0);const stop=action.aimOnly&&f>0||action.duration&&f>=action.duration;return ((stop?0:action.mask)&~1)|(action.mask&1&&(action.duration?f<8:f%40<8)?1:0)|(f%12<9?2:0);}
function planCliffSequence(base){
 const eggBase=n.cpu.mem.slice(0x400,0x500);
 const eggDamage=()=>{if(base.stage!==6||n.cpu.mem[0x82]!==base.yscreen)return 0;let damage=0;for(let i=0;i<128;i++)for(const shift of [0,4])if(((eggBase[i]>>shift)&15)===3){const current=(n.cpu.mem[0x400+i]>>shift)&15;damage+=current===0?3:Math.max(0,((eggBase[i+128]>>shift)&15)-((n.cpu.mem[0x480+i]>>shift)&15));}return damage;};
 const preciseGaps=base.stage===7&&(coop||base.screen>=9);
 const beamStep=preciseGaps?16:base.stage===7&&base.screen>=7&&base.screen<=11?48:24;
 const restoreRoot=machineCheckpoint(n),choices=actions.filter(a=>!a.aimOnly&&(!preciseGaps||['right','right-jump','left','jump-left','jump','stand','duck','right-up','jump-up-right','up'].includes(a.name))),cell=s=>`${Math.floor(s.x/12)}:${Math.floor(s.y/12)}:${n.cpu.mem[0xae]}`;
 let beam=[{restore:restoreRoot,first:null,sequence:[],score:0}],winner=null;
 for(let depth=0;depth<(preciseGaps?12:base.stage===7&&base.screen>=9&&base.screen<=11?7:5);depth++){
  const candidates=[];
  for(const node of beam)for(const action of choices){node.restore();let failed=false;for(let f=0;f<beamStep;f++){step([mask(action,f),0]);if(dead()){failed=true;break;}}if(failed)continue;
   const s=snapshot(),travel=base.vertical?(base.scrollDirection===1?s.y-base.y:base.y-s.y)*2:(s.x-base.x)*2+(base.y-s.y)*0.22,damage=base.hp.reduce((sum,e)=>sum+(base.stage===7&&e.type!==0x2a?0:Math.max(0,e.hp-(s.hp.find(c=>c.slot===e.slot&&c.type===e.type)?.hp??0))),0);
   const clearedStomper=base.stage===7&&base.hp.some(e=>e.type===0x49)&&!s.hp.some(e=>e.type===0x49);
   const score=(clearedStomper?2000:0)+travel+damage*12+eggDamage()*90+(n.cpu.mem[0xae]===0?18:0)-(s.playerY>200?(s.playerY-200)*5:0)-(visits.get(positionKey(s))||0)*5+(s.routine===4||s.stage!==base.stage?100000:0);
   candidates.push({restore:machineCheckpoint(n),first:node.first||action,sequence:[...node.sequence,action],score,key:cell(s)});
  }
  candidates.sort((a,b)=>b.score-a.score);const distinct=new Set();beam=[];for(const node of candidates){if(distinct.has(node.key))continue;distinct.add(node.key);beam.push(node);if(beam.length===(preciseGaps?10:5))break;}
  if(!beam.length)break;winner=beam[0];
 }
 restoreRoot();return winner?{sequence:coop&&preciseGaps&&base.screen<9?winner.sequence.slice(0,6):winner.sequence,step:beamStep}:undefined;
}
for(let decision=0;decision<steps;decision++){
 if(dead()){
  let wait=0;while((n.cpu.mem[0xa0]!==2||(coop&&n.cpu.mem[0xa1]!==2))&&wait++<400&&n.cpu.mem[0x38]<5){const pads=[2,0];frames.push(pads);step(pads);}
  log.push({frame:frames.length,event:'native-death-respawn',lives:n.cpu.mem[0x53]});save();
  if(n.cpu.mem[0xa0]!==2||(coop&&n.cpu.mem[0xa1]!==2)){console.log(JSON.stringify({status:'NATIVE-GAME-OVER',frame:frames.length}));break;}
 }
 const base=snapshot();if(base.stage!==targetStage||base.routine===4){save();console.log(JSON.stringify({status:'STAGE-EXIT-OBSERVED',frame:frames.length,state:base}));break;}
 visits.set(positionKey(base),(visits.get(positionKey(base))||0)+1);
 if((([4,6].includes(base.stage)&&base.vertical)||base.stage===7)&&!base.boss){const plan=planCliffSequence(base);if(plan){const sequence=plan.sequence;for(const action of sequence){for(let f=0;f<plan.step;f++){const pads=[mask(action,f),0];frames.push(pads);step(pads);if(dead())break;}if(dead()||n.cpu.mem[0x38]===4||n.cpu.mem[0x50]!==targetStage)break;}log.push({frame:frames.length,action:sequence.map(a=>a.name).join(','),planner:'five-step-beam-sequence',state:snapshot()});if(decision%5===0){save();console.log(JSON.stringify(log.at(-1)));}continue;}}
 const restore=machineCheckpoint(n);let best=null;const horizon=base.stage===6&&base.boss?360:150;
 for(const action of base.overhead?actions.filter(a=>!(a.mask&1)):base.vertical&&!base.boss?[...actions,...landingActions]:actions){
  restore();let maximum=-Infinity,score=-Infinity,died=false,deathAt=null,earlyVisits=0;
  for(let f=0;f<horizon;f++){
   step([mask(action,f),0]);if(dead()){died=true;deathAt=f;break;}const s=snapshot();
   const hpDamage=base.hp.reduce((sum,e)=>{const current=s.hp.find(c=>c.slot===e.slot&&c.type===e.type);return sum+(base.stage===6&&base.boss&&![0x51,0x52].includes(e.type)?0:base.overhead&&![0x2e,0x69,0x6a,0x64,0x65,0x66].includes(e.type)?0:Math.max(0,e.hp-(current?.hp??0)));},0);
   const tank=base.overhead?base.hp.find(e=>[0x2e,0x64,0x65].includes(e.type)):null;
   const tankDistance=q=>Math.abs(q.playerX-tank.x)+Math.abs(q.playerY-Math.min(210,tank.y+64));
   const travel=tank?(tankDistance(base)-tankDistance(s))*3:base.overhead||base.vertical?((base.scrollDirection===1&&!base.overhead)?s.y-base.y:base.y-s.y)*2+(Math.abs(base.playerX-128)-Math.abs(s.playerX-128))*0.15:(s.x-base.x)*2+(base.y-s.y)*0.22;
   const templeAim=base.stage===6&&base.boss?(Math.abs(base.playerX-128)-Math.abs(s.playerX-128))*3:0;
   const recenter=base.stage===2&&base.screen===14&&!base.boss?(Math.abs(base.playerX-128)-Math.abs(s.playerX-128))*4:0;
   if(f===47&&base.vertical&&!base.overhead&&!base.boss)earlyVisits=visits.get(positionKey(s))||0;
   const repetition=base.vertical&&!base.overhead&&!base.boss?(visits.get(positionKey(s))||0)*35:0;
   score=(base.boss?(base.stage===5&&tank?travel*0.3:0):travel)+templeAim+recenter-repetition+hpDamage*(base.boss||tank?100:base.stage===7?0:12)+(s.routine===4||s.stage!==base.stage?100000:0);maximum=Math.max(maximum,score);
  }
  if(died&&deathAt<Math.max(48,action.duration||0))score-=20000;else if(died)score=maximum-(horizon-deathAt)*1.2;else score=score*0.8+maximum*0.2;
  score-=earlyVisits*120;
  if(!best||score>best.score)best={action,score,died:died&&deathAt<48};
 }
 restore();
 const nearbyEnemy=base.hp.some(e=>Math.abs(e.x-base.playerX)+Math.abs(e.y-base.playerY)<100);
 const execute=best.action.duration|| (base.stage===3&&base.vertical&&!base.overhead&&!base.boss&&!nearbyEnemy&&(best.action.mask&1)?48:24);
 for(let f=0;f<execute;f++){const pads=[mask(best.action,f),0];frames.push(pads);step(pads);if(dead())break;}
 const state=snapshot();log.push({frame:frames.length,action:best.action.name,score:best.score,state});if(decision%5===0){save();console.log(JSON.stringify(log.at(-1)));}
}
save();






