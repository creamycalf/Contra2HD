import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import jsnes from 'jsnes';
const file=process.argv[2]||'public/roms/superc.nes',rom=fs.readFileSync(file),records=[],seen=new Set();
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom.toString('binary'));let frame=0;
const write=n.cpu.write;
n.cpu.write=function(address,value){
 if((address===0x53||address===0x54)&&value===255){
  const pc=this.REG_PC,key=`${address}:${pc}`;
  if(!seen.has(key)){seen.add(key);const sequence=Buffer.from(this.mem.slice(pc-3,pc+1));const locations=[];for(let i=16;(i=rom.indexOf(sequence,i))>=0;i++)locations.push(i);
   records.push({frame,address,value,pc,instructionBytes:[...sequence],romOffsets:locations});}
 }
 return write.call(this,address,value);
};
for(;frame<1500;frame++){
 if(frame===600||frame===790)n.buttonDown(1,3);if(frame===610||frame===800)n.buttonUp(1,3);n.frame();
}
const hash=crypto.createHash('sha256').update(rom).digest('hex'),declaredSize=16+rom[4]*16384+rom[5]*8192+((rom[6]&4)?512:0);
const tail=rom.subarray(declaredSize),tailOnlyWhitespace=[...tail].every(b=>b===32||b===13||b===10);
const result={file,sha256:hash,actualSize:rom.length,declaredSize,trailingBytes:tail.length,tailOnlyWhitespace,method:'Fresh emulator power-on, original menu START buttons only; CPU writes observed without modifying values or RAM',frames:frame,infiniteLivesWrites:records,finalLives:n.cpu.mem.slice(0x53,0x55),status:records.length?'MODIFIED-RULES-CONFIRMED':'NO-255-LIFE-WRITE-IN-SAMPLE',limitation:'No observed write is not proof that every other rule is original. Does not establish the cause of movie desynchronization.'};
const prgSha1=crypto.createHash('sha1').update(rom.subarray(16,131088)).digest('hex');result.prgSha1=prgSha1;
if(prgSha1==='2653456c91031dfa73a50cab3835068a7bface8d')assert.equal(records.length,0);
fs.mkdirSync('output/rom-audit',{recursive:true});fs.writeFileSync(`output/rom-audit/behavior-${hash.slice(0,12)}.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
