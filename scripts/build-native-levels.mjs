import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const rom=fs.readFileSync('public/roms/superc.nes'),banks=[4,0,6,6,8,8,10,10];
const names=['Fort Firestorm','First Base','Jungle','Inner Base','The Cliff','Entry to HQ','Headquarters','The Final Stage'];
const levels=[];
for(let stage=0;stage<8;stage++){
 const state=JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage+1}.state.json`,'utf8')),r=state.cpu.mem;
 assert.equal(r[0x50],stage);assert.equal(r[0x38],3);
 const word=address=>r[address]|r[address+1]<<8;
 const offset=address=>{assert(address>=0x8000&&address<0xc000,`Level pointer outside graphic banks: ${address}`);return 16+banks[stage]*8192+address-0x8000;};
 const width=r[0x89],height=r[0x88],layoutAddress=word(0x30),screenAddress=word(0x32),tileAddress=word(0x34),paletteAddress=word(0x36);
 assert(width>0&&width<=32&&height>0&&height<=32);
 assert.equal(rom[offset(layoutAddress-2)],width);assert.equal(rom[offset(layoutAddress-1)],height);
 const layout=[...rom.subarray(offset(layoutAddress),offset(layoutAddress)+width*height)],screenCount=Math.max(...layout)+1;
 const screens=Array.from({length:screenCount},(_,id)=>{const pointer=rom.readUInt16LE(offset(screenAddress)+id*2);if(pointer<0x8000||pointer>=0xc000)return{id,tiles:null,status:'undefined-native-layout-entry'};const start=offset(pointer);return{id,tiles:[...rom.subarray(start,start+64)],status:'decoded'};});
 const tileCount=(paletteAddress-tileAddress)/16;assert(Number.isInteger(tileCount)&&tileCount>0&&tileCount<=256,`Invalid supertile count: stage ${stage+1}: ${tileCount}`);
 const modules=Array.from({length:tileCount},(_,id)=>{const start=offset(tileAddress)+id*16;return{id,chrTiles:[...rom.subarray(start,start+16)],palette:rom[offset(paletteAddress)+id],art:null};});
 assert(screens.every(s=>s.tiles===null||s.tiles.every(t=>t<tileCount)),`Stage ${stage+1} screen contains invalid module`);
 levels.push({stage:stage+1,name:names[stage],view:r[0x5d]?'overhead':'side',width,height,logicalScreenSize:256,moduleSize:32,source:{bank:banks[stage],layoutAddress,screenAddress,tileAddress,paletteAddress},layout,screens,modules,status:'native-layout-only-HD-art-pending',dynamicVariants:'Must capture CHR bank swaps, palette changes and native background enemy updates separately'});
}
const result={version:1,romSha256:crypto.createHash('sha256').update(rom).digest('hex'),source:'Bundled ROM and original level-init state fixtures; bank mapping checked against annotated source',levels};
fs.writeFileSync('public/hdpack/native/levels.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(levels.map(l=>({stage:l.stage,view:l.view,dimensions:[l.width,l.height],screens:l.screens.length,modules:l.modules.length}))));
