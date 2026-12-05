import fs from 'node:fs';
import zlib from 'node:zlib';
import {encodePng} from './png-utils.mjs';
// Offline crop of existing original-ROM background exports. No emulator or screenshot hooks.
export function readPng(file){
 const b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20),chunks=[];
 for(let o=8;o<b.length;){const n=b.readUInt32BE(o);if(b.toString('ascii',o+4,o+8)==='IDAT')chunks.push(b.subarray(o+8,o+8+n));o+=12+n;}
 const raw=zlib.inflateSync(Buffer.concat(chunks)),rgba=Buffer.alloc(w*h*4),stride=w*4;
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)];for(let x=0;x<stride;x++){const a=x>=4?rgba[y*stride+x-4]:0,c=y?rgba[(y-1)*stride+x]:0,d=y&&x>=4?rgba[(y-1)*stride+x-4]:0,p=a+c-d,pa=Math.abs(p-a),pb=Math.abs(p-c),pc=Math.abs(p-d);rgba[y*stride+x]=(raw[y*(stride+1)+1+x]+(f===0?0:f===1?a:f===2?c:f===3?Math.floor((a+c)/2):pa<=pb&&pa<=pc?a:pb<=pc?c:d))&255;}}
 return {w,h,rgba};
}
const stage=Number(process.argv[2]||2),root=`assets/candidates/rom-foreground/stage-${stage}`;
fs.mkdirSync(root,{recursive:true});
const source=`output/whole-level-maps/physical-solo/stage-${stage}-observed.png`,native=readPng(source);
const screens=JSON.parse(fs.readFileSync('output/fullscreen-art-bases-clean/inventory.json')).screens.filter(s=>s.stage===stage);
for(const s of screens){
 if(fs.existsSync(`${root}/${s.id}.json`))continue;
 const {x,y,w,h}=s.rect,rgba=Buffer.alloc(w*h*4);let observed=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4,q=((y+j)*native.w+x+i)*4;if(x+i<native.w&&y+j<native.h){native.rgba.copy(rgba,k,q,q+4);if(rgba[k+3])observed++;}}
 fs.writeFileSync(`${root}/${s.id}-rom.png`,encodePng(w,h,rgba));
 fs.writeFileSync(`${root}/${s.id}.json`,JSON.stringify({...s,source,original:`${root}/${s.id}-rom.png`,current:s.source,coverage:observed/(w*h),status:'未开始',previewEligible:false,attempts:0,scope:'ROM background crop, no OAM or HUD; background guns/destructibles must be removed by painting their backing only. First pass foreground only; preserve current distant layers. No gameplay changes.'},null,2)+'\n');
}
console.log(JSON.stringify({stage,screens:screens.length,root}));
