import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json','utf8')),snapshots=JSON.parse(fs.readFileSync('output/native-reference/chr-snapshots.json','utf8'));
const groups=[{id:'soldiers-side',codes:[...Array.from({length:14},(_,i)=>27+i),55,56],stage:0},{id:'soldiers-overhead',codes:Array.from({length:16},(_,i)=>59+i),stage:1}];
const manifest=[];
for(const group of groups){const scale=4,cell=64,w=1024,rgba=Buffer.alloc(w*w*4),frames=[];
 for(let cellIndex=0;cellIndex<group.codes.length;cellIndex++){const code=group.codes[cellIndex],sprite=catalog.sprites.find(s=>s.code===code),bank=snapshots[code>=55&&code<=57?2:group.stage],native=Buffer.alloc(64*64*4);
  for(const t of [...sprite.tiles].reverse()){const top=(t.tile&1)?t.tile-1+256:t.tile;for(let py=0;py<16;py++)for(let px=0;px<8;px++){const sy=t.attr&128?15-py:py,sx=t.attr&64?7-px:px,v=bank.tiles[top+(sy>=8?1:0)][(sy%8)*8+sx];if(!v)continue;const x=32+t.x+px,y=33+t.y+py;if(x<0||x>=64||y<0||y>=64)continue;const color=bank.palette[((t.attr|3)&3)*4+v],i=(y*64+x)*4;native[i]=color&255;native[i+1]=(color>>8)&255;native[i+2]=(color>>16)&255;native[i+3]=255;}}
  let minX=64,minY=64,maxX=-1,maxY=-1;for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(native[(y*64+x)*4+3]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const dest=(((Math.floor(cellIndex/4)*64+y)*scale+dy)*w+((cellIndex%4*64+x)*scale+dx))*4;native.copy(rgba,dest,(y*64+x)*4,(y*64+x)*4+4);}}
  frames.push({code,cell:cellIndex,name:sprite.name,nativeBounds:{x:minX-32,y:minY-32,width:maxX-minX+1,height:maxY-minY+1}});
 }
 fs.writeFileSync(`output/native-reference/${group.id}.png`,encodePng(w,w,rgba));manifest.push({id:group.id,columns:4,rows:4,frames});
}
fs.writeFileSync('output/native-reference/enemy-reference-pages.json',JSON.stringify(manifest,null,2));
const glossary=fs.readFileSync('references/nes-super-c/docs/Enemy Glossary.md','utf8');
const types=[...glossary.matchAll(/^### ([\da-f]{2}) - (.+)\r?\n([\s\S]*?)(?=^### |$(?![\s\S]))/gm)].map(m=>({code:parseInt(m[1],16),id:m[1],name:m[2],spriteCodes:[...new Set([...m[3].matchAll(/sprite_([\da-f]{2})(?:\.|\b)/g)].map(x=>parseInt(x[1],16)))],status:'art-pending',backgroundParts:'must-review-native-tile-routines'}));
fs.writeFileSync('public/hdpack/native/enemy-types.json',JSON.stringify({source:catalog.source,types},null,2));console.log(`Exported ${groups.length} reference atlases and ${types.length} entity types`);

