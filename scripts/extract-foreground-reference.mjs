import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const ref=JSON.parse(fs.readFileSync('output/original-reference/stage1-start.json','utf8'));
const jobs=[{id:'stage1-walkway',x:8,y:176,width:64,height:16},{id:'stage1-broken-column',x:112,y:48,width:32,height:96},{id:'stage1-steel-frame',x:48,y:48,width:64,height:80}];
for(const job of jobs){const {id,x,y,width:w,height:h}=job,scale=8,pixels=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++)pixels.push(ref.pixels[(y+j)*256+x+i]&0xffffff);
const rgba=Buffer.alloc(w*h*scale*scale*4);for(let j=0;j<h*scale;j++)for(let i=0;i<w*scale;i++){const p=pixels[Math.floor(j/scale)*w+Math.floor(i/scale)],k=(j*w*scale+i)*4;rgba[k]=p&255;rgba[k+1]=(p>>>8)&255;rgba[k+2]=(p>>>16)&255;rgba[k+3]=255;}
fs.writeFileSync(`public/hdpack/reference/${id}.png`,encodePng(w*scale,h*scale,rgba));fs.writeFileSync(`public/hdpack/reference/${id}.json`,JSON.stringify({width:w,height:h,pixels}));}
fs.writeFileSync('output/art-direction/foreground-source-regions.json',JSON.stringify(jobs,null,2));

