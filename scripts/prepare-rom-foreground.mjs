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
const coverageSource=`output/whole-level-maps/physical-solo/stage-${stage}-coverage.png`;
const coverageMask=fs.existsSync(coverageSource)?readPng(coverageSource):null;
let screens=JSON.parse(fs.readFileSync('output/fullscreen-art-bases-clean/inventory.json')).screens.filter(s=>s.stage===stage);
// Stage 1 has no old HD viewport inventory. Reuse observed camera positions; never capture again.
if(!screens.length && stage===1){
 const frames=JSON.parse(fs.readFileSync(`output/whole-level-maps/physical-solo/stage-${stage}-frames.json`)).filter(f=>f.accepted===224&&f.sourceTransforms?.length);
 let last=null;
 for(const f of frames){
  const x=Math.max(0,Math.min(native.w-240,f.cameraX+8)),y=Math.max(0,Math.min(native.h-224,f.cameraY+8));
  if(last && Math.max(Math.abs(x-last.x),Math.abs(y-last.y))<192)continue;
  const id=`screen-${String(screens.length).padStart(3,'0')}`;
  screens.push({stage,id,frame:f.frame,rect:{x,y,w:240,h:224},view:'side',fixedCandidates:[],source:`${root}/${id}-rom.png`,note:'Observed ROM camera crop; prior HD viewport unavailable. Current comparison uses ROM placeholder, not an old-HD capture.'});last={x,y};
 }
 const f=frames.at(-1);if(f){const x=Math.max(0,Math.min(native.w-240,f.cameraX+8)),y=Math.max(0,Math.min(native.h-224,f.cameraY+8));if(!last||x!==last.x||y!==last.y){const id=`screen-${String(screens.length).padStart(3,'0')}`;screens.push({stage,id,frame:f.frame,rect:{x,y,w:240,h:224},view:'side',fixedCandidates:[],source:`${root}/${id}-rom.png`,note:'Last fully observed normal terrain viewport; partial Boss scroll frames excluded.'});}}
}

for(const s of screens){
 if(fs.existsSync(`${root}/${s.id}.json`))continue;
 const {x,y,w,h}=s.rect,rgba=Buffer.alloc(w*h*4);let observed=0,foregroundAlpha=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4,q=((y+j)*native.w+x+i)*4;if(x+i<native.w&&y+j<native.h){native.rgba.copy(rgba,k,q,q+4);if(rgba[k+3])foregroundAlpha++;if((coverageMask?.rgba[q+3]??rgba[k+3])>0)observed++;}}
 fs.writeFileSync(`${root}/${s.id}-rom.png`,encodePng(w,h,rgba));
 fs.writeFileSync(`${root}/${s.id}.json`,JSON.stringify({...s,source,original:`${root}/${s.id}-rom.png`,current:s.source,coverage:observed/(w*h),foregroundAlphaRatio:foregroundAlpha/(w*h),coverageSource,status:'未开始',previewEligible:false,attempts:0,scope:'ROM background crop, no OAM or HUD; background guns/destructibles must be removed by painting their backing only. Generate one coherent near/far full scene, then split; original empty space is distant only. No gameplay changes.'},null,2)+'\n');
}
console.log(JSON.stringify({stage,screens:screens.length,root}));
