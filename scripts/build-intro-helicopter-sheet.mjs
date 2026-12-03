import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const frames=JSON.parse(fs.readFileSync('output/intro-helicopter/frames.json')).slice(0,4),width=1024,height=832,data=Buffer.alloc(width*height*4);
for(const [cell,f] of frames.entries()){
 f.bodyTiles=f.indices.map(t=>t===0||t<=0x14||t>=0x38&&t<=0x78);
 for(let i=0;i<f.signatures.length;i++){if(!f.bodyTiles[i])continue;for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=Number(f.signatures[i][y*8+x]);if(!v)continue;const c=f.palettes[i][v];for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){const k=((Math.floor(cell/2)*416+(Math.floor(i/16)*8+y)*4+dy)*width+cell%2*512+(i%16*8+x)*4+dx)*4;data[k]=c&255;data[k+1]=c>>8&255;data[k+2]=c>>16&255;data[k+3]=255;}}}
}
fs.writeFileSync('output/intro-helicopter/reference-sheet.png',encodePng(width,height,data));
fs.writeFileSync('output/intro-helicopter/reference-sheet.json',JSON.stringify({columns:2,rows:2,frames,source:'Power-on frames 293/294/295/298. Clouds excluded by their original CHR index families 19-1f and 7c-7f, not RGB. Body cells retain exact native coordinates.'},null,2));
