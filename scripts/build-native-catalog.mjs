import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
// Development-only: use the annotated disassembly as an index, but verify every
// byte against the project's ROM before exporting any presentation metadata.
const source=fs.readFileSync('references/nes-super-c/src/bank-6.asm','utf8');
const block=source.slice(source.indexOf('\nsprite_ptr_tbl_0:')+1,source.indexOf('\nlevel_1_run_tile_routines:'));
const labels={}, records=[], conditional=[];let offset=0, enabled=true;
for(const raw of block.split(/\r?\n/)) {
 const [part,comment='']=raw.split(';');const line=part.trim();
 if(line.startsWith('.ifdef ')){conditional.push({parent:enabled,condition:line.endsWith('Superc')});enabled=enabled&&conditional.at(-1).condition;continue;}
 if(line==='.else'){const c=conditional.at(-1);enabled=c.parent&&!c.condition;continue;}
 if(line==='.endif'){enabled=conditional.pop().parent;continue;}
 if(!enabled||!line)continue;
 if(line.endsWith(':')){labels[line.slice(0,-1)]=offset;continue;}
 const m=line.match(/^\.(byte|addr)\s+(.+)$/);assert(m,`Unsupported directive: ${line}`);
 for(const value of m[2].split(',')){records.push({offset,type:m[1],value:value.trim(),comment:comment.trim()});offset+=m[1]==='addr'?2:1;}
}
const rom=fs.readFileSync('public/roms/superc.nes');
const signature=Buffer.from([0xff,0x08,0xf8,0x59,0x00,0xf8,0xf8,0x59,0xc0,0x00,0x08,0xf8,0x7d]);
const hit=rom.indexOf(signature,16);assert(hit>=0&&rom.indexOf(signature,hit+1)===-1,'Sprite anchor must be unique');
const fileStart=hit-labels.sprite_00, cpuStart=0x8000+fileStart-(16+6*8192);
const expected=Buffer.alloc(offset);
for(const r of records){if(r.type==='byte'){assert(/^\$[\da-f]+$/i.test(r.value));expected[r.offset]=parseInt(r.value.slice(1),16);}else{assert(r.value in labels,r.value);expected.writeUInt16LE(cpuStart+labels[r.value],r.offset);}}
const differences=[];for(let i=0;i<offset;i++)if(rom[fileStart+i]!==expected[i])differences.push({offset:i,actual:rom[fileStart+i],expected:expected[i],record:records.find(r=>r.offset===i)});
const hex=n=>n.toString(16).padStart(2,'0'),signed=n=>n>127?n-256:n;
// The translated title changes the length of sprite B8. Locate the real player
// table independently; do not assume US addresses following the title still fit.
const actual=rom.subarray(fileStart,fileStart+8192);
const playerAnchor=expected.subarray(labels.player_sprite_00,labels.player_sprite_00+21);
const actualPlayer0=actual.indexOf(playerAnchor);assert(actualPlayer0>=0&&actual.indexOf(playerAnchor,actualPlayer0+1)<0);
const ptr=Buffer.alloc(4);ptr.writeUInt16LE(cpuStart+actualPlayer0,0);ptr.writeUInt16LE(cpuStart+actualPlayer0,2);
const actualPlayerTable=actual.indexOf(ptr);assert(actualPlayerTable>=0&&actual.indexOf(ptr,actualPlayerTable+1)<0);
function decodePlayer(index,bytes=expected,table=labels.player_sprite_ptr_tbl){let pos=bytes.readUInt16LE(table+index*2)-cpuStart,count=bytes[pos++];const tiles=[];assert(count<16);while(tiles.length<count){if(bytes[pos]===0x80)pos=bytes.readUInt16LE(pos+1)-cpuStart;tiles.push({x:signed(bytes[pos+3]),y:signed(bytes[pos]),tile:bytes[pos+1],attr:bytes[pos+2]});pos+=4;}return tiles;}
function decodeSprite(index,bytes=expected){let pos=bytes.readUInt16LE(index*2)-cpuStart;const count=bytes[pos++],tiles=[];if(count===255)return tiles;if(count>=128)return[{x:-4,y:-8,tile:((count<<1)|1)&255,attr:0,recoil:false}];let remaining=count,recoil=true;while(remaining>0){if(bytes[pos+remaining-1]===0x80){recoil=false;remaining--;continue;}const p=pos+remaining-4;tiles.push({x:signed(bytes[p+3]),y:signed(bytes[p]),tile:bytes[p+1],attr:bytes[p+2],recoil});remaining-=4;}assert.equal(remaining,0);return tiles;}
function entry(kind,index){const tiles=kind==='player'?decodePlayer(index,actual,actualPlayerTable):decodeSprite(index,actual);const reference=kind==='player'?decodePlayer(index):decodeSprite(index);const verified=JSON.stringify(tiles)===JSON.stringify(reference);if(kind==='player'||index<0xb8)assert(verified,`Gameplay sprite differs: ${kind} ${hex(index)}`);const x=Math.min(0,...tiles.map(t=>t.x)),y=Math.min(0,...tiles.map(t=>t.y));const maxX=Math.max(0,...tiles.map(t=>t.x+8)),maxY=Math.max(0,...tiles.map(t=>t.y+16));const table=kind==='player'?'player_sprite_ptr_tbl':index<128?'sprite_ptr_tbl_0':'sprite_ptr_tbl_1';const rec=records.find(r=>r.offset===labels[table]+(kind==='player'?index:index%128)*2);return{id:`${kind}-${hex(index)}`,compact:kind!=='player'&&actual[actual.readUInt16LE(index*2)-cpuStart]>=128,code:index,name:rec?.comment||rec?.value,referenceMatches:verified,tiles,bounds:{x,y,width:maxX-x,height:maxY-y},art:null};}
const catalog={version:1,romSha256:crypto.createHash('sha256').update(rom).digest('hex'),source:{url:'https://github.com/vermiceli/nes-super-c',commit:'be6ccce97a73ce1ea0d3ebace85e22fca01e4ed9',dataBytes:offset,fileOffset:fileStart,playerTableFileOffset:fileStart+actualPlayerTable,relocatedPlayerTable:actualPlayerTable-labels.player_sprite_ptr_tbl},players:Array.from({length:61},(_,i)=>entry('player',i+1)),sprites:Array.from({length:192},(_,i)=>entry('sprite',i+2))};
fs.mkdirSync('public/hdpack/native',{recursive:true});fs.writeFileSync('public/hdpack/native/catalog.json',JSON.stringify(catalog,null,2));
console.log(JSON.stringify({players:catalog.players.length,sprites:catalog.sprites.length,referenceMatches:[...catalog.players,...catalog.sprites].filter(x=>x.referenceMatches).length,modified:[...catalog.players,...catalog.sprites].filter(x=>!x.referenceMatches).map(x=>x.id),playerTableRelocation:catalog.source.relocatedPlayerTable}));
