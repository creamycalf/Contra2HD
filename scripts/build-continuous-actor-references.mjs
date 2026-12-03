import fs from 'node:fs';import crypto from 'node:crypto';import {encodePng} from './png-utils.mjs';
const mode=process.argv[2]||'solo',dir=process.argv[5]||`output/production-3-${mode}-continuous`,out=process.argv[3]||`output/production-3-continuous-actors-${mode}`,report=JSON.parse(fs.readFileSync(`${dir}/report.json`)),catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json')),seen=new Set(),frames=[];
if(process.argv[4])for(const f of JSON.parse(fs.readFileSync(process.argv[4])).frames)seen.add(f.code+':'+f.palette+':'+JSON.stringify(f.chrPattern));
fs.mkdirSync(out,{recursive:true});
for(const gap of report.gaps)for(const item of gap.items){if(!item.actor||item.available)continue;
 const name=gap.name||`stage-${gap.stage}-frame-${gap.frame}`,actor=item.actor,state=JSON.parse(fs.readFileSync(`${dir}/${name}.state.json`)),sprite=catalog.sprites.find(s=>s.code===actor.code);if(!sprite)continue;
 const patterns=sprite.tiles.map(t=>{const top=t.tile&1?t.tile-1+256:t.tile;return{tile:t.tile,signature:state.ppu.ptTile[top].pix.join('')+state.ppu.ptTile[top+1].pix.join('')};}),palette=actor.attr&3,key=actor.code+':'+palette+':'+JSON.stringify(patterns);if(seen.has(key))continue;seen.add(key);
 const pix=Buffer.alloc(128*128*4);
 for(const t of [...sprite.tiles].reverse()){const top=t.tile&1?t.tile-1+256:t.tile;for(let y=0;y<16;y++)for(let x=0;x<8;x++){const sy=t.attr&128?15-y:y,sx=t.attr&64?7-x:x,v=state.ppu.ptTile[top+(sy>>3)].pix[sy%8*8+sx];if(!v)continue;const color=state.ppu.sprPalette[((t.attr|palette)&3)*4+v],k=((65+t.y+y)*128+64+t.x+x)*4;pix[k]=color&255;pix[k+1]=color>>8&255;pix[k+2]=color>>16&255;pix[k+3]=255;}}
 let x1=128,y1=128,x2=-1,y2=-1;for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(pix[(y*128+x)*4+3]){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}if(x2<0)continue;
 frames.push({code:actor.code,palette,name:sprite.name,state:name,nativeBounds:{x:x1-64,y:y1-64,width:x2-x1+1,height:y2-y1+1},chrPattern:patterns,recoil:sprite.tiles.every(t=>t.recoil),pix,x1,y1,identity:crypto.createHash('sha256').update(key).digest('hex')});
}
for(let page=0;page<Math.ceil(frames.length/16);page++){const batch=frames.slice(page*16,(page+1)*16),rgba=Buffer.alloc(1024*1024*4);for(const [cell,f]of batch.entries()){const b=f.nativeBounds,zoom=Math.min(224/b.width,224/b.height),w=Math.round(b.width*zoom),h=Math.round(b.height*zoom);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const src=((f.y1+Math.floor(y/zoom))*128+f.x1+Math.floor(x/zoom))*4,dst=((Math.floor(cell/4)*256+Math.floor((256-h)/2)+y)*1024+cell%4*256+Math.floor((256-w)/2)+x)*4;f.pix.copy(rgba,dst,src,src+4);}}
 fs.writeFileSync(`${out}/page-${page}.png`,encodePng(1024,1024,rgba));fs.writeFileSync(`${out}/page-${page}.json`,JSON.stringify({columns:4,rows:4,frames:batch.map(({pix,x1,y1,...f},cell)=>({...f,cell}))},null,2));
}console.log({capturedThrough:report.rendered,frames:frames.length,entries:frames.map(f=>({code:f.code,palette:f.palette,name:f.name}))});
