import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import jsnes from 'jsnes';import {encodePng} from './png-utils.mjs';
// Input-only validation. Does not load a savestate, write RAM or patch the ROM.
const file=process.argv[2];if(!file)throw Error('Usage: node scripts/replay-controller-movie.mjs input.fm2 [frame-limit] [lead-in]');
const lines=fs.readFileSync(file,'utf8').split(/\r?\n/),header={},records=[];
for(const line of lines){if(line.startsWith('|')){const [,command,p1,p2]=line.split('|');records.push({command:Number(command),pads:[p1,p2]});}else {const i=line.indexOf(' ');if(i>0)header[line.slice(0,i)]=line.slice(i+1);}}
assert.equal(header.version,'3');assert(!header.savestate,'Savestate-start movie is not accepted');assert(!Number(header.binary));assert(!Number(header.fourscore));assert(!Number(header.palFlag));
const romFile=process.argv[5]||'public/roms/superc.nes',rom=fs.readFileSync(romFile),n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom.toString('binary'));
const limit=Math.min(Number(process.argv[3]||records.length),records.length),lead=Number(process.argv[4]||0),events=[],stages=new Set(),cleared=new Set();let previous='',endingFrames=0,endingFirstFrame=null;const modes=new Set();
for(let f=0;f<lead;f++)n.frame();
for(let f=0;f<limit;f++){
 const record=records[f];assert.equal(record.command,0,'Unexpected reset/disk command');
 for(let player=1;player<=2;player++){const pad=record.pads[player-1];assert.equal(pad.length,8);for(let bit=0;bit<8;bit++){if(pad[bit]!=='.'&&pad[bit]!==' ')n.buttonDown(player,7-bit);else n.buttonUp(player,7-bit);}}
 n.frame();const r=n.cpu.mem,key=[r[0x18],r[0x50],r[0x38],r[0x1f]].join(':');
 if(r[0x18]===4&&r[0x1f]===0){if(r[0x38]===3){stages.add(r[0x50]+1);modes.add(r[0x20]+1);}if(r[0x38]===4)cleared.add(r[0x50]+1);if(r[0x38]===8&&r[0x51]===1){endingFrames++;endingFirstFrame??=f;}}
 if(key!==previous){events.push({frame:f+lead,game:r[0x18],stage:r[0x50]+1,level:r[0x38],demo:r[0x1f],players:r[0x20]+1,lives:r.slice(0x53,0x55)});previous=key;}
 if(f%6000===0)console.log(JSON.stringify({frame:f,stages:[...stages],routine:r[0x18],level:r[0x38],demo:r[0x1f],lives:r.slice(0x53,0x55)}));
}
const out='output/controller-validation';fs.mkdirSync(out,{recursive:true});const name=file.split(/[\\/]/).at(-1).replace(/\.fm2$/,'')+`-lead-${lead}`+(process.argv[5]?'-'+crypto.createHash('sha256').update(rom).digest('hex').slice(0,12):'');
const rgba=Buffer.alloc(256*240*4);n.ppu.buffer.forEach((v,i)=>{rgba[i*4]=v&255;rgba[i*4+1]=(v>>8)&255;rgba[i*4+2]=(v>>16)&255;rgba[i*4+3]=255;});fs.writeFileSync(`${out}/${name}.png`,encodePng(256,240,rgba));
const result={status:stages.size===8&&cleared.size===8&&endingFrames>=180?'PASS-CONTROLLER-PROGRESSION':stages.size<8?'FAIL-NOT-ALL-STAGES':'FAIL-NO-COMPLETE-ENDING',method:'Power-on + controller inputs only. Progression requires all eight playable stages, eight native clear routines, and 180 frames of native credits with GAME_COMPLETED. Does not certify artwork or both players survival.',file,romFile,inputSha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),romSha256:crypto.createHash('sha256').update(rom).digest('hex'),header,lead,frames:limit,stages:[...stages],cleared:[...cleared],modes:[...modes],endingFrames,endingFirstFrame,finalPosition:{x:n.cpu.mem[0x54c],y:n.cpu.mem[0x532],verticalScreen:n.cpu.mem[0x82]},events};
fs.writeFileSync(`${out}/${name}.json`,JSON.stringify(result,null,2));console.log(JSON.stringify({frames:limit,stages:[...stages],events:events.slice(-10)}));
