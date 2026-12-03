import fs from 'node:fs';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';

// Read the verified US ROM sound driver, never inject track codes or RAM.
const mode=process.argv[2]||'solo';
assert(['solo','coop'].includes(mode));
const root='output/music-hd';fs.mkdirSync(root,{recursive:true});
const asm=fs.readFileSync('references/nes-super-c/src/bank-c.asm','utf8');
const names=Object.fromEntries([...asm.matchAll(/; ([^\r\n]+)\r?\nsound_([0-9a-f]{2}):/g)].map(m=>[parseInt(m[2],16),m[1]]));
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});
n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));
const frames=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const events=[],tracks=new Map();let previous='',checks=0,sfxFrames=0,mixedFrames=0;
function observe(){const r=n.cpu.mem;return {stage:r[0x50]+1,game:r[0x18],level:r[0x38],pause:r[0x16c],slots:Array.from({length:6},(_,slot)=>({slot,code:r[0x10a+slot],effect:!!(r[0x116+slot]&1),flags:r[0x116+slot]}))};}
for(let f=0;f<frames.length;f++){
 for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[frames[f][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);
 n.frame();const state=observe(),bgm=[...new Set(state.slots.filter(s=>s.code>=0x28&&s.code<=0x36&&!s.effect).map(s=>s.code))];
 const sfx=state.slots.some(s=>s.code&&s.effect);if(sfx)sfxFrames++;if(sfx&&bgm.length)mixedFrames++;
 for(const code of bgm){let t=tracks.get(code);if(!t)tracks.set(code,t={code,hex:code.toString(16),name:names[code],first:f+1,last:f+1,frames:0,stages:new Set()});t.last=f+1;t.frames++;t.stages.add(state.stage);}
 const key=JSON.stringify([state.stage,state.game,state.level,state.pause,bgm]);if(key!==previous){events.push({frame:f+1,...state,bgm});previous=key;}
 if(f%2048===0){const before=JSON.stringify(n.toJSON());assert.deepEqual(observe(),state);assert.equal(before,JSON.stringify(n.toJSON()));checks++;}
}
const report={status:'PASS-read-only-event-capture',mode,frames:frames.length,checks,sfxFrames,mixedFrames,scope:'Original six sound slots observed once per frame during independent power-on full movie. Not audio separation, listening or HD music acceptance.',source:'bank-c.asm and ram.asm: SOUND_CODE $010a, SOUND_FLAGS $0116 bit0, PAUSE_STATE_01 $016c',tracks:[...tracks.values()].map(t=>({...t,stages:[...t.stages]})),events};
fs.writeFileSync(`${root}/native-events-${mode}.json`,JSON.stringify(report,null,2));console.log({...report,events:events.length});
