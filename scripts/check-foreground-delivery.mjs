// Offline delivery gate. Usage: node scripts/check-foreground-delivery.mjs 2 [screen-010] [--fix-alpha] [--commit]
// No gameplay, capture, mesh transforms, or replacement by old artwork.
// Optional deliveryEvidence in screen JSON: {referenceMask,candidateMask,
//   fixedObjects:{candidateSha256,passed,reviewer,notes}, density:{sourceWidth,sourceHeight}}.
// Masks must encode actual structural ownership (white=solid), never texture colors.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {encodePng} from './png-utils.mjs';
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function read(f){
 const b=fs.readFileSync(f),w=b.readUInt32BE(16),h=b.readUInt32BE(20),parts=[];
 if(b[24]!==8||![2,6].includes(b[25])||b[28]!==0)throw Error(`Unsupported PNG encoding: ${f}`);
 const channels=b[25]===6?4:3,stride=w*channels,scan=Buffer.alloc(stride*h);
 for(let o=8;o<b.length;){const n=b.readUInt32BE(o);if(b.toString('ascii',o+4,o+8)==='IDAT')parts.push(b.subarray(o+8,o+8+n));o+=n+12;}
 const raw=zlib.inflateSync(Buffer.concat(parts));
 for(let y=0;y<h;y++)for(let x=0;x<stride;x++){
  const f=raw[y*(stride+1)],a=x>=channels?scan[y*stride+x-channels]:0,c=y?scan[(y-1)*stride+x]:0,d=y&&x>=channels?scan[(y-1)*stride+x-channels]:0,p=a+c-d;
  if(f>4)throw Error('Bad PNG filter');
  const predictor=f===0?0:f===1?a:f===2?c:f===3?Math.floor((a+c)/2):Math.abs(p-a)<=Math.abs(p-c)&&Math.abs(p-a)<=Math.abs(p-d)?a:Math.abs(p-c)<=Math.abs(p-d)?c:d;
  scan[y*stride+x]=(raw[y*(stride+1)+1+x]+predictor)&255;
 }
 const rgba=Buffer.alloc(w*h*4);for(let i=0;i<w*h;i++){scan.copy(rgba,i*4,i*channels,i*channels+3);rgba[i*4+3]=channels===4?scan[i*channels+3]:255;}
 return {w,h,rgba};
}
function crop(im,r){const rgba=Buffer.alloc(r.w*r.h*4);for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++)if(r.x+x>=0&&r.y+y>=0&&r.x+x<im.w&&r.y+y<im.h)im.rgba.copy(rgba,(y*r.w+x)*4,((r.y+y)*im.w+r.x+x)*4,((r.y+y)*im.w+r.x+x)*4+4);return {w:r.w,h:r.h,rgba};}
function resize(im,w,h){const rgba=Buffer.alloc(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(Math.floor(y*im.h/h)*im.w+Math.floor(x*im.w/w))*4;im.rgba.copy(rgba,(y*w+x)*4,k,k+4);}return {w,h,rgba};}
function stats(im){let s=0,v=0,n=0;for(let k=0;k<im.rgba.length;k+=4)if(im.rgba[k+3]>127){const a=[...im.rgba.subarray(k,k+3)],hi=Math.max(...a),lo=Math.min(...a);s+=hi?(hi-lo)/hi:0;v+=hi/255;n++;}return {saturation:n?s/n:0,brightness:n?v/n:0,samples:n};}
function mask(im,w,h){im=resize(im,w,h);return Uint8Array.from({length:w*h},(_,i)=>im.rgba[i*4]>127&&im.rgba[i*4+3]>127?1:0);}
function edges(a,w,h){const e=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(a[i]!==a[i-1]||a[i]!==a[i-w])e.push(i);}return e;}
function distances(e,w,h){const d=new Float64Array(w*h).fill(w+h);for(const i of e)d[i]=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x)d[i]=Math.min(d[i],d[i-1]+1);if(y)d[i]=Math.min(d[i],d[i-w]+1);}for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(x<w-1)d[i]=Math.min(d[i],d[i+1]+1);if(y<h-1)d[i]=Math.min(d[i],d[i+w]+1);}return d;}
const args=process.argv.slice(2),stage=Number(args[0]);if(!Number.isInteger(stage)||stage<1||stage>8)throw Error('stage must be 1..8');
const overhead=[2,6].includes(stage);if(overhead&&args.includes('--fix-alpha'))throw Error('Revised specification: overhead screens must remain opaque; use masked image editing for dark depth.');
const root=`assets/candidates/rom-foreground/stage-${stage}`,only=args.find(a=>/^screen-\d{3}$/.test(a)),fix=args.includes('--fix-alpha');
const world=read(`output/whole-level-maps/physical-solo/stage-${stage}-observed.png`);
const names=fs.readdirSync(root).filter(n=>/^screen-\d{3}\.json$/.test(n)&&(!only||n===`${only}.json`));if(!names.length)throw Error('No screens');
const keyMeta=JSON.parse(fs.readFileSync(`${root}/screen-000.json`,'utf8'));
const key=keyMeta.selected&&fs.existsSync(keyMeta.selected)?keyMeta.selected:keyMeta.original;
// Freeze key statistics before processing the batch.
const keyStats=stats(read(key));let failures=0;
for(const name of names){
 const file=`${root}/${name}`,m=JSON.parse(fs.readFileSync(file,'utf8')),prefix=`${root}/${m.id}`,checks={},e=m.deliveryEvidence||{};
 if(!m.selected||!fs.existsSync(m.selected)){console.log(`${m.id}: no generated candidate`);failures++;continue;}
 const input=m.selected,im=read(input),rom=crop(world,m.rect),before=hash(input);
 const depthArg=args.find(a=>a.startsWith('--depth-edit='));
 if(depthArg){
  if(!overhead||!only||!e.depthInpaintWorldRects?.length)throw Error('Depth edit requires one overhead screen and explicitly reviewed world mask rectangles');
  const editFile=depthArg.slice('--depth-edit='.length),paint=resize(read(editFile),im.w,im.h);let changed=0;
  for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){
   const nx=Math.floor(x*rom.w/im.w),ny=Math.floor(y*rom.h/im.h),k=(y*im.w+x)*4;
   if(rom.rgba[(ny*rom.w+nx)*4+3]===0&&Math.max(...im.rgba.subarray(k,k+3))<=3&&e.depthInpaintWorldRects.some(([rx,ry,rw,rh])=>nx+m.rect.x>=rx&&nx+m.rect.x<rx+rw&&ny+m.rect.y>=ry&&ny+m.rect.y<ry+rh)){
    for(let c=0;c<3;c++)im.rgba[k+c]=paint.rgba[k+c];im.rgba[k+3]=255;changed++;
   }
  }
  const out=`${prefix}-depth.png`;fs.writeFileSync(out,encodePng(im.w,im.h,im.rgba));m.selected=out;m.depthEdit={source:input,sourceSha256:before,edit:editFile,editSha256:hash(editFile),changedPixels:changed,mask:'ROM palette-zero AND reviewed pit world rectangles AND source pure black; outside locked'};
  fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');console.log(`${m.id}: masked depth saved, ${changed} pixels; rerun gate on saved selection`);continue;
 }
 // Export alpha is palette-index-zero information. Do not use -rom.png: older completion script overwrote its alpha with coverage.
 const hole=Uint8Array.from({length:rom.w*rom.h},(_,i)=>rom.rgba[i*4+3]===0?1:0);
 let opaqueBefore=0;for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){const j=Math.floor(y*rom.h/im.h)*rom.w+Math.floor(x*rom.w/im.w),k=(y*im.w+x)*4;if(hole[j]&&im.rgba[k+3]){opaqueBefore++;if(fix)im.rgba[k+3]=0;}}
 const output=fix?`${prefix}-delivery.png`:input;if(fix)fs.writeFileSync(output,encodePng(im.w,im.h,im.rgba));
 let opaqueAfter=0;for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++)if(hole[Math.floor(y*rom.h/im.h)*rom.w+Math.floor(x*rom.w/im.w)]&&im.rgba[(y*im.w+x)*4+3])opaqueAfter++;
 if(overhead){
  let transparent=0,pureBlack=0,pitSamples=0;for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){const k=(y*im.w+x)*4,nx=Math.floor(x*rom.w/im.w),ny=Math.floor(y*rom.h/im.h);if(im.rgba[k+3]!==255)transparent++;const pit=e.depthInpaintWorldRects?.some(([rx,ry,rw,rh])=>nx+m.rect.x>=rx&&nx+m.rect.x<rx+rw&&ny+m.rect.y>=ry&&ny+m.rect.y<ry+rh)&&rom.rgba[(ny*rom.w+nx)*4+3]===0;if(pit){pitSamples++;if(Math.max(im.rgba[k],im.rgba[k+1],im.rgba[k+2])<=3)pureBlack++;}}
  const native=resize(im,rom.w,rom.h),black=new Uint8Array(rom.w*rom.h);for(let i=0;i<black.length;i++){const nx=i%rom.w,ny=Math.floor(i/rom.w);black[i]=rom.rgba[i*4+3]===0&&Math.max(...native.rgba.subarray(i*4,i*4+3))<=3&&e.depthInpaintWorldRects?.some(([rx,ry,rw,rh])=>nx+m.rect.x>=rx&&nx+m.rect.x<rx+rw&&ny+m.rect.y>=ry&&ny+m.rect.y<ry+rh)?1:0;}
  const integral=new Int32Array((rom.w+1)*(rom.h+1));let hasBlackBlock8x8=false;for(let y=1;y<=rom.h;y++)for(let x=1;x<=rom.w;x++){const i=y*(rom.w+1)+x;integral[i]=black[(y-1)*rom.w+x-1]+integral[i-1]+integral[i-rom.w-1]-integral[i-rom.w-2];if(x>=8&&y>=8&&integral[i]-integral[i-8]-integral[i-8*(rom.w+1)]+integral[i-8*(rom.w+1)-8]===64)hasBlackBlock8x8=true;}
  let largestBlackNativeComponent=0;for(let i=0;i<black.length;i++)if(black[i]){const q=[i];black[i]=0;for(let j=0;j<q.length;j++){const k=q[j],x=k%rom.w,y=Math.floor(k/rom.w);for(const v of [x?k-1:-1,x<rom.w-1?k+1:-1,y?k-rom.w:-1,y<rom.h-1?k+rom.w:-1])if(v>=0&&black[v]){black[v]=0;q.push(v);}}largestBlackNativeComponent=Math.max(largestBlackNativeComponent,q.length);}
  const depth=e.depthReview;checks.holesAndLayers={passed:transparent===0&&!hasBlackBlock8x8&&!!(depth?.passed),transparent,pureBlack,pitSamples,largestBlackNativeComponent,hasBlackBlock8x8,reason:'Opaque screen; reviewed pit rectangles exclude cast shadows. Reject featureless pure-black rectangles >=8x8 native pixels; report connected shadows separately, since pipe crevices can form large thin networks. Recessed-depth visual review also required.'};
 }else{
  checks.holesAndLayers={passed:false,opaqueBefore,opaqueAfter,reason:'Requires foreground/background layers, 16-native-pixel hidden-area inpaint and fringe review',layers:m.layers||null};
  if(m.layers){const fg=read(m.layers.foreground),bg=read(m.layers.background);let bgHoles=0;for(let k=3;k<bg.rgba.length;k+=4)if(bg.rgba[k]!==255)bgHoles++;const review=e.layerReview;checks.holesAndLayers={passed:bgHoles===0&&!!(review?.passed)&&(m.layers.inpaintNativePixels>=16||(m.layers.noForeground&&Array.from({length:fg.w*fg.h},(_,i)=>fg.rgba[i*4+3]).every(a=>a===0)))&&m.layers.maxParallaxNativePixels<=16&&m.layers.parallaxRatio<=.25,bgHoles,foregroundSize:[fg.w,fg.h],reason:'Visual seam and hidden-region review required; transparent pixels alone do not prove split quality'};}
 }
 checks.geometry={passed:false,reason:'Actual structural ownership masks required; old material-color and detached wall-layer reports are insufficient.'};
 if(e.referenceMask&&e.candidateMask){
  const referencePixels=mask(read(e.referenceMask),rom.w,rom.h),candidatePixels=mask(read(e.candidateMask),rom.w,rom.h);
  const a=edges(referencePixels,rom.w,rom.h),b=edges(candidatePixels,rom.w,rom.h),da=distances(a,rom.w,rom.h),db=distances(b,rom.w,rom.h),errors=[...a.map(i=>db[i]),...b.map(i=>da[i])].sort((a,b)=>a-b);
  const max=errors.at(-1)??null,p95=errors[Math.floor(errors.length*.95)]??null,overhead=[2,6].includes(stage);
  checks.geometry={passed:errors.length===0?referencePixels.every((v,i)=>v===candidatePixels[i]):max<=(overhead?3:1)&&p95<=(overhead?2:1),maxNativeError:max,p95NativeError:p95,samples:errors.length};
 }
 const review=e.fixedObjects;checks.fixedObjects={passed:!!(review?.passed&&review.candidateSha256===hash(output)&&review.reviewer&&review.notes),reason:'Hash-bound visual review of fixed-object backing required',ranges:m.backgroundObjectRects||[],fixedCandidates:m.fixedCandidates||[]};
 const color=stats(im);checks.palette={passed:color.samples>0&&color.saturation>=keyStats.saturation*.8&&color.brightness>=keyStats.brightness*.8&&color.brightness<=keyStats.brightness*1.2,candidate:color,key:keyStats,keyPath:key};
 const density=Math.min(im.w/rom.w,im.h/rom.h,e.density?e.density.sourceWidth/rom.w:0,e.density?e.density.sourceHeight/rom.h:0);
 checks.density={passed:density>=4.5,effectiveDensity:density,canvasDensity:Math.min(im.w/rom.w,im.h/rom.h),reason:'Requires unscaled generation source dimensions; enlargement alone is insufficient'};
 const canvas={w:1080,h:336,rgba:Buffer.alloc(1080*336*4)};
 for(const [column,picture] of [rom,read(m.current),im].entries()){const t=resize(picture,360,336);for(let y=0;y<336;y++)for(let x=0;x<360;x++){const k=(y*360+x)*4,d=(y*1080+column*360+x)*4,alpha=t.rgba[k+3]/255,bg=((x>>4)+(y>>4))%2?52:28;for(let c=0;c<3;c++)canvas.rgba[d+c]=Math.round(t.rgba[k+c]*alpha+bg*(1-alpha));canvas.rgba[d+3]=255;}}
 const comparison=`${prefix}-delivery-comparison.png`;fs.writeFileSync(comparison,encodePng(canvas.w,canvas.h,canvas.rgba));checks.comparison={passed:true,path:comparison,columns:['ROM','CURRENT','NEW']};
 const passed=checks.geometry.passed && checks.holesAndLayers.passed,report=`${prefix}-delivery-check.json`;
 fs.writeFileSync(report,JSON.stringify({stage,id:m.id,passed,input,inputSha256:before,output,outputSha256:hash(output),checks,defaultEnabled:false},null,2)+'\n');
 m.deliveryCheck=report;m.deliveryPassed=passed;m.previewEligible=false;m.defaultEnabled=false;if(fix){m.selected=output;m.transparencyRepair={source:input,sourceSha256:before};}fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');
 console.log(`${m.id}: holes ${opaqueBefore}->${opaqueAfter}; delivery ${passed?'PASS':'PENDING'} (${Object.entries(checks).filter(([k,v])=>['geometry','holesAndLayers'].includes(k)&&!v.passed).map(([k])=>k).join(', ')})`);
 if(args.includes('--commit')){execFileSync('git',['-c','core.fsmonitor=false','add','--',file,report]);execFileSync('git',['-c','core.fsmonitor=false','commit','-m',`art: stage ${stage} ${m.id} transparency and delivery audit`],{stdio:'inherit'});}
 if(!passed)failures++;
}
process.exitCode=failures?1:0;
