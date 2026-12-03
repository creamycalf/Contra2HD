import fs from 'node:fs';
import {cropNativeBoss,renderNativeBoss} from './lib/boss-reference.mjs';
const dir='output/boss-references/stage-5';fs.mkdirSync(dir,{recursive:true});
const source=JSON.parse(fs.readFileSync('output/stage-5-movie/frame-54300.json')),base=cropNativeBoss(source,69,87,16,9);
const rom=fs.readFileSync('public/roms/superc.nes'),debug=fs.readFileSync('output/rom-audit/reference-build/restored.dbg','utf8');
function addr(name){const l=debug.split(/\r?\n/).find(l=>l.startsWith('sym\t')&&l.includes(`name="${name}"`)&&l.includes('val='));return 16+65536+parseInt(l.match(/val=0x([\da-f]+)/i)[1],16)-32768;}
function signature(tile){const o=131088+(tile<128?90:6)*1024+(tile%128)*16;return Array.from({length:64},(_,i)=>((rom[o+(i>>3)]>>(7-i%8))&1)|(((rom[o+(i>>3)+8]>>(7-i%8))&1)<<1)).join('');}
const ptr=addr('krypto_crustacean_bg_tiles_ptr_tbl'),indices=[...base.indices],frames=[],keys=new Set();
for(let cycle=0;cycle<2;cycle++)for(let f=0;f<8;f++){
 let p=16+65536+rom.readUInt16LE(ptr+f*2)-32768;if(rom[p++]!==7)throw Error('Expected native column graphics mode');
 while(rom[p]!==255){const address=rom[p++]*256+rom[p++],count=rom[p++],start=address-0x2188,x=start%32,y=Math.floor(start/32);for(let i=0;i<count;i++){const tile=rom[p++];if(x<0||x>=16||y+i<0||y+i>=9)throw Error('Native boss update outside body');indices[(y+i)*16+x]=tile;}}
 if(!cycle)continue;const key=indices.join(',');if(keys.has(key))continue;keys.add(key);
 const frame={...base,frame:frames.length,nativeAnimation:f,indices:[...indices],signatures:indices.map(signature)};renderNativeBoss(`${dir}/krypto-${frame.frame}.png`,frame);frames.push(frame);
}
fs.writeFileSync(`${dir}/frames.json`,JSON.stringify({stage:5,enemyType:89,chrBanks:[90,6],frames},null,2));console.log({frames:frames.length,animations:frames.map(f=>f.nativeAnimation)});
