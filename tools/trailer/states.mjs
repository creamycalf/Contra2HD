// node tools/trailer/states.mjs <outDir> : replay the recorded clear from power-on and save a state every 300 frames of play.
import fs from 'node:fs';import {createRequire} from 'node:module';
const {NES}=createRequire(import.meta.url)('jsnes');const OUT=process.argv[2];
const nes=new NES({onFrame(){},onAudioSample(){}});nes.loadROM(fs.readFileSync('public/roms/superc.nes').toString('latin1'));
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(s=>s.startsWith('|')).map(l=>[...l.split('|')[2]].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0));
const r=()=>nes.cpu.mem;let last=-1;
for(let f=0;f<89000;f++){
 if(r()[0x18]===4&&f%300===0)fs.writeFileSync(`${OUT}/f${f}.json`,JSON.stringify({f,stage:r()[0x50]+1,state:nes.toJSON()}));
 for(let b=0;b<8;b++)nes[frames[f]&(1<<b)?'buttonDown':'buttonUp'](1,b);nes.frame();
 if(r()[0x50]!==last){last=r()[0x50];console.log('stage',last+1,f+1);}
}
