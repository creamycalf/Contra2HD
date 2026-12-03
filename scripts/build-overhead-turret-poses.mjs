import fs from 'node:fs';import assert from 'node:assert/strict';import {encodePng} from './png-utils.mjs';
const root='output/whole-map-redesign/overhead-turret',observed=JSON.parse(fs.readFileSync(`${root}/native-variants.json`)),base=observed.variants[0],level=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).levels[1],rom=fs.readFileSync('public/roms/superc.nes'),chrStart=16+rom[4]*16384;
function signature(offset){let s='';for(let y=0;y<8;y++)for(let x=7;x>=0;x--)s+=((rom[offset+y]>>x)&1)|(((rom[offset+8+y]>>x)&1)<<1);return s;}
const bankMap={};for(const group of [0,1,2,3]){const known=new Map();for(const v of observed.variants)v.indices.forEach((id,i)=>{if(Math.floor(id/64)===group)known.set(id%64,v.signatures[i]);});if(!known.size)continue;const candidates=[];for(let bank=0;chrStart+(bank+1)*1024<=rom.length;bank++)if([...known].every(([id,s])=>signature(chrStart+bank*1024+id*16)===s))candidates.push(bank);assert.equal(candidates.length,1,`CHR quarter ${group}: ${candidates}`);bankMap[group]=candidates[0];}
const modules=[0x97,0x96,0xd4,0x93,0x92,0x98],names=['right','down-right','down','down-left','left','destroyed'],frames=[];
for(let id=0;id<modules.length;id++){
 const indices=base.indices.slice(),signatures=base.signatures.slice();for(let y=0;y<4;y++)for(let x=0;x<4;x++){const i=(y+1)*8+x+2,chr=level.modules[modules[id]].chrTiles[y*4+x];indices[i]=chr;signatures[i]=signature(chrStart+bankMap[Math.floor(chr/64)]*1024+chr%64*16);}
 const seen=observed.variants.find(v=>v.signatures.join('/')===signatures.join('/'));// Native-reference rendering only, no HD image editing.
 const rgba=Buffer.alloc(64*64*4);for(let i=0;i<64;i++)for(let y=0;y<8;y++)for(let x=0;x<8;x++){const value=Number(signatures[i][y*8+x]),color=base.palettes[i][value],j=((Math.floor(i/8)*8+y)*64+i%8*8+x)*4;rgba[j]=color&255;rgba[j+1]=color>>8&255;rgba[j+2]=color>>16&255;rgba[j+3]=value?255:0;}
 fs.writeFileSync(`${root}/pose-${id}.png`,encodePng(64,64,rgba));frames.push({id,name:names[id],module:modules[id],columns:8,rows:8,indices,signatures,palettes:base.palettes,observed:seen?{mode:seen.mode,frame:seen.frame}:null,reference:`pose-${id}.png`});
}
for(const v of observed.variants)assert(frames.some(f=>f.signatures.join('/')===v.signatures.join('/')),'Observed original pose must equal ROM reconstruction');
const sheet=Buffer.alloc(768*512*4);for(const f of frames)for(let y=0;y<64;y++)for(let x=0;x<64;x++){
 const i=Math.floor(y/8)*8+Math.floor(x/8),value=Number(f.signatures[i][y%8*8+x%8]),color=f.palettes[i][value];for(let yy=0;yy<4;yy++)for(let xx=0;xx<4;xx++){const j=((Math.floor(f.id/3)*256+y*4+yy)*768+f.id%3*256+x*4+xx)*4;sheet[j]=color&255;sheet[j+1]=color>>8&255;sheet[j+2]=color>>16&255;sheet[j+3]=value?255:0;}
}fs.writeFileSync(`${root}/native-six-poses.png`,encodePng(768,512,sheet));
fs.writeFileSync(`${root}/all-poses.json`,JSON.stringify({scope:'Original bank-a enemy $5b pose module table. Complete base captured from power-on; changed 32x32 head decoded from bundled ROM CHR. All four observed full poses match reconstructed patterns exactly; right/down-right still require live action validation.',bankMap,frames},null,2));console.log({bankMap,poses:frames.map(f=>({name:f.name,observed:f.observed}))});

