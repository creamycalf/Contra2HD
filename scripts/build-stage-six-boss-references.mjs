import fs from 'node:fs';import {cropNativeBoss,renderNativeBoss,renderNativeParts} from './lib/boss-reference.mjs';
const dir='output/boss-references/stage-6';fs.mkdirSync(dir,{recursive:true});
const rom=fs.readFileSync('public/roms/superc.nes'),debug=fs.readFileSync('output/rom-audit/reference-build/restored.dbg','utf8');
function addr(name){const l=debug.split(/\r?\n/).find(l=>l.startsWith('sym\t')&&l.includes(`name="${name}"`)&&l.includes('val='));return 16+65536+parseInt(l.match(/val=0x([\da-f]+)/i)[1],16)-32768;}
function sig(tile,banks){const o=131088+banks[tile<128?0:1]*1024+(tile%128)*16;return Array.from({length:64},(_,i)=>((rom[o+(i>>3)]>>(7-i%8))&1)|(((rom[o+(i>>3)+8]>>(7-i%8))&1)<<1)).join('');}
const pointer=addr('suspicious_face_bg_ptr_tbl');
function write(native,f){let p=16+65536+rom.readUInt16LE(pointer+f*2)-32768,mode=rom[p++];while(rom[p]!==254){if(rom[p]<32){mode=rom[p++];continue;}const a=rom[p++]*256+rom[p++],count=rom[p++],off=a-8192;if(![3,6].includes(mode))throw Error('Unsupported native graphics mode '+mode);for(let i=0;i<count;i++){const value=mode===3?rom[p]:rom[p++];if(off+i<960)native.tile[off+i]=value;else if(off+i>=960&&off+i<1024){const ai=off+i-960,tx=(ai%8)*4,ty=Math.floor(ai/8)*4;for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++)if(ty+dy<30)native.attrib[(ty+dy)*32+tx+dx]=((value>>((dy>>1)*4+(dx>>1)*2))&3)*4;}}if(mode===3)p++;}}
function pattern(c,native,x,y,cols,rows){const indices=[],palettes=[];for(let yy=0;yy<rows;yy++)for(let xx=0;xx<cols;xx++){const i=(y+yy)*32+x+xx;indices.push(native.tile[i]);palettes.push(c.palette.slice(native.attrib[i],native.attrib[i]+4));}return {columns:cols,rows,indices,palettes,signatures:indices.map(t=>sig(t,c.ram.slice(0x7f0,0x7f2)))};}
const face=JSON.parse(fs.readFileSync('output/stage-6-movie/frame-59400.json')),native=structuredClone(face.nametables[0]),faces=[];
for(const f of [0,1,2,3,4]){write(native,f);if(f===3)continue;const p={...pattern(face,native,6,0,20,8),frame:faces.length,nativeAnimation:f};faces.push(p);renderNativeBoss(`${dir}/face-${p.frame}.png`,p);}
const jagger=JSON.parse(fs.readFileSync('output/stage-6-movie/frame-60900.json')),jn=structuredClone(jagger.nametables[0]),jaggers=[];
for(const f of [6,7]){write(jn,f);const p={...pattern(jagger,jn,9,0,14,14),frame:jaggers.length,nativeAnimation:f};jaggers.push(p);renderNativeBoss(`${dir}/jagger-${p.frame}.png`,p);}
fs.writeFileSync(`${dir}/frames.json`,JSON.stringify({stage:6,face:{enemyType:100,frames:faces},jagger:{enemyType:101,frames:jaggers}},null,2));console.log({face:faces.length,jagger:jaggers.length});

const eyes=[];for(let f=0;f<3;f++){let p=addr('jagger_froid_eyes_0'+f),mode=rom[p++];while(rom[p]!==255){const a=rom[p++]*256+rom[p++]-8192,count=rom[p++];for(let i=0;i<count;i++)jn.tile[a+i]=rom[p++];}for(let side=0;side<2;side++)eyes.push({...pattern(jagger,jn,13+side*4,5,2,2),kind:side?'right-eye':'left-eye',cell:f*2+side,frame:f});}
renderNativeParts(dir+'/eyes.png',eyes,2,3,384);fs.writeFileSync(dir+'/eyes.json',JSON.stringify(eyes,null,2));
