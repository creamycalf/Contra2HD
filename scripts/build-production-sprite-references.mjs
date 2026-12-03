import fs from 'node:fs';import crypto from 'node:crypto';import {encodePng} from './png-utils.mjs';
const catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json')),snapshots=JSON.parse(fs.readFileSync('output/native-reference/chr-snapshots.json'));
const range=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i);
const groups=[{id:'effects-02-11',stage:1,palette:2,codes:range(2,17)},{id:'effects-12-1a',stage:1,palette:2,codes:range(18,26)}];
const out='output/production-sprites';fs.mkdirSync(out,{recursive:true});const pages=[];
for(const group of groups){const bank=snapshots[group.stage-1],w=1024,cell=128,scale=2,rgba=Buffer.alloc(w*w*4),frames=[];
 for(let index=0;index<group.codes.length;index++){
  const code=group.codes[index],sprite=catalog.sprites.find(s=>s.code===code),native=Buffer.alloc(cell*cell*4),pattern=[];
  for(const t of [...sprite.tiles].reverse()){
   const top=(t.tile&1)?t.tile-1+256:t.tile;pattern.push([t.tile,bank.tiles[top],bank.tiles[top+1]]);
   for(let py=0;py<16;py++)for(let px=0;px<8;px++){
    const sy=t.attr&128?15-py:py,sx=t.attr&64?7-px:px,v=bank.tiles[top+(sy>=8?1:0)][(sy%8)*8+sx];if(!v)continue;
    const x=64+t.x+px,y=65+t.y+py;if(x<0||x>=cell||y<0||y>=cell)throw Error('Reference clipped');const color=bank.palette[((t.attr|group.palette)&3)*4+v],i=(y*cell+x)*4;native[i]=color&255;native[i+1]=(color>>8)&255;native[i+2]=(color>>16)&255;native[i+3]=255;
   }
  }
  let minX=cell,minY=cell,maxX=-1,maxY=-1;
  for(let y=0;y<cell;y++)for(let x=0;x<cell;x++)if(native[(y*cell+x)*4+3]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  if(maxX<0)throw Error(`Blank source ${group.id}:${code}`);
  // Increase reference visibility within each cell, keeping source proportions.
  const zoom=Math.min(224/(maxX-minX+1),224/(maxY-minY+1));
  for(let y=0;y<224;y++)for(let x=0;x<224;x++){const sx=Math.floor(minX+x/zoom),sy=Math.floor(minY+y/zoom);if(sx>maxX||sy>maxY)continue;const src=(sy*cell+sx)*4,dest=((Math.floor(index/4)*256+16+y)*w+index%4*256+16+x)*4;native.copy(rgba,dest,src,src+4);}
  frames.push({code,cell:index,name:sprite.name,nativeBounds:{x:minX-64,y:minY-64,width:maxX-minX+1,height:maxY-minY+1},chrPattern:pattern.map(([tile,top,bottom])=>({tile,signature:top.join('')+bottom.join('')}))});
 }
 fs.writeFileSync(`${out}/${group.id}.png`,encodePng(w,w,rgba));pages.push({...group,columns:4,rows:4,frames});
}
fs.writeFileSync(`${out}/manifest.json`,JSON.stringify({romSha256:catalog.romSha256,method:'Exact native metasprites decoded with stated entry CHR snapshot; runtime must validate CHR identity',pages},null,2));console.log(JSON.stringify(pages.map(p=>({id:p.id,frames:p.frames.length}))));
