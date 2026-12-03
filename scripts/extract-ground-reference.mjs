import fs from 'node:fs';
import {encodePng} from './png-utils.mjs';
const ref=JSON.parse(fs.readFileSync('output/original-reference/stage1-start.json','utf8'));
const x=64,y=192,w=32,h=32,scale=16;
const pixels=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++)pixels.push(ref.pixels[(y+j)*256+x+i]&0xffffff);
const rgba=Buffer.alloc(w*h*scale*scale*4);
for(let j=0;j<h*scale;j++)for(let i=0;i<w*scale;i++){const p=pixels[Math.floor(j/scale)*w+Math.floor(i/scale)],k=(j*w*scale+i)*4;rgba[k]=p&255;rgba[k+1]=(p>>>8)&255;rgba[k+2]=(p>>>16)&255;rgba[k+3]=255;}
fs.mkdirSync('public/hdpack/reference',{recursive:true});
fs.writeFileSync('public/hdpack/reference/stage1-ground.png',encodePng(w*scale,h*scale,rgba));
fs.writeFileSync('public/hdpack/reference/stage1-ground.json',JSON.stringify({width:w,height:h,pixels}));
