import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const rom=fs.readFileSync('public/roms/superc.nes'),catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json')),matches=JSON.parse(fs.readFileSync('output/native-reference/library-chr-matches.json'));
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const groups=[{id:'mechanized',codes:range(0x4b,0x58)},{id:'support',codes:[0x39,0x3a,...range(0x59,0x65)]},{id:'winged',codes:range(0x66,0x6e)},{id:'cavern',codes:range(0x6f,0x77)},{id:'aliens',codes:range(0x78,0x87)},{id:'serpent-manooki',codes:range(0x88,0x93)},{id:'toxins-spider',codes:range(0x94,0xa0)},{id:'reactors',codes:range(0xa1,0xab)},{id:'rubble-turrets',codes:range(0xac,0xb7)}];
const root='output/verified-enemy-references';fs.mkdirSync(root,{recursive:true});const pages=[];
for(const group of groups){
 const rgba=Buffer.alloc(1024*1024*4),frames=[],omitted=[];
 for(const code of group.codes){
  const match=matches.sprites.find(s=>s.code===code);if(!match?.banks){omitted.push(code);continue;}
  const sprite=catalog.sprites.find(s=>s.code===code),b=match.nativeBounds,pixels=Buffer.alloc(b.width*b.height*4);
  for(const t of [...sprite.tiles].reverse()){
   const top=(t.tile&1)?256+t.tile-1:t.tile,bank=match.banks[Math.floor(top/64)];
   for(let y=0;y<16;y++)for(let x=0;x<8;x++){
    const sy=t.attr&128?15-y:y,sx=t.attr&64?7-x:x,offset=131088+bank*1024+(top%64+(sy>>3))*16,row=sy%8,v=((rom[offset+row]>>(7-sx))&1)|(((rom[offset+row+8]>>(7-sx))&1)<<1);if(!v)continue;
    const xx=t.x+x-b.x,yy=t.y+y+1-b.y;if(xx<0||yy<0||xx>=b.width||yy>=b.height)throw Error('Tight native bounds mismatch');
    const color=match.colors[v].split(',').map(Number),i=(yy*b.width+xx)*4;for(let c=0;c<4;c++)pixels[i+c]=color[c];
   }
  }
  const cell=frames.length,zoom=Math.min(224/b.width,224/b.height),w=Math.round(b.width*zoom),h=Math.round(b.height*zoom),ox=cell%4*256+Math.floor((256-w)/2),oy=Math.floor(cell/4)*256+Math.floor((256-h)/2);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const source=(Math.min(b.height-1,Math.floor(y/zoom))*b.width+Math.min(b.width-1,Math.floor(x/zoom)))*4,dest=((oy+y)*1024+ox+x)*4;pixels.copy(rgba,dest,source,source+4);}
  frames.push({...match,cell,recoil:sprite.tiles.every(t=>t.recoil)});
 }
 fs.writeFileSync(`${root}/${group.id}.png`,encodePng(1024,1024,rgba));const page={id:group.id,columns:4,rows:4,frames,omitted};fs.writeFileSync(`${root}/${group.id}.json`,JSON.stringify(page,null,2));pages.push(page);
}
fs.writeFileSync(`${root}/manifest.json`,JSON.stringify({romSha256:matches.romSha256,method:'Native canonical frames reconstructed from local CHR banks with exact independently extracted reference matches. Not live coverage.',pages},null,2));console.log(pages.map(p=>({id:p.id,frames:p.frames.length,omitted:p.omitted})));
