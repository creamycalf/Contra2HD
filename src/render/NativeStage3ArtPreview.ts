import {loadArtImage} from './loadArtImage';
import {ChuteRelief} from './ChuteRelief';
import {NestFloor} from './NestFloor';
import {OverheadLight,overheadCuts} from './OverheadLight';
import { HallWalkway } from './HallWalkway';
import { SideDepth } from './SideDepth';
import { BaseGate } from './BaseGate';
import { CoreWall } from './CoreWall';
import { LairMouth } from './LairMouth';
import { drawBlast, drawPlume, rehearse } from './Blast';
import { CliffPass } from './CliffPass';
import { SideAtmosphere } from './SideAtmosphere';
import {restoreFactoryJoins} from './FactoryJoins';
import {StageAtmosphere} from './StageAtmosphere';
import {NativeQuakeDebris} from './NativeQuakeDebris';
import {resolveJungleQuake,type QuakePiece,type QuakeState} from '../emu/NativeJungleQuakeResolver';
import {nativeFortressGroundStart} from '../emu/NativeFortressScanlines';
import type {NesCore} from '../emu/NesCore';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import {NativeWorldSceneRenderer} from './NativeWorldSceneRenderer';
import type {NativeActor} from '../emu/NativeSceneReader';
import type {OamTile} from './NativeMetasprites';

interface Rect{x:number;y:number;w:number;h:number}
interface Demo{fixedFar:string;fixedNear:string;foliage:string;water:string;canopyHeight:number;groups:number;farImage:HTMLImageElement;nearImage:HTMLImageElement;foliageImage:HTMLImageElement;waterImage:HTMLImageElement}
interface Piece{id:string;rect:Rect;far:string;near:string;waterMask?:string;fallbackReason?:string;farImage:HTMLImageElement;nearImage:HTMLImageElement;ambient:{rgb:number[];lightX:number;luma:number};demo?:Demo}

