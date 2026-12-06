// Offline split after ONE full-screen generation. No game/renderer changes.
// Usage: node scripts/split-foreground-layers.mjs <screen.json> <full.png> <native-solid-mask.png> [background-inpaint.png]
// White mask = actual foreground ownership, black = distant layer. Supply manually verified ROM contour.
// First run emits an inpaint band; image-model edit must replace foreground in white band with coherent background.
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {encodePng} from './png-utils.mjs';
function read(f){
 const b=fs.readFileSync(f),w=b.readUInt32BE(16),h=b.readUInt32BE(20),channels=b[25]===6?4:3;
 if(b[24]!==8||![2,6].includes(b[25])||b[28])throw Error('Need noninterlaced RGB/RGBA PNG');
 const parts=[];for(let o=8;o<b.length;){const n=b.readUInt32BE(o);if(b.toString('ascii',o+4,o+8)==='IDAT')parts.push(b.subarray(o+8,o+8+n));o+=n+12;}
 const raw=zlib.inflateSync(Buffer.concat(parts)),stride=w*channels,scan=Buffer.alloc(w*h*channels);
 for(let y=0;y<h;y++)for(let x=0;x<stride;x++){const f=raw[y*(stride+1)],a=x>=channels?scan[y*stride+x-channels]:0,c=y?scan[(y-1)*stride+x]:0,d=y&&x>=channels?scan[(y-1)*stride+x-channels]:0,p=a+c-d;const predictor=f===0?0:f===1?a:f===2?c:f===3?Math.floor((a+c)/2):Math.abs(p-a)<=Math.abs(p-c)&&Math.abs(p-a)<=Math.abs(p-d)?a:Math.abs(p-c)<=Math.abs(p-d)?c:d;scan[y*stride+x]=(raw[y*(stride+1)+1+x]+predictor)&255;}
 const rgba=Buffer.alloc(w*h*4);for(let i=0;i<w*h;i++){scan.copy(rgba,i*4,i*channels,i*channels+3);rgba[i*4+3]=channels===4?scan[i*channels+3]:255;}return {w,h,rgba};
}
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function nearest(mask,w,h,value){const n=w*h,d=new Float64Array(n).fill(w+h),owner=new Int32Array(n).fill(-1),q=new Int32Array(n);let head=0,tail=0;for(let i=0;i<n;i++)if(mask[i]===value){q[tail++]=i;d[i]=0;owner[i]=i;}if(!tail)throw Error('Mask must contain both foreground and background');while(head<tail){const i=q[head++],x=i%w,y=Math.floor(i/w);for(const j of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1])if(j>=0&&owner[j]===-1){owner[j]=owner[i];d[j]=d[i]+1;q[tail++]=j;}}return {d,owner};}
const [meta,fullFile,maskFile,paintFile]=process.argv.slice(2);if(!maskFile)throw Error('Need screen JSON, full PNG, verified native ownership mask');
const m=JSON.parse(fs.readFileSync(meta,'utf8'));if([2,6].includes(m.stage))throw Error('Overhead stages must not split');
const full=read(fullFile),maskImage=read(maskFile),w=m.rect.w,h=m.rect.h;
if(maskImage.w!==w||maskImage.h!==h)throw Error('Ownership mask must be native size');
for(let k=3;k<full.rgba.length;k+=4)if(full.rgba[k]!==255)throw Error('Full scene must be opaque');
const solid=Uint8Array.from({length:w*h},(_,i)=>maskImage.rgba[i*4]>127?1:0);
// A boss-only ROM crop can contain no structural foreground after actor removal.
if(!solid.some(Boolean)){
 const prefix=meta.replace(/\.json$/,''),fg=Buffer.from(full.rgba),band=Buffer.alloc(full.w*full.h*4);
 for(let k=3;k<fg.length;k+=4){fg[k]=0;band[k]=255;}
 const foreground=prefix+'-foreground.png',background=prefix+'-background.png',editMask=prefix+'-background-inpaint-mask.png';
 fs.writeFileSync(foreground,encodePng(full.w,full.h,fg));fs.writeFileSync(background,encodePng(full.w,full.h,full.rgba));fs.writeFileSync(editMask,encodePng(full.w,full.h,band));
 m.layers={foreground,background,fullScene:fullFile,ownershipMask:maskFile,inpaintMask:editMask,noForeground:true,inpaintRequired:false,inpaintNativePixels:0,parallaxRatio:0,maxParallaxNativePixels:0,status:'待空前景和背景审看'};
 m.selected=fullFile;m.previewEligible=false;m.deliveryPassed=false;fs.writeFileSync(meta,JSON.stringify(m,null,2)+'\n');console.log('Empty foreground split; background review pending');process.exit(0);
}
const inside=nearest(solid,w,h,0),outside=nearest(solid,w,h,1);
const prefix=meta.replace(/\.json$/,''),fg=Buffer.from(full.rgba),bg=Buffer.from(full.rgba),band=Buffer.alloc(full.w*full.h*4),paint=paintFile?read(paintFile):null;
if(paint&&(paint.w!==full.w||paint.h!==full.h))throw Error('Inpaint dimensions must match full scene');
// Feather in generated-source pixels, not native game pixels: a native-width
// feather makes thin ledges translucent after enlargement.
const sourceSolid=Uint8Array.from({length:full.w*full.h},(_,j)=>solid[Math.min(h-1,Math.floor(Math.floor(j/full.w)*h/full.h))*w+Math.min(w-1,Math.floor((j%full.w)*w/full.w))]);
const sourceInside=nearest(sourceSolid,full.w,full.h,0),sourceOutside=nearest(sourceSolid,full.w,full.h,1);
for(let y=0;y<full.h;y++)for(let x=0;x<full.w;x++){
 const nx=Math.min(w-1,Math.floor(x*w/full.w)),ny=Math.min(h-1,Math.floor(y*h/full.h)),i=ny*w+nx,k=(y*full.w+x)*4,isSolid=solid[i];
 // Extend edge RGB from nearest solid material before setting feather alpha. Never mix with black RGB.
 if(!isSolid){const j=outside.owner[i],sx=Math.min(full.w-1,Math.floor((j%w+.5)*full.w/w)),sy=Math.min(full.h-1,Math.floor((Math.floor(j/w)+.5)*full.h/h));for(let c=0;c<3;c++)fg[k+c]=full.rgba[(sy*full.w+sx)*4+c];}
 const sourceIndex=y*full.w+x,signed=isSolid?sourceInside.d[sourceIndex]-.5:-(sourceOutside.d[sourceIndex]-.5);fg[k+3]=Math.round(Math.max(0,Math.min(1,.5+signed/3))*255);
 const editable=(isSolid?inside.d[i]:outside.d[i])<=16;for(let c=0;c<3;c++)band[k+c]=editable?255:0;band[k+3]=255;
 if(editable&&paint){if(paint.rgba[k+3]!==255)throw Error('Background inpaint must be opaque');for(let c=0;c<3;c++)bg[k+c]=paint.rgba[k+c];}bg[k+3]=255;
}
const foreground=`${prefix}-foreground.png`,background=`${prefix}-background.png`,editMask=`${prefix}-background-inpaint-mask.png`;
fs.writeFileSync(foreground,encodePng(full.w,full.h,fg));fs.writeFileSync(background,encodePng(full.w,full.h,bg));fs.writeFileSync(editMask,encodePng(full.w,full.h,band));
m.layers={foreground,background,fullScene:fullFile,fullSceneSha256:hash(fullFile),ownershipMask:maskFile,ownershipSha256:hash(maskFile),inpaintMask:editMask,inpaintNativePixels:paint?16:0,exteriorRepairNativePixels:paint?16:0,inpaintSource:paintFile||null,featherSourcePixels:3,featherNativePixels:3*w/full.w,colorExtension:true,parallaxRatio:.25,maxParallaxNativePixels:12,status:paint?'待接缝和补画审看':'待遮罩局部补画'};
m.selected=fullFile;m.previewEligible=false;m.deliveryPassed=false;fs.writeFileSync(meta,JSON.stringify(m,null,2)+'\n');console.log(JSON.stringify(m.layers));
