import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';
const source=fs.readFileSync('scripts/split-foreground-layers.mjs','utf8');const read=new Function('fs','zlib',source.slice(source.indexOf('function read('),source.indexOf('const hash='))+';return read;')(fs,zlib);const {encodePng}=await import('../../../scripts/png-utils.mjs');
const report=[];
for(const stage of [3,4,7,8,1,5,2,6]){
 if(fs.existsSync(`public/hdpack/scenes/stage-${stage}-preview-b/manifest.json`)){console.log('existing deployed trial retained',stage);continue;}
 const root=`assets/candidates/rom-foreground/stage-${stage}`,out=`public/hdpack/scenes/stage-${stage}-preview-b`;fs.mkdirSync(out,{recursive:true});const screens=[];
 for(const file of fs.readdirSync(root).filter(x=>/^screen-\d{3}.json$/.test(x))){const m=JSON.parse(fs.readFileSync(root+'/'+file));let full=m.selected;
  if(stage===8){const preferred=m.materialLightingEdit?.output||m.generation?.source;if(preferred&&fs.existsSync(preferred))full=preferred;}
  if(!full||!fs.existsSync(full))continue;
  let fallbackReason='';if(stage===1&&m.id==='screen-017')fallbackReason='末屏多余坡道与原版平地/坑不同，试玩单屏旧图';
  const image=read(full),far=`${out}/${m.id}-far.png`,near=`${out}/${m.id}-near.png`;
  fs.copyFileSync(full,far);
  // Zero-parallax trial: preserve the complete coherent painting in far so no
  // invalid contour mask can punch holes. True independently moving split is deferred.
  fs.writeFileSync(near,encodePng(image.w,image.h,Buffer.alloc(image.w*image.h*4)));
  screens.push({id:m.id,rect:m.rect,far:'/'+far.slice(7),near:'/'+near.slice(7),source:full,sourceFrame:m.frame,sourceSha256:crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex'),fallbackReason,trialOnly:true,splitPending:true,exactGeometryPending:!m.deliveryPassed});
  if(stage===3){const wp=`${root}/${m.id}-water-mask.png`;if(fs.existsSync(wp))fs.copyFileSync(wp,`${out}/${m.id}-water-mask.png`);}
 }
 const manifest={stage,enabled:false,coordinateSpace:'native-camera',parallaxRatio:0,maxParallaxNativePixels:0,audit:17,trialReview:{status:'pending-runtime',criteria:['整关长图风格一致','无纯黑空洞/黑边','实机站位无明显超过2原生像素偏差'],exactGeometryBlocksTrial:false},splitPolicy:'零视差试玩保留整屏同光照画稿；近景暂空，严密独立拆层待试玩后修，不能作为分层验收',screens};
 fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');report.push({stage,screens:screens.length,fallbacks:screens.filter(x=>x.fallbackReason).map(x=>x.id)});console.log('prepared trial',stage,screens.length);
}fs.writeFileSync('assets/candidates/actors-b/audit17-prepared.json',JSON.stringify(report,null,2));