/** Opt-in, direct world-coordinate artwork. No mesh or sampled-image deformation. */
export class NativeStage3ArtPreview extends NativeWorldSceneRenderer {
 public ready=false;
 public quakeDiagnostics={states:0,debris:0};
 /** Audit harness only. The playable preview must pass the whole-level style gate. */
 public allowUnreviewedForAudit=false;
 public error='';
 public animationEnabled=false;
 private atmosphere=new StageAtmosphere();
 private nestFloor?:NestFloor;
 private overhead=new OverheadLight();
 private cuts?:ReturnType<typeof overheadCuts>;
 public actorWidthScale=1;
 public actorsOnly=false;
 public camera={x:0,y:0};
 public drawnPieces:string[]=[];
 public occlusionEnabled=true;
 public enemyLightingEnabled=true;
 public occlusionDiagnostics:{slot:number;type:number;code:number;hiddenPixels:number;waterPixels:number}[]=[];
 private readonly gradeLut=new Float64Array(768);
 private gradeCache=new WeakMap<HTMLCanvasElement,Map<string,HTMLCanvasElement>>();
 private waterMasks=new Map<string,Uint8ClampedArray>();
 private nightLighting=false;
 private pass?:CliffPass;
 private walkway?:HallWalkway;
 private gate?:BaseGate;
 private hatchLift=[0,0];private hatchClock=-1;
 private sideDepth?:SideDepth;
 private side?:SideAtmosphere;
 private stage1Material=false;
 private wallCannon:HTMLCanvasElement|null=null;
 private nativeObjectModules:{id:number;chrTiles:number[]}[]=[];
 private stage1BossFar:HTMLImageElement|null=null;
 private supportTops=new Map<number,number>();
 private quakePieces:QuakePiece[]=[];
 private confirmedQuake=new Map<number,QuakeState>();private quakeFrame=-1;
 private breaks=new Map<number,{start:number;y:number}>();
 private lastBreakFrame=-1;
 private ruptureDebris=new NativeQuakeDebris(48,1.5);
 private chunkNarrow?:HTMLImageElement;private chunkWide?:HTMLImageElement;
 private fractureEdge?:HTMLImageElement;private soil?:HTMLImageElement;
 private pieces:Piece[]=[];
 private loading:Promise<void>|null=null;
 private spriteCanvas=document.createElement('canvas');
 private spritePixels:ImageData;
 private flowCanvas=document.createElement('canvas');
 private clipKey='';
 private spans=new Map<number,Array<[Piece,number,number]>>();
 private pieceClips=new Map<Piece,Path2D>();
 private atlas:{rect:Rect;image:HTMLImageElement|HTMLCanvasElement|ImageBitmap}[]=[];
 disposeAtlas(){
  for(const t of this.atlas)if(t.image instanceof ImageBitmap)t.image.close();
  this.atlas=[];
 }
 private wideUnderlay:HTMLImageElement|null=null;
 constructor(public readonly stage=3){super();this.spriteCanvas.width=256;this.spriteCanvas.height=240;this.spritePixels=this.spriteCanvas.getContext('2d')!.createImageData(256,240);}
 // Warm the midtones under the factory lights, preserving recesses and highlights.
 private enamel(image:HTMLImageElement){
  const sheet=document.createElement('canvas');
  sheet.width=image.naturalWidth;sheet.height=image.naturalHeight;
  const c=sheet.getContext('2d')!;c.drawImage(image,0,0);
  const pixels=c.getImageData(0,0,sheet.width,sheet.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   if(!d[i+3])continue;
   const v=(d[i]+2*d[i+1]+d[i+2])/1020,k=4*v*(1-v);
   d[i]+=24*k;d[i+1]+=10*k;d[i+2]+=9*k;
  }
  c.putImageData(pixels,0,0);return sheet;
 }
 async ensureReady(report?:(fraction:number)=>void):Promise<void>{
  if(this.loading)return this.loading;
  this.loading=(async()=>{
   const response=await fetch(`/hdpack/scenes/stage-${this.stage}-preview-b/manifest.json`);
   if(!response.ok)throw Error('第'+this.stage+'关场景清单加载失败');
   const manifest=await response.json();
   this.nightLighting=this.stage===3&&manifest.artDirection==='stage3-night-reference';
   this.stage1Material=this.stage===1&&manifest.artDirection==='stage1-original-material';
   if(this.stage1Material){const im=new Image();im.src='/hdpack/scenes/stage13-depth/wall-steel.png';try{await im.decode();}catch{im.src='/hdpack/props/stage1-wall-cannon/raised.png';await im.decode();}this.wallCannon=this.enamel(im);}
   if(this.stage1Material&&manifest.bossArena?.far){const im=await loadArtImage(manifest.bossArena.far);this.stage1BossFar=im;}
   if(manifest.wideUnderlay){const image=await loadArtImage(manifest.wideUnderlay);this.wideUnderlay=image;}
   const atlas:{rect:Rect;image:HTMLImageElement|HTMLCanvasElement}[]=await Promise.all((manifest.seamAtlas?.tiles||[]).map(async(t:{rect:Rect;image:string})=>{const image=await loadArtImage(t.image);return{rect:t.rect,image};}));
   if(!this.allowUnreviewedForAudit&&manifest.audit!==17&&manifest.styleReview?.status!=='passed')throw Error('本关画稿尚未通过整关风格检查，继续使用旧图');
   if(manifest.audit===17&&manifest.trialReview?.status==='rejected')throw Error('本关试玩审看未通过，继续使用旧图');
   if(manifest.parallaxRatio!==0||manifest.maxParallaxNativePixels!==0)throw Error('隐藏区域尚未补画，当前预览必须使用零视差');
   if([1,3].includes(this.stage)){const levels=await(await fetch('/hdpack/native/levels.json')).json();const ids=this.stage===1?[240,241,242,243]:[62,64,70,71,72,73,74,75,76,77,78];this.nativeObjectModules=ids.map(id=>levels.levels[this.stage-1].modules[id]);}
   this.pieces=[];
   // Limit image decoding concurrency and keep every source below 4096 pixels.
   for(let i=0;i<manifest.screens.length;i+=3){
    const batch=await Promise.all(manifest.screens.slice(i,i+3).map(async(p:Piece)=>{
     const [farImage,nearImage]=await Promise.all([loadArtImage(p.far),loadArtImage(p.near)]);
     if(Math.max(farImage.width,farImage.height,nearImage.width,nearImage.height)>4096)throw Error('预览贴图超过4096');
     const sample=document.createElement('canvas');sample.width=16;sample.height=16;
     const sc=sample.getContext('2d',{willReadFrequently:true})!;sc.drawImage(farImage,0,0,16,16);
     const rgba=sc.getImageData(0,0,16,16).data,rgb=[0,0,0];let left=0,right=0;
     for(let i=0;i<256;i++){for(let c=0;c<3;c++)rgb[c]+=rgba[i*4+c]/256;const v=rgba[i*4]+rgba[i*4+1]+rgba[i*4+2];if(i%16<8)left+=v;else right+=v;}
     if(p.demo){const d=p.demo;[d.farImage,d.nearImage,d.foliageImage,d.waterImage]=await Promise.all([d.fixedFar,d.fixedNear,d.foliage,d.water].map(loadArtImage));}
     return {...p,farImage,nearImage,ambient:{rgb,lightX:left>=right?-1:1,luma:rgb.reduce((a,b)=>a+b,0)/3}};
    }));this.pieces.push(...batch);report?.(.58*this.pieces.length/manifest.screens.length);

   }
   if(this.stage===7){this.chute=new ChuteRelief();await this.chute.load();}
   if(this.stage===6){const floor=new NestFloor();await floor.load();this.nestFloor=floor;}
   if(this.stage===2||this.stage===6)this.cuts=overheadCuts(this.pieces);
   // Authored once from ROM water tiles, not classified by colour each frame.
   for(const p of this.pieces){if(!/^screen-0(09|1[0-3])$/.test(p.id))continue;
    if(this.stage!==3)continue;
    const response=await fetch(this.nightLighting&&p.waterMask?p.waterMask:`/hdpack/scenes/stage-${this.stage}-preview-b/${p.id}-water-mask.png`);
    if(!response.ok||!response.headers.get('content-type')?.includes('image'))continue;
    const image=new Image();image.src=URL.createObjectURL(await response.blob());await image.decode();
    const c=document.createElement('canvas');c.width=p.rect.w;c.height=p.rect.h;const cc=c.getContext('2d',{willReadFrequently:true})!;cc.drawImage(image,0,0,c.width,c.height);
    const pixels=cc.getImageData(0,0,c.width,c.height).data;
    if(this.nightLighting&&manifest.maskEncoding==='luminance')for(let i=0;i<pixels.length;i+=4)pixels[i+3]=pixels[i];
    this.waterMasks.set(p.id,pixels);this.atmosphere.addWater(p,pixels);URL.revokeObjectURL(image.src);
   }
   if(this.nightLighting){await Promise.all([this.atmosphere.loadValley(),this.atmosphere.loadGorge(this.pieces),this.atmosphere.loadCrowns(this.pieces),this.ruptureDebris.load()]);this.quakePieces=(await(await fetch('/hdpack/scenes/world/jungle-quake.json')).json()).pieces;const load=async(name:string)=>{const im=await loadArtImage('/hdpack/scenes/stage-3-night-reference/'+name+'.png');return im;};[this.fractureEdge,this.soil,this.chunkNarrow,this.chunkWide]=await Promise.all([load('fractured-rock-edge'),load('coherent-grass-earth'),load('quake-chunk-32'),load('quake-chunk-64')]);}
   if(this.stage1Material){
    try{await restoreFactoryJoins(atlas);}catch{console.warn('厂区接缝画稿不可用，保留原图集');}
    await this.atmosphere.loadFactory(atlas,this.pieces);
   }
   this.atlas=atlas;
   // Freeze only the active desktop atlas, after all seam repairs. Avoid
   // pinning hundreds of MB of full-resolution bitmaps in Android WebView.
   if(!new URLSearchParams(location.search).has('mobile')&&typeof createImageBitmap==='function'){
    for(const t of this.atlas){
     try{t.image=await createImageBitmap(t.image)}catch{ /* Keep the original drawing source. */ }
    }
   }
   if([4,5,7,8].includes(this.stage)){
    const hall=new SideDepth(this.stage);
    try{await hall.load();if(this.stage===5)hall.prepareRock(this.pieces[6].farImage);this.sideDepth=hall;}catch{console.warn('独立图层不可用，保留原画');}
   }
   if(this.stage===4)for(const p of this.pieces){
    // Three platform caps were painted short of their original footing.
    // Slide the painted end out and refill the plain span behind it.
    const caps=({'screen-016':[[120.2,112.8,33,16.4],[184,187.5,33,16.4]],'screen-017':[[184.2,181.2,193,16]]} as Record<string,number[][]>)[p.id];
    if(!caps)continue;
    const im=p.nearImage,a=document.createElement('canvas');a.width=im.width;a.height=im.height;
    const c=a.getContext('2d')!,k=im.width/240;c.drawImage(im,0,0);c.scale(k,k);
    for(const [edge,painted,y,h] of caps){
     const dir=edge>painted?1:-1,gap=Math.abs(edge-painted),w=gap+6;
     // [inner..painted] moves by the gap; the joint is far from any panel seam.
     const from=dir>0?painted-w:painted,to=dir>0?edge-w:edge;
     c.clearRect(dir>0?painted:edge,y,gap,h);
     c.drawImage(im,from*k,y*k,w*k,h*k,to,y,w,h);
    }
    (p as {nearImage:CanvasImageSource}).nearImage=a;
   }
   if(this.stage===4&&this.sideDepth)for(const p of this.pieces)
    if(['screen-007'].includes(p.id))(p as {nearImage:CanvasImageSource}).nearImage=this.sideDepth.withoutGuns(p.nearImage,p.rect.y);
   if(this.stage===2){this.gate=new BaseGate(this.pieces);this.gate.prepare(this.actorWidthScale);}
   if(this.stage===8&&this.pieces[20]?.id==='screen-020'){this.coreWall=new CoreWall(this.pieces[20].farImage,this.actorWidthScale);const wall=this.coreWall;rehearse(c=>wall.prepare(c));}
   if(this.stage===5)try{const lair=new LairMouth();await lair.load();this.lair=lair;rehearse(c=>{for(const x of [1440,1504]){lair.behind(c,x,424);lair.front(c,x,424);}});}catch{console.warn('洞口素材不可用');}
   if(this.stage===5)rehearse(c=>{for(const lift of [0,.4,1])this.containerDoor(c,100,80,lift,0);});
   if(this.stage===4&&this.sideDepth&&this.pieces[4]?.id==='screen-004')this.walkway=new HallWalkway(this.pieces);
   if(this.stage===5&&this.pieces[19]?.id==='screen-019')this.pass=new CliffPass(this.pieces);
   if([4,5,7,8].includes(this.stage))this.side=new SideAtmosphere(this.stage);
   // Prepare only this stage. A cached plate uses exactly the same world
   // coordinates and input images as paint(), including the floor light map.
   report?.(.72);
   if(this.stage===7&&this.sideDepth)this.sideDepth.prepareLedges(this.pieces[14].farImage);
   if([2,4,5,6,8].includes(this.stage)){
    for(const [index,p] of this.pieces.entries()){
     if(!p.fallbackReason){
      if(this.stage===2||this.stage===6){
       const farImage=this.nestFloor?.plate(p.farImage,p.rect.y)??p.farImage;
       this.overhead.prepare({rect:p.rect,farImage},this.stage);
      }else if(!(this.stage===4&&index<4)&&!(this.stage===5&&this.pass&&index>=8)&&
        !(this.stage===8&&p.rect.x+p.rect.w<=2304)){
       this.sideDepth?.plate(p.farImage,p.id,p.rect.x,p.rect.y);
      }
     }
     report?.(.72+.27*(index+1)/this.pieces.length);
     await new Promise<void>(resolve=>setTimeout(resolve,0));
    }
   }
   if(this.stage===1)for(const left of [120,24])rehearse(c=>{c.translate(left,140);c.scale(this.actorWidthScale,1);for(let t=0;t<90;t++){drawBlast(c,t,52,17);if(t%3===0)drawBlast(c,t,36,63,.5);}for(let t=0;t<81;t+=9)drawPlume(c,t,15);});
    this.ready=true;report?.(1);
  })().catch(error=>{this.error=String(error);this.loading=null;throw error;});return this.loading;
 }
 private cliffLocked(core:NesCore){
  return this.stage===5&&(core.nativeScene.ram[0x27]===11||core.nativeScene.scene?.levelRoutine===4);
 }
 private leavingCliff(core:NesCore){
  const x=this.camera.x;return core.nativeScene.scene?.levelRoutine===4&&core.nativeScene.ram[0x27]!==11&&x>=1280&&x<=1504;
 }
 /** Scenery in front of the players. The context uses native units. */
 drawForeground(ctx:CanvasRenderingContext2D,core:NesCore){
  if(this.stage!==5||!this.ready||!this.cliffLocked(core))return;
  this.nativeCamera(core);if(this.leavingCliff(core))this.lair?.front(ctx,this.camera.x,424);
 }
 supportsCamera(core:NesCore){
  return !this.cliffLocked(core)||!!(this.pass&&this.sideDepth);
 }
 private nativeCamera(core:NesCore):void{
  const c=core.nativeScene.scene!.camera;
  this.camera={x:c.screenX*256+c.x,y:c.screenY*240+c.y};
 }
 /** Presentation-only side scenery; the ROM's actor activation, camera and
  * first-fire distances are unchanged. No stretched or mirrored pixels. */
 renderWideBackdrop(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number):void{
  this.nativeCamera(core);const scale=h/224,viewWidth=w/scale,left=this.camera.x+128-viewWidth/2,top=this.camera.y+8;
  ctx.save();const gradient=ctx.createLinearGradient(0,0,0,h);gradient.addColorStop(0,'#101a2d');gradient.addColorStop(1,'#071b1d');ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);ctx.scale(scale,scale);
  if(this.walkway||(this.sideDepth&&(this.stage===7||this.stage===8||this.pass))){
   // The live wide view carries the terrain under a transparent actor pass.
   // Keep the native camera origin so the same joint falls under both feet.
   ctx.translate(viewWidth/2-128,-8);
   this.paint(ctx,core,256,240,undefined,Math.max(0,Math.ceil((viewWidth-240)/2)));
   ctx.restore();return;
  }
  if(this.atlas.length){this.drawAtlas(ctx,left,top,viewWidth,224);ctx.restore();return;}
  for(const p of this.pieces){const r=p.rect;if(r.x+r.w<left||r.x>left+viewWidth||r.y+r.h<top||r.y>top+224||p.fallbackReason)continue;
   ctx.drawImage(p.farImage,r.x-left,r.y-top,r.w,r.h);ctx.drawImage(p.nearImage,r.x-left,r.y-top,r.w,r.h);
  }ctx.restore();
 }
 private still?:HTMLCanvasElement;
 private previousX=NaN;private previousY=NaN;
 private stillX=NaN;
 private stillY=NaN;
 private paintAtlas(ctx:CanvasRenderingContext2D,left:number,top:number,w:number,h:number){
  // Cache only the static world crop at the current output resolution.
  // Smoke, leaves, collapse and water still advance every simulation frame.
  const sx=ctx.canvas.width/256,sy=ctx.canvas.height/240;
  if(this.previousX!==left||this.previousY!==top){
   this.previousX=left;this.previousY=top;
   this.drawAtlas(ctx,left,top,w,h);return;
  }
  const layer=this.still??=document.createElement('canvas');
  if(left!==this.stillX||top!==this.stillY||layer.width!==ctx.canvas.width||layer.height!==ctx.canvas.height){
   if(layer.width!==ctx.canvas.width||layer.height!==ctx.canvas.height){
    layer.width=ctx.canvas.width;layer.height=ctx.canvas.height;
   }
   const b=layer.getContext('2d')!;
   b.setTransform(sx,0,0,sy,0,0);b.clearRect(0,0,w,h);
   b.imageSmoothingQuality='medium';this.drawAtlas(b,left,top,w,h);
   this.stillX=left;this.stillY=top;
  }
  ctx.drawImage(layer,0,0,w,h);
 }
 private drawAtlas(ctx:CanvasRenderingContext2D,left:number,top:number,w:number,h:number){
  if(this.wideUnderlay){const image=this.wideUnderlay,scale=Math.max(w/image.width,h/image.height);ctx.drawImage(image,(w-image.width*scale)/2,(h-image.height*scale)/2,image.width*scale,image.height*scale);}
  for(const t of this.atlas){const r=t.rect;if(r.x+r.w<=left||r.x>=left+w||r.y+r.h<=top||r.y>=top+h)continue;ctx.drawImage(this.atmosphere.art.get(t.image),r.x-left,r.y-top,r.w,r.h);
   if(this.stage===1){
    // Remove the dashed scanline baked into the open windows.
    for(const [x,y,w] of [[2349,479,15],[2381,479,32],[2434,479,25],[2478,479,30],[2527,479,27],[2832,375,13],[2865,375,32],[2917,375,25],[2961,375,30],[3011,375,60],[3011,383,60],[2349,487,15],[2381,487,32],[2434,487,25],[2478,487,30],[2527,487,27]]){
     if(x<r.x||x+w>r.x+r.w||y<r.y+5||y>=r.y+r.h)continue;
     const k=t.image.width/r.w,l=t.image.height/r.h;
     ctx.drawImage(t.image,(x-r.x)*k,(y-r.y-6)*l,w*k,3*l,x-left,y-top-2,w,4);
    }
   }
  }
 }
 private paint(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,clip?:Rect,margin=0):void{
  this.nativeCamera(core);const {x:cx,y:cy}=this.camera;
  ctx.save();ctx.scale(w/256,h/240);
  const lo=8-margin,hi=248+margin;
  ctx.beginPath();ctx.rect(lo,8,hi-lo,224);ctx.clip();
  if(clip){ctx.beginPath();ctx.rect(clip.x,clip.y,clip.w,clip.h);ctx.clip();}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
  if(this.atlas.length){
   if(!this.drawHelicopterGround(ctx,core)&&!this.drawFortressGround(ctx,core)){
    this.atmosphere.art.track(this.atlas.map(t=>({rect:t.rect,images:[t.image]})),cx,cy);
    this.paintAtlas(ctx,cx,cy,256,240);
    // The ascending camera sees below the registered crop for a few frames.
    // Continue the service wall with the existing recessed fascia at native scale.
    if(this.stage1Material&&cx<254&&cy+232>900){
     ctx.save();ctx.beginPath();ctx.rect(38-cx,900-cy,216,42);ctx.clip();
     this.drawAtlas(ctx,cx+192,cy-1,256,240);ctx.restore();
    }
    if(this.stage1Material&&cx+248>854&&cx<1046&&cy+232>907){
     ctx.save();ctx.beginPath();ctx.rect(854-cx,907-cy,192,36);ctx.clip();
     this.drawAtlas(ctx,cx-606,cy-6,256,240);ctx.restore();
    }
    const t=core.nativeScene.atmosphereFrame/60;
    if(this.animationEnabled&&this.stage1Material)this.atmosphere.factory(ctx,t,cx,cy);
    const collapse=this.observeCollapse(core);
    if(this.animationEnabled&&this.nightLighting)this.atmosphere.jungle(ctx,t,cx,cy,this.pieces);
    if(this.animationEnabled&&this.nightLighting)for(const player of core.nativeScene.scene?.players??[])
     if(player.surface===4&&player.state>0)this.atmosphere.wake(ctx,t,cx,cy,player.x,player.y);
    this.drawForestFoundation(ctx);this.drawNativeCollapse(ctx,core,collapse);
    if(this.animationEnabled&&this.nightLighting)this.atmosphere.grass(ctx,t,cx,cy,collapse);
   }
   // Reserve the highest contrast for sprites and HUD, including backdrop repairs.
   if(this.animationEnabled&&(this.stage1Material||this.nightLighting)){
    ctx.fillStyle=this.stage1Material?'rgba(13,8,26,.16)':'rgba(1,12,24,.10)';
    ctx.fillRect(8,8,240,224);
   }
   ctx.restore();return;
  }
  // IRQ 11 scrolls the boss independently. Its X counter wraps at 256
  // and its Y counter at 240. Unwrap the observed sweep for parallax,
  // keeping the deck at the exact last approach position.
  if(this.pass&&this.sideDepth&&this.cliffLocked(core)){
   const side=this.animationEnabled?this.side:undefined;
   // After the kill the ROM gives the camera back for the walk to the lair.
   const walk=this.leavingCliff(core),x=walk?cx:1280,y=424,t=core.nativeScene.atmosphereFrame/60;
   const skyX=!walk&&cx>=x+128?cx-256:cx,skyY=cy>y?cy-240:cy;
   side?.frame(t,skyX,skyY,this.pieces,0);
   this.sideDepth.draw(ctx,skyX,skyY,side?t:0,!!side,margin);
   this.pass.draw(ctx,x,y,this.animationEnabled,side?.clouds,true,margin);
   if(walk)this.lair?.behind(ctx,x,y);
   this.drawnPieces=['screen-015'];
   ctx.restore();return;
  }
  // The legacy presentation beneath remains only where an individual screen
  // was explicitly returned to old art. Do not reject the whole level.
  // The two crushers scroll only the ceiling. Camera Y wraps from 240
  // to 479, while the floor and its adjacent approaches remain fixed.
  const crusher=this.stage===8&&this.pieces.length>=23&&cx+hi>2256&&cx+lo<3200&&cy>=240&&cy<480;
  const terrainY=crusher&&core.nativeScene.ram[0x27]===6?240:cy;
  const clipKey=`${cx}:${terrainY}:${margin}`;
  if(!(this.stage===7&&this.sideDepth?.hive)&&!(this.stage===8&&this.sideDepth?.hive&&cx+hi<=2304)&&this.clipKey!==clipKey){
   this.pieceClips.clear();
   // Ownership depends only on world coordinates. Reuse full 256-pixel
   // row spans across adjacent camera positions, including boss shake.
   for(let y=8;y<232;y++)for(let block=Math.floor((lo+cx)/256)*256;block<hi+cx;block+=256){
    const key=(y+terrainY)*256+block/256;
    let runs=this.spans.get(key);
    if(!runs){
    runs=[];
    let previous:Piece|undefined,start=block;
    const band=this.pieces.filter(({rect:r})=>r.y<=y+terrainY&&r.y+r.h>y+terrainY&&r.x<block+256&&r.x+r.w>block);
    for(let x=block;x<=block+256;x++){
     let best:Piece|undefined,score=Infinity;
     if(x<block+256)for(const p of band){const r=p.rect,wx=x,wy=y+terrainY;
      if(wx<r.x||wx>=r.x+r.w||wy<r.y||wy>=r.y+r.h)continue;
      // The boss hall ends in a level coping on top of the shaft wall.
      if(this.walkway&&wx>=776&&wx<1016&&(wy<408?p.id==='screen-017':p.id==='screen-018'||p.id==='screen-019'))continue;
      if(this.walkway&&wy>=2888&&wx>=792&&p.id==='screen-003')continue;
      if(this.walkway&&wy>=2888&&wx<792&&p.id==='screen-004')continue;
      if(this.stage===8&&this.sideDepth&&this.pieces[22]){
       // Remove isolated jaw and floor fragments baked into the last
       // registration mask. The live boss is drawn after the scenery.
       if(wx<2304||wx>=3264&&(wy>=665||wx>=3800&&wy>=532))continue;
      }
      // Keep the complete hangar plate between its two door thresholds.
      if(this.stage===2&&p.id==='screen-015'){best=p;break;}
      // Keep the whole last nest room in the locked viewport.
      if(this.stage===6&&p.id==='screen-015'){best=p;break;}
      const cut=this.cuts?.get(p);
      if(cut&&best){
       if(wy<cut[wx-r.x])best=p;
       continue;
      }
      const d=((wx-r.x-r.w/2)/r.w)**2+((wy-r.y-r.h/2)/r.h)**2;
      if(d<score){score=d;best=p;}
     }
     if(best!==previous||x===block+256){if(previous)runs.push([previous,start,x]);start=x;previous=best;}
    }
    this.spans.set(key,runs);
    }
    for(const [piece,a,b] of runs){
     const left=Math.max(lo,a-cx),right=Math.min(hi,b-cx);if(left>=right)continue;
     let path=this.pieceClips.get(piece);if(!path){path=new Path2D();this.pieceClips.set(piece,path);}
     path.rect(left,y,right-left,1);
    }
   }this.clipKey=clipKey;
  }
  const side=this.animationEnabled?this.side:undefined;
  const bossType=this.stage===7?81:this.stage===8?109:0;
  const phase=bossType?core.nativeScene.scene?.enemies?.find(e=>e.type===bossType&&e.state>=3)?.state:0;
  side?.frame(core.nativeScene.atmosphereFrame/60,cx,terrainY,this.pieces,phase);
  if(!this.sideDepth?.covers(cx,terrainY,margin))this.sideDepth?.draw(ctx,cx,terrainY,side?core.nativeScene.atmosphereFrame/60:0,!!side,margin,this.actorWidthScale);
  if(this.sideDepth?.hive&&this.stage===7){
   this.sideDepth.nestPlatforms(ctx,this.pieces[14].farImage,cx,cy);
   this.sideDepth.hive.tower(ctx,core,cy,this.actorWidthScale);
   if(cy<512)this.nativeDetails(ctx,core,cx,cy);
   ctx.restore();return;
  }
  if(this.sideDepth?.hive&&this.stage===8){
   this.sideDepth.hive.unit=this.actorWidthScale;
   this.sideDepth.hive.reactor(ctx,cx,terrainY,this.animationEnabled?core.nativeScene.atmosphereFrame/60:-1);
   if(cx>1248&&cx<1736)this.nativeDetails(ctx,core,cx,cy);
   if(cx+hi<=2304){if(crusher)this.drawCrusher(ctx,cx,cy,core);ctx.restore();return;}
  }
  if(crusher){
   this.drawCrusher(ctx,cx,cy,core);
   ctx.save();ctx.beginPath();ctx.rect(lo,8,hi-lo,224);
   ctx.rect(2304-cx,8,896,224);ctx.clip('evenodd');
  }
  if(this.walkway&&cy+232>2888&&cx+hi>768){
   ctx.save();ctx.translate(768-cx,2888-cy);
   ctx.beginPath();ctx.rect(8,0,240,157);ctx.clip();
   const panel=ctx.createLinearGradient(0,0,0,157);
   panel.addColorStop(0,'#080f17');panel.addColorStop(.44,'#294046');panel.addColorStop(1,'#0b1921');
   ctx.fillStyle=panel;ctx.fillRect(8,0,240,157);
   for(let u=8;u<248;u+=40)for(let v=0;v<157;v+=52){
    ctx.lineWidth=.9;ctx.strokeStyle='#080f12';ctx.strokeRect(u,v,40,52);
    ctx.strokeStyle='#425156';ctx.strokeRect(u+1,v+1,38,50);
    ctx.fillStyle='#92917f';ctx.fillRect(u+3,v+3,1.2,1.2);
   }
   ctx.restore();
  }
  const lift=this.walkway?.lift(core);
  this.drawnPieces=[];
  for(const p of this.pieces){const r=p.rect;if(r.x+r.w<cx+lo||r.x>cx+hi||r.y+r.h<terrainY+8||r.y>terrainY+232)continue;
   if(p.fallbackReason)continue;
   let left=r.x,right=r.x+r.w,top=r.y,bottom=r.y+r.h;
   for(const q of this.pieces){if(q===p)continue;const s=q.rect;
    if(s.y===r.y&&s.x<r.x&&s.x+s.w>r.x)left=Math.max(left,(s.x+s.w+r.x)/2);
    if(s.y===r.y&&s.x>r.x&&s.x<r.x+r.w)right=Math.min(right,(r.x+r.w+s.x)/2);
    if(s.x===r.x&&s.y<r.y&&s.y+s.h>r.y)top=Math.max(top,(s.y+s.h+r.y)/2);
    if(s.x===r.x&&s.y>r.y&&s.y<r.y+r.h)bottom=Math.min(bottom,(r.y+r.h+s.y)/2);
   }
   const ownerClip=this.pieceClips.get(p);if(!ownerClip)continue;
   if(this.walkway&&Number(p.id.slice(-3))<4){
    ctx.save();ctx.clip(ownerClip);
    side?.composite(ctx,p.farImage,r.x-cx,r.y-terrainY,r.w,r.h);
    ctx.restore();this.drawnPieces.push(p.id);continue;
   }
   if(this.pass&&Number(p.id.slice(-3))>=8){this.drawnPieces.push(p.id);continue;}
   ctx.save();ctx.clip(ownerClip);
   // Both layers use the same native coordinates; nonzero parallax is withheld.
   const demo=this.animationEnabled?p.demo:undefined;
   const floor=this.nestFloor?.plate(p.farImage,r.y);
   ctx.drawImage(floor??this.sideDepth?.plate(p.farImage,p.id,r.x,r.y)??demo?.farImage??p.farImage,r.x-cx,r.y-terrainY,r.w,r.h);

   if(this.animationEnabled&&(this.stage===2||this.stage===6))
    this.overhead.draw(ctx,floor?{rect:r,farImage:floor}:p,this.stage,cx,terrainY,core.nativeScene.atmosphereFrame/60);
   if(this.stage===4)side?.turbines(ctx,p.id,r.x-cx,r.y-terrainY,core.nativeScene.atmosphereFrame/60);
   const walled=this.stage===4&&!!this.sideDepth&&Number(p.id.slice(-3))>4&&Number(p.id.slice(-3))<18;
   if(walled){if(side)this.sideDepth!.lamps(ctx,p.id,r.x-cx,r.y-terrainY,core.nativeScene.atmosphereFrame/60);}
   else side?.composite(ctx,p.farImage,r.x-cx,r.y-terrainY,r.w,r.h);
   if(this.walkway&&cy>=1952&&cy<=2880&&cx>=560){
    // Each suspended drum is removed from the ceiling before its fall.
    const y=(cy<=2160?2176:2896)-cy,row=core.nativeBackground.rows[y];
    if(row){
     ctx.beginPath();ctx.rect(lo,8,hi-lo,224);
     for(let col=1;col<31;col++){
      const x=col*8-row.fineX;
      if(x+cx>=816&&x+cx<976&&row.indices[col]===0)ctx.rect(x,y-4,8,24);
     }
     if(cy<=2160)ctx.rect(64,y+26,96,8);
     ctx.clip('evenodd');
    }
   }
   if(lift!==undefined&&(p.id==='screen-009'||p.id==='screen-012')){
    const dock=(p.id==='screen-009'?2080:1360)-terrainY;
    ctx.beginPath();ctx.rect(lo,8,hi-lo,224);
    ctx.rect(8,dock,240,24);ctx.clip('evenodd');
   }
   ctx.drawImage(demo?demo.nearImage:p.nearImage,r.x-cx,r.y-terrainY,r.w,r.h);
   if(demo)this.drawDemo(ctx,p,core.nativeScene.atmosphereFrame,cx,terrainY);
   ctx.restore();this.drawnPieces.push(p.id);
  }
  if(crusher)ctx.restore();
  if(this.stage===2){
   // The bulkhead is painted shut in the static stage-2 registration.
   // Type 13 owns its centre until the destruction routine runs.
   const gate=core.nativeScene.scene?.enemies.find(e=>e.type===13&&e.state>0);
   this.gate?.draw(ctx,cx,cy,core.nativeScene.atmosphereFrame,gate?.state,this.actorWidthScale);
   if(cy<240){
    ctx.save();ctx.translate(0,128-cy);
    ctx.clip(new Path2D('M48 25 H208 L166 144 H90 Z'));
    const shade=ctx.createLinearGradient(0,25,0,144);
    shade.addColorStop(0,'#020407');shade.addColorStop(.65,'#16211d');shade.addColorStop(1,'#28341c');
    ctx.fillStyle=shade;ctx.fillRect(40,25,176,120);
    for(const sign of [-1,1]){
     ctx.save();ctx.translate(128,0);ctx.scale(sign,1);
     ctx.fillStyle='#101615';ctx.fill(new Path2D('M80 25 L24 62 L38 144 H84 Z'));
     ctx.strokeStyle='#646250';ctx.lineWidth=1;ctx.stroke(new Path2D('M24 62 L38 144 M80 25 L38 144'));
     for(let i=0;i<4;i++){ctx.fillStyle='#c88839';ctx.fillRect(32+i*3,64+i*20,3,1);}
     ctx.restore();
    }
    ctx.strokeStyle='#070c0b';for(const v of [66,76,91,112,140]){ctx.beginPath();ctx.moveTo(90,v);ctx.lineTo(166,v);ctx.stroke();}
    ctx.restore();
   }
   ctx.fillStyle='rgba(13,22,31,.31)';ctx.fillRect(lo,8,hi-lo,224);
  }
  if(this.stage===6){
   if(cy<672&&cy+232>608)this.nativeDetails(ctx,core,cx,cy);
   // Lower the contrast of the ivory path without tinting the players.
   ctx.fillStyle='rgba(15,8,27,.21)';ctx.fillRect(lo,8,hi-lo,224);
  }
  if(this.stage===8&&this.pieces[22]&&this.sideDepth){
   // Anchor both steps to the world throughout the descent. Keep the
   // surface at its native height and repeat only the solid wall below.
   if(cx+hi>3072&&cx+lo<3264){
    const wall=this.pieces[16].farImage;
    for(const [left,top,width] of [[3072,432,128],[3200,560,64]]){
     if(top>=cy+232)continue;
     ctx.save();ctx.translate(left-cx,top-cy);
     ctx.beginPath();ctx.rect(0,0,width,736-top);ctx.clip();
     // One continuous sample per riser, matched at its bottom edge.
     const height=736-top-12;
     if(this.sideDepth.hive){
      for(let v=12;v<height+12;v+=58)this.sideDepth.hive.rail(ctx,0,v,width,59,left);
     }else ctx.drawImage(wall,(left===3072?24:152)*wall.width/240,0,width*wall.width/240,wall.height,0,12,width,height);
     ctx.fillStyle='#190e2b55';ctx.fillRect(0,12,width,height);
     this.sideDepth.hive?.rail(ctx,0,0,width,54,left);
     ctx.restore();
    }
   }
  }
  // Restore the lip lost to the arena mask on the lower core floor.
  if(this.stage===8&&this.sideDepth&&this.pieces[22]&&cx+hi>3264&&cy+232>=672){

   for(let left=3264;left<cx+hi;left+=128)
    if(left+128>=cx+lo)this.sideDepth.hive?.rail(ctx,left-cx,672-cy,128,64,left);
  }
  if(this.stage===8)this.coreWall?.draw(ctx,core,cx,cy,phase);
  this.walkway?.unions(ctx,cx,cy);
  if(lift!==undefined)this.walkway?.drawLift(ctx,lift);
  this.walkway?.draw(ctx,cx,cy,core.nativeScene.atmosphereFrame/60,side);
  this.pass?.draw(ctx,cx,cy,this.animationEnabled,side?.clouds,!!this.sideDepth,margin);
  if(this.stage===5&&cx>400&&cx<960)this.nativeDetails(ctx,core,cx,cy);

  ctx.restore();
 }
 // The ROM animates these background objects separately from OAM.
 private chute?:ChuteRelief;
 private coreWall?:CoreWall;private lair?:LairMouth;
 private detailCanvas=document.createElement('canvas');
 private detailPixels=new ImageData(256,240);
 private nativeDetails(ctx:CanvasRenderingContext2D,core:NesCore,cx:number,cy:number){
  const bg=core.nativeBackground,pixels=new Uint32Array(this.detailPixels.data.buffer);
  pixels.fill(0);
  for(let y=8;y<232;y++){
   const row=bg.rows[y];if(!row)continue;
   const wy=y+cy;
   for(let col=0;col<row.indices.length;col++){
    const x=col*8-row.fineX,wx=x+cx,id=row.indices[col];
    if(this.stage===5){
     if(!(wx>=664&&wx<672&&wy>=312&&wy<352||wx>=952&&wx<960&&wy>=488&&wy<528))continue;
    }else if(this.stage===6){
     if(wy<608||wy>=672||wx<24||wx>=232)continue;
    }else if(this.stage===7){
     if(wy<184||wy>=512||!id||id===12||id===13||id>=181)continue;
    }else{
     // Jameera changes its central tiles before each shot.
     if(!(wx>=1504&&wx<1536&&wy>=640&&wy<672||wx>=1696&&wx<1728&&wy>=512&&wy<544))continue;
     if(!(id>=33&&id<=36||id>=115&&id<=136))continue;
    }
    const tile=bg.tiles[row.tiles[col]];if(!tile)continue;
    for(let u=0;u<8;u++){
     if(x+u<8||x+u>=248)continue;
     const sample=tile.pixels[row.fineY*8+u];
     if(!sample&&(this.stage===8||this.stage===6))continue;
     const color=row.palettes[col][sample];
     if(this.stage===6){
      const red=color&255,green=(color>>8)&255;
      if(red>green*2&&red<145)continue;
      pixels[y*256+x+u]=0xff000000|color;
     }else if(this.stage===7){
      pixels[y*256+x+u]=sample+1;
     }else pixels[y*256+x+u]=0xff000000|color;
    }
   }
  }
  // Follow the two inner edges. The cropped outside borders are solid.
  if(this.stage===7)for(let y=8;y<232;y++){
   const start=y*256;
   for(let x=9;x<247;x++){
    const k=start+x;
    if(pixels[k]===1&&!pixels[k-1])pixels[k]=0;
   }
   for(let x=246;x>8;x--){
    const k=start+x;
    if(pixels[k]===1&&!pixels[k+1])pixels[k]=0;
   }
  }
  if(this.stage===7){this.chute?.draw(ctx,pixels,cy);return;}
  if(this.stage===5||this.stage===6){this.paintedDetails(ctx,pixels,cx,cy,core);return;}
  const layer=this.detailCanvas;
  if(layer.width!==256){layer.width=256;layer.height=240;}
  layer.getContext('2d')!.putImageData(this.detailPixels,0,0);
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(this.stage===8){
   const width=32*this.actorWidthScale;
   for(const [x,y] of [[1504,640],[1696,512]]){
    ctx.drawImage(layer,x-cx,y-cy,32,32,x-cx+16-width/2,y-cy,width,32);
   }
  }else ctx.drawImage(layer,0,0);
  ctx.restore();
 }
 private boneStrip?:HTMLCanvasElement;
 /** Straighten two of the rib bones painted on the side wall of this stage. */
 private gateBones():HTMLCanvasElement|undefined{
  if(this.boneStrip)return this.boneStrip;
  const source=this.pieces.find(p=>p.rect.y===574)?.farImage;if(!source)return;
  const c=document.createElement('canvas');c.width=872;c.height=512;const g=c.getContext('2d')!,z=1298/source.width;
  g.imageSmoothingQuality='high';
  for(const [row,x0,y0,x1,y1] of [[0,0,216.6,199.9,303.8],[1,0,308.9,169.1,380.7]]){
   g.save();g.beginPath();g.rect(0,row*256,872,256);g.clip();g.translate(0,row*256+128);g.scale(4,4);
   g.rotate(-Math.atan2(y1-y0,x1-x0));g.translate(-x0,-y0);g.scale(z,z);g.drawImage(source,0,0);g.restore();
  }
  return this.boneStrip=c;
 }
 /** Roll-up side door seen at an angle: frame, lit hold and rising leaf.
  * x,y is the native 8x40 strip; its far jamb is at x+8, the sill at y+41. */
 private containerDoor(c:CanvasRenderingContext2D,x:number,y:number,lift:number,clock:number){
  const l=x-3.4,r=x+7.6,slope=(v:number)=>(v-l)/(r-l)*-9;
  const quad=(a:number,b:number,u=l,w=r)=>{const p=new Path2D();p.moveTo(u,y+a+slope(u));p.lineTo(w,y+a+slope(w));p.lineTo(w,y+b);p.lineTo(u,y+b);p.closePath();return p;};
  c.save();
  // Heavy jambs on the container end.
  c.fillStyle='#0b1411';c.fill(quad(5,42,l-1.6,r+.4));
  const post=c.createLinearGradient(l-2,0,l+1,0);post.addColorStop(0,'#1a2b20');post.addColorStop(.5,'#6d7a52');post.addColorStop(1,'#151f18');
  c.fillStyle=post;c.fillRect(l-1.8,y+7,1.7,35);c.fillStyle='#2a3a2c';c.fillRect(r-.3,y-2,1,44);
  c.save();c.clip(quad(8,41.5));
  // The lit hold behind the leaf: work lamps, ribs and a pale floor.
  const hold=c.createLinearGradient(l,y,r,y+41);hold.addColorStop(0,'#1c130c');hold.addColorStop(.45,'#7a4a1c');hold.addColorStop(1,'#e0a052');
  c.fillStyle=hold;c.fillRect(l,y-4,12,48);
  c.fillStyle='rgba(10,7,5,.6)';for(const u of [2.4,5.4,8.6])c.fillRect(l+u,y-4,1,44);
  c.fillStyle='rgba(8,6,4,.5)';c.fillRect(l,y-4,12,12);
  const lamp=c.createRadialGradient(l+7,y+12,0,l+7,y+12,17);lamp.addColorStop(0,'rgba(255,232,170,.95)');lamp.addColorStop(.3,'rgba(255,184,92,.5)');lamp.addColorStop(1,'rgba(255,150,60,0)');
  c.fillStyle=lamp;c.fillRect(l,y-4,12,44);
  const floor=c.createLinearGradient(0,y+36,0,y+42);floor.addColorStop(0,'#caa468');floor.addColorStop(1,'#6b4a26');c.fillStyle=floor;c.fillRect(l,y+38,12,4);
  // Leaf with the original diagonal stripes, travelling as one plate.
  const bottom=8+34*(1-lift);
  if(lift<1){
   c.save();c.clip(quad(0,bottom));
   c.fillStyle='#0d1c13';c.fillRect(l,y-6,12,50);c.strokeStyle='#3f7348';c.lineWidth=1.9;
   const roll=-34*lift;for(let v=-50;v<90;v+=5){c.beginPath();c.moveTo(l-1,y+v+roll+8);c.lineTo(r+1,y+v+roll);c.stroke();}
   const sheen=c.createLinearGradient(l,0,r,0);sheen.addColorStop(0,'rgba(0,0,0,.45)');sheen.addColorStop(.55,'rgba(150,190,140,.12)');sheen.addColorStop(1,'rgba(0,0,0,.3)');
   c.fillStyle=sheen;c.fillRect(l,y-6,12,50);c.restore();
   if(lift>.02){c.fillStyle='#c9b46a';c.fillRect(l,y+bottom-1.4,12,1.5);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(l,y+bottom,12,2);}
  }
  c.restore();
  if(lift>.02){
   // Light falls out through the doorway onto the next roof, and the
   // warning lamp above the jamb turns while the shutter travels.
   c.save();c.globalCompositeOperation='lighter';
   c.save();c.beginPath();c.rect(r,y+41,44,7);c.clip();c.translate(r,y+41);c.scale(1,.2);
   const spill=c.createRadialGradient(0,0,0,0,0,40);spill.addColorStop(0,`rgba(255,178,86,${.62*lift})`);spill.addColorStop(1,'rgba(255,160,60,0)');
   c.fillStyle=spill;c.fillRect(0,-40,42,80);c.restore();
   c.save();c.translate(r,y+30);c.scale(.6,1);const air=c.createRadialGradient(0,0,0,0,0,24);air.addColorStop(0,`rgba(255,178,86,${.2*lift})`);air.addColorStop(1,'rgba(255,160,60,0)');
   c.fillStyle=air;c.fillRect(0,-24,24,48);c.restore();
   const k=lift<1?.5+.5*Math.sin(clock*.55):.55,g=c.createRadialGradient(0,0,0,0,0,6);
   g.addColorStop(0,`rgba(255,120,40,${.9*k})`);g.addColorStop(1,'rgba(255,80,20,0)');c.translate(r-3,y-6);c.scale(.75,1);c.fillStyle=g;c.fillRect(-6,-6,12,12);c.restore();
  }
  c.restore();
 }
 /** Repaint two live nametable objects with the surrounding materials. The
  * displayed tiles still decide whether, where and how far each one exists. */
 private paintedDetails(ctx:CanvasRenderingContext2D,pixels:Uint32Array,cx:number,cy:number,core:NesCore){
  const count=(x:number,y0:number,y1:number)=>{let n=0;for(let y=Math.max(8,y0);y<Math.min(232,y1);y++)if(pixels[y*256+x])n++;return n;};
  ctx.save();
  if(this.stage===5){
   const clock=core.nativeScene.atmosphereFrame,steps=clock-this.hatchClock;this.hatchClock=clock;
   [[664,312],[952,488]].forEach(([wx,wy],index)=>{
    const x=wx-cx,y=wy-cy;
    if(x< -12||x>248||y>232||y+42<8){if(x>248||y>232)this.hatchLift[index]=0;return;}
    // The striped leaf is the only green in this strip. Its lowest visible
    // line is how far the ROM has raised the shutter.
    let leaf=0;const column=x+5;
    if(column>=8&&column<248&&y+40<=232){
     for(let v=39;v>=0&&!leaf;v--){
      if(y+v<8)break;
      for(let u=column-2;u<=column+1;u++){const p=pixels[(y+v)*256+u],g=(p>>8)&255;if(g>50&&g>(p&255)*1.6&&g>((p>>16)&255)*1.6){leaf=v+1;break;}}
     }
     const target=1-leaf/40,now=this.hatchLift[index];
     this.hatchLift[index]=steps<0||steps>20||this.hatchLift[index]<0?target:now+Math.sign(target-now)*Math.min(Math.abs(target-now),steps*.045);
    }
    this.containerDoor(ctx,x,y,Math.max(0,Math.min(1,this.hatchLift[index])),clock);
   });
   ctx.restore();return;
  }
  const y=608-cy,strip=this.gateBones();
  for(const side of [-1,1]){
   // Innermost column still carrying the live lattice on this side.
   let edge=-1;
   for(let i=0;i<120;i++){const x=128+side*i;if(x>=8&&x<248&&count(x,y,y+64)>=3){edge=x;break;}}
   if(edge<0)continue;
   const wall=side<0?26:230,length=Math.abs(edge-wall);if(length<12)continue;
   ctx.save();ctx.translate(wall,y);ctx.scale(-side,1);
   const back=ctx.createLinearGradient(0,6,0,54);
   back.addColorStop(0,'#16080c00');back.addColorStop(.25,'#16080cdd');back.addColorStop(.8,'#16080cdd');back.addColorStop(1,'#16080c00');
   ctx.fillStyle=back;ctx.fillRect(0,6,length*.8,48);
   for(const [top,size,reach] of [[38,13,.86],[10,15,1],[24,16,.95]]){
    const end=length*reach;
    if(!strip)continue;
    // Four vertebrae repeat from the wall; a joint closes the free end.
    const k=size/215,joint=232*k,span=450*k,radius=size*.46;
    ctx.save();ctx.beginPath();ctx.roundRect(-7,top,end+7,size,radius);ctx.clip();
    for(let x=end-joint-span;x>-span;x-=span)ctx.drawImage(strip,40,290,450,215,x,top,span+.15,size);
    ctx.drawImage(strip,640,35,232,215,end-joint,top,joint,size);
    ctx.fillStyle='#1608143d';ctx.fillRect(-7,top,end+7,size);
    ctx.restore();
   }
   ctx.restore();
  }
  ctx.restore();
 }
 drawNestFloor(c:CanvasRenderingContext2D,w:number,h:number){
  if(!this.sideDepth?.hive||this.camera.y+232<3326)return;
  c.save();c.scale(w/256,h/240);
  const y=3328-this.camera.y;
  c.beginPath();c.rect(8,y,240,Math.max(0,232-y));c.clip();
  for(let x=8;x<248;x+=80)this.sideDepth.hive.beam(c,x,y,80.1);
  c.fillStyle='#c5a887';c.fillRect(8,y,240,1);
  c.restore();
 }
 private drawCrusher(ctx:CanvasRenderingContext2D,x:number,y:number,core:NesCore){
  const rib=this.pieces[16].farImage;
  const strip=(image:HTMLImageElement,u:number,v:number,w:number,h:number,left:number,top:number)=>{
   const k=image.width/240,l=image.height/224;
   ctx.drawImage(image,u*k,v*l,w*k,h*l,left-x,top,w,h);
  };
  // IRQ06 wraps at 240. The displayed nametable, including the frame
  // just before the IRQ ends, gives the bottom of the 32-line cap.
  const row=core.nativeBackground.rows[8];
  const scroll=row?(row.coarseY*8+row.fineY-8+240)%240:y%240;
  const active=core.nativeScene.ram[0x27]===6;
  const bottom=active?32+(240-scroll)%240:272-y;
  // The solid ceiling starts 48 pixels before the first painted screen.
  ctx.save();ctx.beginPath();ctx.rect(2256-x,8,944,176);ctx.clip();
  for(let left=2176;left<3200;left+=128){
   if(left+128<x||left>x+256)continue;
   for(let top=bottom-96;top>-96;top-=96){
    this.sideDepth?.hive?.masonry(ctx,left-x,top,128,96);
    this.sideDepth?.hive?.rail(ctx,left-x,top,128,96,left,true);
   }
  }
  ctx.restore();
  // IRQ06 repeats the current nametable. The first crusher has an
  // uninterrupted deck even when X wraps into the next painted screen.
  // In the second, module 134 starts with two empty 8-pixel tiles.
  const top=active?192:432-y;
  for(let left=2304;left<3200;left+=32){
   if(left+32<x||left>x+256)continue;
   const col=(left/32)%8;
   const broken=active?x>=2560:left>=2560&&left<3072;
   if(broken&&(col===1||col===3||col===5))continue;
   const inset=broken&&col===6?16:0;
   ctx.save();ctx.beginPath();ctx.rect(left-x+inset,top,32-inset+.1,240);ctx.clip();
   for(let v=top;v<232;v+=80)strip(rib,80+left%128,32,32,80,left,v);
   this.sideDepth?.hive?.rail(ctx,left-x,top,32,54,left);
   ctx.restore();
  }
 }
 private drawForestFoundation(ctx:CanvasRenderingContext2D):void{
  if(!this.nightLighting||!this.soil)return;const {x:cx,y:cy}=this.camera;
  const fields=this.pieces.filter(p=>{const n=Number(p.id.slice(-3));return n<=8||n===14||n===15;});
  for(const p of fields){if(p.rect.x+240<cx+8||p.rect.x>cx+248)continue;
   const left=fields.some(q=>q.rect.x===p.rect.x-208)?p.rect.x+16:p.rect.x,right=fields.some(q=>q.rect.x===p.rect.x+208)?p.rect.x+224:p.rect.x+240;
   ctx.save();ctx.beginPath();ctx.rect(left-cx,152-cy,right-left,80);ctx.clip();
   // Start from the same registered artwork; one coherent grass+earth asset
   // replaces the separate soil strip. Material fades before the shore.
   const end=Number(p.id.slice(-3))<=8?1905:3361;
   for(let wx=Math.floor(left/4)*4;wx<right;wx+=4){ctx.globalAlpha=Math.max(0,Math.min(1,(end-wx)/96));ctx.drawImage(this.soil,((wx%240+240)%240)/240*this.soil.width,0,this.soil.width/60,this.soil.height,wx-cx,160-cy,4,72);}
   ctx.restore();
  }
 }
 /** Decode the ROM's named collapse pieces, never infer a surface by colour
  * or by the first collidable tile in a column. Grass CHR is non-solid. */
 private observeCollapse(core:NesCore):QuakeState[]{
  this.supportTops.clear();
  if(!this.nightLighting)return [];
  const cx=this.camera.x,frame=core.nativeBackground.frame,clock=core.nativeScene.atmosphereFrame;
  if(frame<this.quakeFrame||clock<this.lastBreakFrame||cx<3700){
   this.confirmedQuake.clear();this.breaks.clear();
  }
  this.quakeFrame=frame;this.lastBreakFrame=clock;
  if(core.nativeScene.ram[0x61]!==0||core.nativeScene.ram[0x38]!==3||cx<3700||cx>4840){
   this.atmosphere.shock(clock,[]);return [];
  }
  for(const state of resolveJungleQuake(this.quakePieces,core.nativeScene.ram,core.nativeBackground.rows)){
   this.confirmedQuake.set(state.piece.id,state);
   if(state.top===160)this.breaks.delete(state.piece.id);
   else if(!this.breaks.has(state.piece.id))this.breaks.set(state.piece.id,{start:clock,y:160});
  }
  this.atmosphere.shock(clock,this.breaks.values());
  // During repeat-mode the PPU may already clear the next row while
  // the ROM still reports grounded feet. Reconcile only the painted cap.
  const visible=[...this.confirmedQuake.values()].filter(s=>s.piece.x+s.piece.width>cx+8&&s.piece.x<cx+248);
  for(const player of core.nativeScene.scene?.players??[]){
   if(player.state!==2||player.surface!==2||core.nativeScene.ram[0xae+player.slot]!==0)continue;
   const wx=cx+player.x;
   const state=visible.find(s=>wx>=s.piece.x&&wx<s.piece.x+s.piece.width);
   if(!state||state.top===160)continue;
   const top=Math.round((player.y+this.camera.y+20)/8)*8-8;
   if(top>=160&&top<state.top&&state.top-top<=16){
    // Two players may straddle a row update. Keep the closest observed
    // contact to the current block regardless of player enumeration order.
    this.supportTops.set(state.piece.id,Math.max(top,this.supportTops.get(state.piece.id)??top));
   }
  }
  return visible.map(s=>{
   const top=this.supportTops.get(s.piece.id);
   return top===undefined?s:{...s,top,hidden:false};
  });
 }
 // The OAM player pose can lag one shake phase (0/2 px) behind the
 // background. Only reconcile that small discrepancy on a supported pose.
 quakeBootLine(actor:NativeActor):number{
  const wx=this.camera.x+actor.x;
  if(!this.nightLighting||wx<3968||wx>=4840||this.camera.x<3700||this.camera.x>4840)return 20;
  const piece=this.quakePieces.find(p=>p.x<=wx&&wx<p.x+p.width);
  const state=piece&&this.confirmedQuake.get(piece.id);
  const support=piece&&this.supportTops.get(piece.id);
  if(piece&&support===undefined&&(!state||state.hidden||state.top>=224))return 20;
  const line=(support??state?.top??160)+8-this.camera.y-actor.y;
  return Math.abs(line-20)<=2?line:20;
 }
 private drawNativeCollapse(ctx:CanvasRenderingContext2D,core:NesCore,states:QuakeState[]):void{
  if(!this.nightLighting)return;
  const cx=this.camera.x,cy=this.camera.y,clock=core.nativeScene.atmosphereFrame;
  this.quakeDiagnostics={states:states.length,debris:0};this.ruptureDebris.observe(states,core.nativeScene.atmosphereFrame);
  for(const {piece,top,hidden} of states){
   if(top===160)continue;
   // A native 64px piece can straddle two registered screen crops.
   // Draw contiguous source spans rather than dropping that whole piece.
   for(let left=piece.x;left<piece.x+piece.width;){
    const p=this.pieces.filter(p=>p.rect.y===8&&left>=p.rect.x&&left<p.rect.x+240).sort((a,b)=>b.rect.x-a.rect.x)[0];if(!p)break;
    const right=Math.min(piece.x+piece.width,p.rect.x+240),width=right-left;
    ctx.save();ctx.beginPath();ctx.rect(left-cx,148-cy,width,92);ctx.clip();ctx.drawImage(p.farImage,p.rect.x-cx,8-cy,240,224);
    const mix=this.animationEnabled?this.atmosphere.valleyWeight(cx):0;
    if(mix){ctx.globalAlpha=mix;this.atmosphere.mountain(ctx,core.nativeScene.atmosphereFrame/60,cx,cy);ctx.globalAlpha=1;}
    if(!hidden&&top<232+cy&&!this.chunkNarrow){const scale=p.nearImage.width/240;ctx.drawImage(p.nearImage,(left-p.rect.x)*scale,148*scale,width*scale,76*scale,left-cx,top+4-cy,width,76);}
    ctx.restore();left=right;
   }
  }
  for(const {piece,top,hidden} of states){if(top===160||hidden||top>=232+cy)continue;const im=piece.width>32?this.chunkWide:this.chunkNarrow;if(!im)continue;
   ctx.save();
   if(this.animationEnabled)this.atmosphere.shakeFace(ctx,top+8-cy);
   ctx.drawImage(im,piece.x-cx-1,top+6-cy,piece.width+2,84);
   ctx.restore();
  }
  if(this.fractureEdge){const seen=new Set<number>(),topAt=(x:number)=>states.find(s=>x>=s.piece.x&&x<s.piece.x+s.piece.width)?.top??160;
   for(const {piece} of states)for(const x of [piece.x,piece.x+piece.width]){if(seen.has(x)||x<cx+8||x>cx+248)continue;seen.add(x);const a=topAt(x-1),b=topAt(x),y=Math.min(a,b)+6,height=Math.min(232+cy,Math.max(a,b)+6)-y;if(height<4)continue;
    const im=this.fractureEdge;
    // The authored edge occupies the middle fifth of its transparent sheet.
    ctx.save();if(this.animationEnabled)this.atmosphere.shakeFace(ctx,y-cy);ctx.translate(x-cx,y-cy);if(a<b)ctx.scale(-1,1);
    const offset=.04+.08*(1+Math.sin(x));
    // Follow the broken strata on the landward side. A rectangular
    // crop here leaves a straight dark strip beside each lowered slab.
    ctx.beginPath();ctx.moveTo(-6,3);
    for(let j=3;j<height;j+=1.5){
     const taper=Math.min(1,(j-3)/5,(height-j)/6);
     ctx.lineTo(1+taper*(5+2*Math.sin(j*.65+x)+Math.cos(j*2)),j);
    }
    ctx.lineTo(1,height);ctx.lineTo(-6,height);ctx.closePath();ctx.clip();
    ctx.drawImage(im,im.width*.34,im.height*offset,im.width*.30,im.height*.78,-7,0,19,82);
    if(this.animationEnabled)this.atmosphere.fault(ctx,x,height);
    ctx.restore();
   }
  }
  // A soft contact shadow is confined to the actual supporting block.
  for(const player of core.nativeScene.scene?.players??[]){
   if(!player.visible||player.state!==2||player.surface!==2||core.nativeScene.ram[0xae+player.slot])continue;
   const wx=cx+player.x;
   const block=states.find(s=>!s.hidden&&wx>=s.piece.x&&wx<s.piece.x+s.piece.width);
   if(!block||Math.abs(player.y+20+cy-block.top-8)>2)continue;
   ctx.save();ctx.beginPath();ctx.rect(block.piece.x-cx,block.top+5-cy,block.piece.width,6);ctx.clip();
   ctx.translate(player.x,block.top+8-cy);ctx.scale(1,.23);
   const shade=ctx.createRadialGradient(0,0,0,0,0,10);
   shade.addColorStop(0,'rgba(6,14,12,.65)');shade.addColorStop(1,'rgba(6,14,12,0)');
   ctx.fillStyle=shade;ctx.fillRect(-10,-10,20,20);ctx.restore();
  }
  if(this.animationEnabled)for(const {piece} of states){
   const event=this.breaks.get(piece.id);
   if(event)this.atmosphere.rockfall(ctx,clock-event.start,piece.x-cx,event.y-cy,piece.width,piece.id);
  }
  if(this.animationEnabled)this.atmosphere.scree(ctx,cx,cy);
  for(const state of states)if(this.ruptureDebris.draw(ctx,state,core.nativeScene.atmosphereFrame,cx,cy,256,240))this.quakeDiagnostics.debris++;
 }
 /** The helicopter scrolls independently above the IRQ split. bank-f writes
  * PPUADDR $2240 and horizontal scroll zero for the fixed rooftop below it.
  * Sample that actual displayed row; never move the arena with the aircraft. */
 private drawHelicopterGround(ctx:CanvasRenderingContext2D,core:NesCore):boolean{
  if(!this.stage1Material||!this.stage1BossFar||core.nativeScene.ram[0x50]!==0||core.nativeScene.ram[0x27]!==1)return false;
  ctx.drawImage(this.stage1BossFar,8,8,240,224);
  if(this.animationEnabled)this.atmosphere.factory(ctx,core.nativeScene.atmosphereFrame/60,3072,224,true);
  const rows=core.nativeBackground.rows;
  for(let y=9;y<232;y++){
   const row=rows[y],previous=rows[y-1];
   if(!row||!previous||row.coarseY!==18||row.coarseY*8+row.fineY===(previous.coarseY*8+previous.fineY+1)%240)continue;
   ctx.save();ctx.beginPath();ctx.rect(8,y+8,240,224-y);ctx.clip();
   // Native IRQ starts at tile row18 (world Y384), with the PPU fine-Y
   // latency observed on this frame. The observer records the pre-fetch fine-Y phase.
   this.drawAtlas(ctx,3072,384+row.fineY-y,256,240);ctx.restore();break;
  }
  return true;
 }
 private drawFortressGround(ctx:CanvasRenderingContext2D,core:NesCore):boolean{
  if(!this.nightLighting||core.nativeScene.ram[0x61]!==2||![7,8].includes(core.nativeScene.ram[0x27]))return false;
  const p=this.pieces.find(p=>p.id==='screen-025');if(!p)return false;
  const start=nativeFortressGroundStart(core.nativeBackground.rows,core.nativeScene.ram);
  const cx=core.nativeScene.ram[0x63]*256+core.nativeScene.ram[0xfa];
  ctx.drawImage(p.farImage,p.rect.x-cx,8,248-(p.rect.x-cx),224);
  if(start<232){ctx.save();ctx.beginPath();ctx.rect(8,start,240,232-start);ctx.clip();const first=core.nativeBackground.rows[start]!,scale=p.nearImage.width/240,sy=152+first.fineY;
   ctx.drawImage(p.nearImage,0,sy*scale,1136,(224-sy)*scale,p.rect.x-cx,start,248-(p.rect.x-cx),224-sy);ctx.restore();}
  return true;
 }
 private drawDemo(ctx:CanvasRenderingContext2D,p:Piece,frame:number,cx:number,cy:number):void{
  const d=p.demo!,r=p.rect,seconds=frame/60,cell=r.w/d.groups;
  for(let i=0;i<d.groups;i++){
   const pivotX=r.x+(i+.5)*cell-cx,pivotY=r.y+80-cy;
   const angle=Math.sin(seconds*2*Math.PI/(3.8+i*.19)+i*1.13)*.009;
   ctx.save();ctx.translate(pivotX,pivotY);ctx.rotate(angle);
   ctx.drawImage(d.foliageImage,i*d.foliageImage.width/d.groups,0,d.foliageImage.width/d.groups,d.canopyHeight/r.h*d.foliageImage.height,-cell/2,-80,cell,d.canopyHeight);ctx.restore();
  }
  if(this.flowCanvas.width!==r.w||this.flowCanvas.height!==r.h){this.flowCanvas.width=r.w;this.flowCanvas.height=r.h;}
  const c=this.flowCanvas.getContext('2d')!;c.clearRect(0,0,r.w,r.h);c.globalCompositeOperation='source-over';
  for(let layer=0;layer<2;layer++)for(let i=0;i<32;i++){
   const x=((i*47+seconds*(layer?7:12))%(r.w+32))-16,y=145+(i*19+layer*7)%78;
   c.strokeStyle=layer?'rgba(129,216,241,.16)':'rgba(216,242,248,.13)';c.lineWidth=.35;c.beginPath();c.moveTo(x,y);c.lineTo(x+8+(i%7),y+.45*Math.sin(seconds+i));c.stroke();
  }
  c.globalCompositeOperation='destination-in';c.drawImage(d.waterImage,0,0,r.w,r.h);c.globalCompositeOperation='source-over';
  ctx.drawImage(this.flowCanvas,r.x-cx,r.y-cy,r.w,r.h);
 }
 private frameBackdrop?:HTMLCanvasElement;
 override render(ctx:CanvasRenderingContext2D,core:NesCore,_depth:NativeDepthRenderer,w:number,h:number):void{
  if(!this.enabled||!this.ready||core.nativeScene.scene?.stage!==this.stage-1)return;
  if(!this.actorsOnly&&[2,3,4,6].includes(this.stage)){
   // Keep a clean copy before actors and the moving gun masks are drawn.
   const layer=this.frameBackdrop??=document.createElement('canvas');
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   const bg=layer.getContext('2d')!;
   bg.clearRect(0,0,w,h);this.paint(bg,core,w,h);
   ctx.drawImage(layer,0,0);
  }else if(!this.actorsOnly)this.paint(ctx,core,w,h);
  this.restoreNativeObjects(ctx,core,w,h);
  this.occlusionDiagnostics=[];
  // Preserve only OAM pixels for actors whose HD replacement is not available.
  const visible=core.presentation.spriteVisible;
  if(visible.indexOf(1)<0){this.replacedPixels=240*224;return}
  const data=this.spritePixels.data;new Uint32Array(data.buffer).set(core.presentation.pixels);
  for(let i=0;i<256*240;i++)data[i*4+3]=core.presentation.spriteVisible[i]?255:0;
  this.spriteCanvas.getContext('2d')!.putImageData(this.spritePixels,0,0);
  ctx.save();ctx.beginPath();ctx.rect(8*w/256,8*h/240,240*w/256,224*h/240);ctx.clip();
  ctx.imageSmoothingEnabled=false;ctx.drawImage(this.spriteCanvas,0,0,w,h);ctx.restore();
  this.replacedPixels=240*224;
 }
 /** Preserve known dynamic background modules until a complete HD pose matches.
  * Identity comes from all sixteen displayed native tile indices, never RGB. */
 private restoreNativeObjects(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number):void{
  if(!this.nativeObjectModules.length)return;
  const bg=core.nativeBackground,d=this.spritePixels.data;d.fill(0);const raised:{x:number;y:number}[]=[];
  for(let y=8;y<232;y++){const row=bg.rows[y];if(!row||row.fineY!==0)continue;
   for(let col=-(row.coarseX%4);col<32;col+=4){

    const module=this.nativeObjectModules.find(m=>m.chrTiles.every((tile,i)=>{const r=bg.rows[y+Math.floor(i/4)*8];const k=col+i%4;return r&&r.fineY===0&&(r.indices[k]??r.edges?.find(e=>e.col===k)?.index)===tile;}));if(!module)continue;
    if(this.stage===1&&this.wallCannon&&(module.id===242||module.id===243)){if(!raised.some(p=>Math.abs(p.x-(col*8-row.fineX))<1&&Math.abs(p.y-y)<64))raised.push({x:col*8-row.fineX,y});continue;}
    if(this.stage===1&&[240,241].includes(module.id)&&raised.some(p=>Math.abs(p.x-(col*8-row.fineX))<1&&y>=p.y&&y<p.y+64))continue;
    for(let dy=0;dy<32&&y+dy<232;dy++){const r=bg.rows[y+dy];if(!r)continue;
     for(let dx=0;dx<32;dx++){const c=col+Math.floor(dx/8),x=col*8-row.fineX+dx;if(x<8||x>=248)continue;const tile=bg.tiles[r.tiles[c]],sample=tile?.pixels[r.fineY*8+dx%8];if(!sample)continue;const value=r.palettes[c][sample],k=((y+dy)*256+x)*4;d[k]=value&255;d[k+1]=value>>8&255;d[k+2]=value>>16&255;d[k+3]=255;}
    }
   }
  }
  this.spriteCanvas.getContext('2d')!.putImageData(this.spritePixels,0,0);ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(this.spriteCanvas,0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.beginPath();ctx.rect(w*8/256,h*8/240,w*240/256,h*224/240);ctx.clip();ctx.scale(w/256,h/240);
  for(const p of raised){
   ctx.save();ctx.translate(p.x,p.y);
   ctx.scale(1,.22);
   const shade=ctx.createRadialGradient(20,287,3,20,287,19);
   shade.addColorStop(0,'rgba(14,7,16,.88)');shade.addColorStop(1,'rgba(14,7,16,0)');
   ctx.fillStyle=shade;ctx.fillRect(0,267,40,40);ctx.restore();
   ctx.imageSmoothingQuality='high';
   // The upper 16 lines of the two-module registration are empty in the ROM.
   ctx.save();ctx.shadowColor='rgba(19,10,29,.58)';
   ctx.shadowBlur=2*w/256;ctx.shadowOffsetX=1.5*w/256;ctx.shadowOffsetY=h/240;
   ctx.drawImage(this.wallCannon!,p.x,p.y+16,32,48);ctx.restore();
  }
  ctx.restore();
 }
 /** Clip only this HD sprite; repainting scenery afterwards would wrongly cover
  * a foreground player that was already drawn behind the same enemy. */
 clipBehindBackground(ctx:CanvasRenderingContext2D,core:NesCore,actor:NativeActor,tiles:OamTile[]):void{
  if(!this.occlusionEnabled)return;
  const behind=tiles.filter(t=>t.attr&0x20);
  // The ROM has separate half-body water poses (two tiles, rather than the
  // standing four-tile body). Their lower body belongs beneath the water even
  // when that pose does not also set the OAM background-priority bit.
  const swimming=actor.kind==='enemy'&&actor.type===3&&[55,56,57].includes(actor.code);
  if(!behind.length&&!swimming)return;
  const blocked=new Uint8Array(256*240);let hiddenPixels=0,waterPixels=0;
  const waterAt=(x:number,y:number)=>{
   for(const p of this.pieces){const mask=this.waterMasks.get(p.id);if(!mask)continue;
    const wx=x+this.camera.x-p.rect.x,wy=y+this.camera.y-p.rect.y;
    if(wx>=0&&wy>=0&&wx<p.rect.w&&wy<p.rect.h&&mask[(Math.floor(wy)*p.rect.w+Math.floor(wx))*4+3]>96)return true;
   }return false;
  };
  for(const t of behind)for(let y=Math.max(8,t.y+1);y<Math.min(232,t.y+17);y++)for(let x=Math.max(8,t.x);x<Math.min(248,t.x+8);x++){
   const water=waterAt(x,y);
   const i=y*256+x;if(!blocked[i]&&(core.presentation.backgroundOpaque[i]||water)){blocked[i]=1;hiddenPixels++;if(water)waterPixels++;}
  }
  if(!hiddenPixels)return;
  const path=new Path2D();for(let y=8;y<232;y++){let start=8;for(let x=8;x<=248;x++)if(x===248||blocked[y*256+x]){if(x>start)path.rect(start,y,x-start,1);start=x+1;}}
  ctx.clip(path);this.occlusionDiagnostics.push({slot:actor.slot,type:actor.type,code:actor.code,hiddenPixels,waterPixels});
 }
 coverTreeShooter(ctx:CanvasRenderingContext2D,core:NesCore,actor:NativeActor){
  const {x,y}=actor,{x:cx,y:cy}=this.camera;
  ctx.save();ctx.beginPath();ctx.rect(x-13,y+1,26,16);ctx.clip();
  if(this.animationEnabled)this.atmosphere.canopy(ctx,core.nativeScene.atmosphereFrame/60,cx,cy,this.pieces);
  else for(const p of this.pieces)if(p.rect.x<=x+cx&&p.rect.x+240>x+cx){ctx.drawImage(p.nearImage,p.rect.x-cx,8-cy,240,224);break;}
  ctx.restore();
 }
 enemyImage(image:HTMLCanvasElement,actor:Pick<NativeActor,'x'|'y'>,nativeHeight:number):HTMLCanvasElement{
  if(!this.enemyLightingEnabled)return image;
  const wx=actor.x+this.camera.x,wy=actor.y+this.camera.y;
  const candidates=this.pieces.filter(p=>wx>=p.rect.x&&wx<p.rect.x+p.rect.w&&wy>=p.rect.y&&wy<p.rect.y+p.rect.h);
  const piece=candidates.sort((a,b)=>Math.abs(wx-a.rect.x-a.rect.w/2)-Math.abs(wx-b.rect.x-b.rect.w/2))[0];if(!piece)return image;
  let cache=this.gradeCache.get(image);if(!cache){cache=new Map();this.gradeCache.set(image,cache);}const old=cache.get(piece.id);if(old)return old;
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0);
  const pixels=c.getImageData(0,0,canvas.width,canvas.height),d=pixels.data,ambient=piece.ambient;
  const mean=ambient.rgb.reduce((a,b)=>a+b,0)/3||1,tint=ambient.rgb.map(v=>Math.max(.84,Math.min(1.13,v/mean))),gain=((this.nightLighting||this.stage1Material)?1.12:.82)+Math.min(.29,ambient.luma/255*.7),radius=Math.max(1,Math.round(canvas.height/Math.max(1,nativeHeight)*.65));
  // Alpha is never written. Read it in place and evaluate the nonlinear
  // colour curve just once for each of the 256 input intensities.
  const lut=this.gradeLut,gamma=(this.nightLighting||this.stage1Material) ? .86 : .91;
  for(let i=0;i<256;i++){
   const base=(Math.pow(i/255,gamma)*255-96)*1.08+96;
   lut[i]=base*tint[0]*gain;lut[256+i]=base*tint[1]*gain;lut[512+i]=base*tint[2]*gain;
  }
  const w=canvas.width,h=canvas.height,dx=radius*4,dy=dx*w;
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
   if(!d[k+3])continue;
   const nx=(x>=radius?d[k+3-dx]:0)-(x+radius<w?d[k+3+dx]:0);
   const ny=(y>=radius?d[k+3-dy]:0)-(y+radius<h?d[k+3+dy]:0);
   const rim=Math.max(0,nx*ambient.lightX*.6-ny*.8)/255;
   d[k]=lut[d[k]]+rim*32;d[k+1]=lut[256+d[k+1]]+rim*37;d[k+2]=lut[512+d[k+2]]+rim*25;
  }
  c.putImageData(pixels,0,0);cache.set(piece.id,canvas);return canvas;
 }
 override renderKnownObjectBackdrop(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,rect:Rect,_depth?:NativeDepthRenderer):boolean{
  if(!this.enabled||!this.ready||core.nativeScene.scene?.stage!==this.stage-1)return false;
  if(this.frameBackdrop&&!this.actorsOnly&&this.frameBackdrop.width===w&&this.frameBackdrop.height===h){
   const x=rect.x*w/256,y=rect.y*h/240,width=rect.w*w/256,height=rect.h*h/240;
   ctx.drawImage(this.frameBackdrop,x,y,width,height,x,y,width,height);
   return true;
  }
  this.paint(ctx,core,w,h,rect);return true;
 }
}

