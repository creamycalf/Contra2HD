import fs from 'node:fs';
import crypto from 'node:crypto';
// Read-only asset audit: identify the CHR banks that reproduce each independently
// extracted reference sprite exactly, including its transparency and color index.
const rom=fs.readFileSync('public/roms/superc.nes'),catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json')),library=JSON.parse(fs.readFileSync('output/native-reference/library-sprites.json'));
const banks=Array.from({length:128},(_,bank)=>Array.from({length:64},(_,tile)=>{
 const offset=131088+bank*1024+tile*16;return Array.from({length:64},(_,i)=>((rom[offset+(i>>3)]>>(7-i%8))&1)|(((rom[offset+(i>>3)+8]>>(7-i%8))&1)<<1));
}));
const result=[];
for(const sprite of catalog.sprites){
 const name='sprite_'+sprite.code.toString(16).padStart(2,'0'),reference=library[name];if(!reference||!sprite.tiles.length)continue;
 const groups=[...new Set(sprite.tiles.map(t=>Math.floor(((t.tile&1)?256+t.tile-1:t.tile)/64)))],b=sprite.bounds;
 const layers=new Map(groups.map(group=>[group,Array.from({length:128},(_,i)=>{
  const bank=i,layer=new Uint8Array(b.width*b.height);
  for(const t of [...sprite.tiles].reverse()){
   const top=(t.tile&1)?256+t.tile-1:t.tile;if(Math.floor(top/64)!==group)continue;
   for(let y=0;y<16;y++)for(let x=0;x<8;x++){
    const sy=t.attr&128?15-y:y,sx=t.attr&64?7-x:x,v=banks[bank][top%64+(sy>>3)][(sy%8)*8+sx];if(v)layer[(t.y-b.y+y)*b.width+t.x-b.x+x]=v;
   }
  }return layer;
 })]));
 let match=null;
 function attempt(selected){
  const pixels=new Uint8Array(b.width*b.height);for(const group of groups){const layer=layers.get(group)[selected[group]];for(let i=0;i<pixels.length;i++)if(layer[i])pixels[i]=layer[i];}
  let left=b.width,right=-1,top=b.height,bottom=-1;for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++)if(pixels[y*b.width+x]){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  if(right-left+1!==reference.width||bottom-top+1!==reference.height)return;
  for(const flip of [0,1,2,3]){
   const colors=new Map(),reverse=new Map();let valid=true;
   for(let y=0;y<reference.height&&valid;y++)for(let x=0;x<reference.width;x++){
    const v=pixels[(top+y)*b.width+left+x],rx=flip&1?reference.width-1-x:x,ry=flip&2?reference.height-1-y:y,rgba=reference.pixels[ry*reference.width+rx];if(!!v!==(rgba[3]>0)){valid=false;break;}if(!v)continue;
    const color=rgba.join(',');if(colors.has(v)&&colors.get(v)!==color||reverse.has(color)&&reverse.get(color)!==v){valid=false;break;}colors.set(v,color);reverse.set(color,v);
   }
   if(!valid)continue;
   match={code:sprite.code,name:sprite.name,banks:{...selected},referenceFlip:flip,nativeBounds:{x:b.x+left,y:b.y+top+1,width:reference.width,height:reference.height},colors:Object.fromEntries(colors),chrPattern:sprite.tiles.map(t=>{const top=(t.tile&1)?256+t.tile-1:t.tile,bank=selected[Math.floor(top/64)];return{tile:t.tile,signature:banks[bank][top%64].join('')+banks[bank][top%64+1].join('')};})};break;
  }
 }
 function search(index,selected){if(match)return;if(index===groups.length){attempt(selected);return;}for(let bank=0;bank<128&&!match;bank++){selected[groups[index]]=bank;search(index+1,selected);}}
 search(0,{});result.push(match||{code:sprite.code,name:sprite.name,status:'NO-EXACT-LOCAL-CHR-MATCH'});
}
fs.writeFileSync('output/native-reference/library-chr-matches.json',JSON.stringify({romSha256:crypto.createHash('sha256').update(rom).digest('hex'),method:'Exact rendered shape and bijective color-index match against pinned reference library; not live-frame coverage.',sprites:result},null,2));
console.log(JSON.stringify({matched:result.filter(s=>s.banks).length,total:result.length,unmatched:result.filter(s=>!s.banks).map(s=>s.code.toString(16))}));
