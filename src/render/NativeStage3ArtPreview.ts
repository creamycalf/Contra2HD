import {NestFloor} from './NestFloor';
import {OverheadLight,overheadCuts} from './OverheadLight';
import { HallWalkway } from './HallWalkway';
import { SideDepth } from './SideDepth';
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
 private gradeCache=new WeakMap<HTMLCanvasElement,Map<string,HTMLCanvasElement>>();
 private waterMasks=new Map<string,Uint8ClampedArray>();
 private nightLighting=false;
 private pass?:CliffPass;
 private walkway?:HallWalkway;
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
 private pieceClips=new Map<Piece,Path2D>();
 private atlas:{rect:Rect;image:HTMLImageElement|HTMLCanvasElement}[]=[];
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
 async ensureReady():Promise<void>{
  if(this.loading)return this.loading;
  this.loading=(async()=>{
   const response=await fetch(`/hdpack/scenes/stage-${this.stage}-preview-b/manifest.json`);
   if(!response.ok)throw Error('第3关预览清单加载失败');
   const manifest=await response.json();
   this.nightLighting=this.stage===3&&manifest.artDirection==='stage3-night-reference';
   this.stage1Material=this.stage===1&&manifest.artDirection==='stage1-original-material';
   if(this.stage1Material){const im=new Image();im.src='/hdpack/scenes/stage13-depth/wall-steel.png';try{await im.decode();}catch{im.src='/hdpack/props/stage1-wall-cannon/raised.png';await im.decode();}this.wallCannon=this.enamel(im);}
   if(this.stage1Material&&manifest.bossArena?.far){const im=new Image();im.src=manifest.bossArena.far;await im.decode();this.stage1BossFar=im;}
   if(manifest.wideUnderlay){const image=new Image();image.src=manifest.wideUnderlay;await image.decode();this.wideUnderlay=image;}
   this.atlas=await Promise.all((manifest.seamAtlas?.tiles||[]).map(async(t:{rect:Rect;image:string})=>{const image=new Image();image.src=t.image;await image.decode();return{rect:t.rect,image};}));
   if(!this.allowUnreviewedForAudit&&manifest.audit!==17&&manifest.styleReview?.status!=='passed')throw Error('本关画稿尚未通过整关风格检查，继续使用旧图');
   if(manifest.audit===17&&manifest.trialReview?.status==='rejected')throw Error('本关试玩审看未通过，继续使用旧图');
   if(manifest.parallaxRatio!==0||manifest.maxParallaxNativePixels!==0)throw Error('隐藏区域尚未补画，当前预览必须使用零视差');
   if([1,3].includes(this.stage)){const levels=await(await fetch('/hdpack/native/levels.json')).json();const ids=this.stage===1?[240,241,242,243]:[62,64,70,71,72,73,74,75,76,77,78];this.nativeObjectModules=ids.map(id=>levels.levels[this.stage-1].modules[id]);}
   this.pieces=[];
   // Limit image decoding concurrency and keep every source below 4096 pixels.
   for(let i=0;i<manifest.screens.length;i+=3){
    const batch=await Promise.all(manifest.screens.slice(i,i+3).map(async(p:Piece)=>{
     const farImage=new Image(),nearImage=new Image();farImage.src=p.far;nearImage.src=p.near;
     await Promise.all([farImage.decode(),nearImage.decode()]);
     if(Math.max(farImage.width,farImage.height,nearImage.width,nearImage.height)>4096)throw Error('预览贴图超过4096');
     const sample=document.createElement('canvas');sample.width=16;sample.height=16;
     const sc=sample.getContext('2d',{willReadFrequently:true})!;sc.drawImage(farImage,0,0,16,16);
     const rgba=sc.getImageData(0,0,16,16).data,rgb=[0,0,0];let left=0,right=0;
     for(let i=0;i<256;i++){for(let c=0;c<3;c++)rgb[c]+=rgba[i*4+c]/256;const v=rgba[i*4]+rgba[i*4+1]+rgba[i*4+2];if(i%16<8)left+=v;else right+=v;}
     if(p.demo){const d=p.demo;d.farImage=new Image();d.nearImage=new Image();d.foliageImage=new Image();d.waterImage=new Image();d.farImage.src=d.fixedFar;d.nearImage.src=d.fixedNear;d.foliageImage.src=d.foliage;d.waterImage.src=d.water;await Promise.all([d.farImage.decode(),d.nearImage.decode(),d.foliageImage.decode(),d.waterImage.decode()]);}
     return {...p,farImage,nearImage,ambient:{rgb,lightX:left>=right?-1:1,luma:rgb.reduce((a,b)=>a+b,0)/3}};
    }));this.pieces.push(...batch);

   }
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
   if(this.nightLighting){await Promise.all([this.atmosphere.loadValley(),this.atmosphere.loadGorge(this.pieces),this.atmosphere.loadCrowns(this.pieces),this.ruptureDebris.load()]);this.quakePieces=(await(await fetch('/hdpack/scenes/world/jungle-quake.json')).json()).pieces;const load=async(name:string)=>{const im=new Image();im.src='/hdpack/scenes/stage-3-night-reference/'+name+'.png';await im.decode();return im;};[this.fractureEdge,this.soil,this.chunkNarrow,this.chunkWide]=await Promise.all([load('fractured-rock-edge'),load('coherent-grass-earth'),load('quake-chunk-32'),load('quake-chunk-64')]);}
   if(this.stage1Material){
    try{await restoreFactoryJoins(this.atlas);}catch{console.warn('厂区接缝画稿不可用，保留原图集');}
    await this.atmosphere.loadFactory(this.atlas,this.pieces);
   }
   if([4,5,7,8].includes(this.stage)){
    const hall=new SideDepth(this.stage);
    try{await hall.load();this.sideDepth=hall;}catch{console.warn('独立图层不可用，保留原画');}
   }
   if(this.stage===4&&this.sideDepth&&this.pieces[4]?.id==='screen-004')this.walkway=new HallWalkway(this.pieces);
   if(this.stage===5&&this.pieces[19]?.id==='screen-019')this.pass=new CliffPass(this.pieces);
   if([4,5,7,8].includes(this.stage))this.side=new SideAtmosphere(this.stage);
   this.ready=true;
  })().catch(error=>{this.error=String(error);this.loading=null;throw error;});return this.loading;
 }
 private cliffLocked(core:NesCore){
  return this.stage===5&&(core.nativeScene.ram[0x27]===11||core.nativeScene.scene?.levelRoutine===4);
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
 private drawAtlas(ctx:CanvasRenderingContext2D,left:number,top:number,w:number,h:number){
  if(this.wideUnderlay){const image=this.wideUnderlay,scale=Math.max(w/image.width,h/image.height);ctx.drawImage(image,(w-image.width*scale)/2,(h-image.height*scale)/2,image.width*scale,image.height*scale);}
  for(const t of this.atlas){const r=t.rect;if(r.x+r.w<=left||r.x>=left+w||r.y+r.h<=top||r.y>=top+h)continue;ctx.drawImage(t.image,r.x-left,r.y-top,r.w,r.h);}
 }
 private paint(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,clip?:Rect,margin=0):void{
  this.nativeCamera(core);const {x:cx,y:cy}=this.camera;
  ctx.save();ctx.scale(w/256,h/240);
  const lo=8-margin,hi=248+margin;
  ctx.beginPath();ctx.rect(lo,8,hi-lo,224);ctx.clip();
  if(clip){ctx.beginPath();ctx.rect(clip.x,clip.y,clip.w,clip.h);ctx.clip();}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(this.atlas.length){
   if(!this.drawHelicopterGround(ctx,core)&&!this.drawFortressGround(ctx,core)){
    this.drawAtlas(ctx,cx,cy,256,240);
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
   const x=1280,y=424,t=core.nativeScene.atmosphereFrame/60;
   const skyX=cx>=x+128?cx-256:cx,skyY=cy>y?cy-240:cy;
   side?.frame(t,skyX,skyY,this.pieces,0);
   this.sideDepth.draw(ctx,skyX,skyY,side?t:0,!!side,margin);
   this.pass.draw(ctx,x,y,this.animationEnabled,side?.clouds,true,margin);
   this.drawnPieces=['screen-015'];
   ctx.restore();return;
  }
  // The legacy presentation beneath remains only where an individual screen
  // was explicitly returned to old art. Do not reject the whole level.
  // The two crushers scroll only the ceiling. Camera Y wraps from 240
  // to 479, while the floor and its adjacent approaches remain fixed.
  const crusher=this.stage===8&&this.pieces.length>=23&&cx+hi>2304&&cx+lo<3200&&cy>=240&&cy<480;
  const terrainY=crusher&&core.nativeScene.ram[0x27]===6?240:cy;
  const clipKey=`${cx}:${terrainY}:${margin}`;
  if(this.clipKey!==clipKey){
   this.pieceClips.clear();
   for(let y=8;y<232;y++){let previous:Piece|undefined,start=lo;
    const band=this.pieces.filter(({rect:r})=>r.y<=y+terrainY&&r.y+r.h>y+terrainY&&r.x<cx+hi&&r.x+r.w>cx+lo);
    for(let x=lo;x<=hi;x++){
     let best:Piece|undefined,score=Infinity;
     if(x<hi)for(const p of band){const r=p.rect,wx=x+cx,wy=y+terrainY;
      if(wx<r.x||wx>=r.x+r.w||wy<r.y||wy>=r.y+r.h)continue;
      if(this.walkway&&wy>=2888&&wx>=792&&p.id==='screen-003')continue;
      if(this.walkway&&wy>=2888&&wx<792&&p.id==='screen-004')continue;
      // Follow the bone contour through the 31-line overlap rather
      // than cutting the entire nest entrance along one scanline.
      if(this.stage===7&&this.sideDepth&&this.pieces[14]){
       if(wy>=2208+4*Math.sin(wx*.17)&&wy<2839+6*Math.sin(wx*.09))continue;
       if(wy>=200&&wy<232){
        const join=215+6*Math.sin(wx*.072)+3*Math.cos(wx*.22);
        if(p.id==='screen-000'?wy>=join:wy<join)continue;
       }
      }
      if(this.stage===7&&wy>=393&&wy<424){
       const join=408+7*Math.sin(wx*.059)+4*Math.sin(wx*.141);
       if(p.id==='screen-001'?wy>=join:wy<join)continue;
      }
      if(this.stage===8&&this.sideDepth&&this.pieces[22]){
       if(p.id==='screen-009'&&wx>1662&&wy>=490&&wy<528)continue;
       if(p.id==='screen-009'&&wy>=506&&wx>1638+(526-wy)*.55&&wy<526)continue;
       if(wx>=1408&&wx<1752&&wy>=526&&wy<610){
        if(p.id!=='screen-007'||wy<566+(wx-1408)*.5)continue;
       }
       // Remove isolated jaw and floor fragments baked into the last
       // registration mask. The live boss is drawn after the scenery.
       if(wx>=3264&&(wy>=665||wx>=3800&&wy>=532))continue;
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
     if(best!==previous||x===hi){if(previous){let path=this.pieceClips.get(previous);if(!path){path=new Path2D();this.pieceClips.set(previous,path);}path.rect(start,y,x-start,1);}start=x;previous=best;}
    }
   }this.clipKey=clipKey;
  }
  const side=this.animationEnabled?this.side:undefined;
  const bossType=this.stage===7?81:this.stage===8?109:0;
  const phase=bossType?core.nativeScene.scene?.enemies?.find(e=>e.type===bossType&&e.state>=3)?.state:0;
  side?.frame(core.nativeScene.atmosphereFrame/60,cx,terrainY,this.pieces,phase);
  this.sideDepth?.draw(ctx,cx,terrainY,side?core.nativeScene.atmosphereFrame/60:0,!!side,margin,this.actorWidthScale);
  if(crusher){
   this.drawCrusher(ctx,cx,cy,core);
   ctx.save();ctx.beginPath();ctx.rect(lo,8,hi-lo,224);
   ctx.rect(2304-cx,8,896,224);ctx.clip('evenodd');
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
   ctx.drawImage(floor??this.sideDepth?.plate(p.farImage,p.id)??demo?.farImage??p.farImage,r.x-cx,r.y-terrainY,r.w,r.h);

   if(this.animationEnabled&&(this.stage===2||this.stage===6))
    this.overhead.draw(ctx,floor?{rect:r,farImage:floor}:p,this.stage,cx,terrainY,core.nativeScene.atmosphereFrame/60);
   if(this.stage===4)side?.turbines(ctx,p.id,r.x-cx,r.y-terrainY,core.nativeScene.atmosphereFrame/60);
   side?.composite(ctx,p.farImage,r.x-cx,r.y-terrainY,r.w,r.h);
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
  if(this.stage===6){
   // Lower the contrast of the ivory path without tinting the players.
   ctx.fillStyle='rgba(15,8,27,.21)';ctx.fillRect(lo,8,hi-lo,224);
  }
  if(this.stage===7&&this.pieces[14])this.sideDepth?.nestPlatforms(ctx,this.pieces[14].farImage,cx,cy);
  if(this.stage===8&&this.pieces[22]&&this.sideDepth){
   // The two ledges continue beyond the right and left edges of plates
   // 007 and 008. Carry the painted rail across the missing world spans.
   const ledge=(index:number,u:number,v:number,width:number,height:number,left:number,top:number)=>{
    if(left+width<cx+lo||left>cx+hi||top+height<cy+8||top>cy+232)return;
    const p=this.pieces[index],im=this.sideDepth!.plate(p.farImage,p.id);
    ctx.drawImage(im,u*im.width/240,v*im.height/224,width*im.width/240,height*im.height/224,left-cx,top-cy,width,height);
   };
   ledge(7,126,121,111,67,1489,673);
   // One landing at world row 544 replaces the two staggered copies
   // painted on the adjacent sloping plates.
   if(cx+hi>1408&&cx+lo<1752&&cy<608&&cy+232>541){
    const rail=this.sideDepth.coreRail(this.pieces[8].farImage);
    for(let x=1408;x<1752;x+=96){
     const width=Math.min(96,1752-x);
     ctx.drawImage(rail,0,0,rail.width*width/96,rail.height,x-cx,541-cy,width,64);
    }
   }
   // On the way down there is a vertical gap between the lower platform
   // and the next camera plate. Fill underneath the lip, including the
   // base of the step, without covering the drop above it.
   if(cx+hi>3072&&cx+lo<3264&&cy>430){
    const wall=this.pieces[21].farImage;
    const k=wall.width/240,l=wall.height/224;
    // Expose one tall run of ribs under the step, with no horizontal
    // seams at the old plate boundaries.
    for(let left=3072;left<3264;left+=64){
     if(left<3200)ctx.drawImage(wall,176*k,6*l,64*k,152*l,left-cx,446-cy,64,152);
     ctx.drawImage(wall,176*k,20*l,64*k,140*l,left-cx,598-cy,64,140);
    }
   }
  }
  // Restore the lip lost to the arena mask on the lower core floor.
  if(this.stage===8&&this.sideDepth&&this.pieces[22]&&cx+hi>3264&&cy+232>=674){
   const im=this.pieces[22].farImage;
   for(let left=3264;left<cx+hi;left+=128)
    ctx.drawImage(im,24*im.width/240,162*im.height/224,128*im.width/240,62*im.height/224,left-cx,674-cy,128,62);
  }
  if(this.stage===8&&this.sideDepth&&this.pieces[21]&&cx+hi>3824){
   // Frame the end of the native boss strip with a recessed column.
   // The animated body and player pass stay above this extension.
   const wall=this.pieces[21].farImage;
   ctx.save();ctx.translate(3824-cx,488-cy);
   ctx.beginPath();ctx.rect(0,0,margin+10,186);ctx.clip();
   ctx.drawImage(wall,148*wall.width/240,0,92*wall.width/240,156*wall.height/224,0,0,92,186);
   const rim=ctx.createLinearGradient(0,0,84,0);
   rim.addColorStop(0,'rgba(15,5,24,.32)');rim.addColorStop(.2,'rgba(17,9,30,.14)');
   rim.addColorStop(1,'rgba(13,6,26,.77)');ctx.fillStyle=rim;ctx.fillRect(0,0,92,224);
   ctx.restore();
  }
  this.walkway?.unions(ctx,cx,cy);
  if(lift!==undefined)this.walkway?.drawLift(ctx,lift);
  this.walkway?.draw(ctx,cx,cy,core.nativeScene.atmosphereFrame/60,side);
  this.pass?.draw(ctx,cx,cy,this.animationEnabled,side?.clouds,!!this.sideDepth,margin);
  ctx.restore();
 }
 private drawCrusher(ctx:CanvasRenderingContext2D,x:number,y:number,core:NesCore){
  const rib=this.pieces[16].farImage,lip=this.pieces[22].farImage;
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
  ctx.save();ctx.beginPath();ctx.rect(2304-x,8,896,176);ctx.clip();
  for(let left=2304;left<3200;left+=128){
   for(let top=bottom-96;top>-96;top-=96)
    strip(rib,80,24,128,96,left,top);
  }
  ctx.restore();
  // IRQ06 repeats the current nametable. The first crusher has an
  // uninterrupted deck even when X wraps into the next painted screen.
  // In the second, module 134 starts with two empty 8-pixel tiles.
  const top=active?194:434-y;
  for(let left=2304;left<3200;left+=32){
   const col=(left/32)%8;
   const broken=active?x>=2560:left>=2560&&left<3072;
   if(broken&&(col===1||col===3||col===5))continue;
   const inset=broken&&col===6?16:0;
   ctx.save();ctx.beginPath();ctx.roundRect(left-x+inset,top,32-inset,240,2);ctx.clip();
   for(let v=top;v<232;v+=80)strip(rib,80+left%128,32,32,80,left,v);
   strip(lip,16+left%128,162,32,11,left,top);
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
 override render(ctx:CanvasRenderingContext2D,core:NesCore,_depth:NativeDepthRenderer,w:number,h:number):void{
  if(!this.enabled||!this.ready||core.nativeScene.scene?.stage!==this.stage-1)return;
  if(!this.actorsOnly)this.paint(ctx,core,w,h);
  this.restoreNativeObjects(ctx,core,w,h);
  this.occlusionDiagnostics=[];
  // Preserve only OAM pixels for actors whose HD replacement is not available.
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
  const pixels=c.getImageData(0,0,canvas.width,canvas.height),d=pixels.data,original=new Uint8ClampedArray(d),ambient=piece.ambient;
  const mean=ambient.rgb.reduce((a,b)=>a+b,0)/3||1,tint=ambient.rgb.map(v=>Math.max(.84,Math.min(1.13,v/mean))),gain=((this.nightLighting||this.stage1Material)?1.12:.82)+Math.min(.29,ambient.luma/255*.7),radius=Math.max(1,Math.round(canvas.height/Math.max(1,nativeHeight)*.65));
  const alpha=(x:number,y:number)=>x<0||y<0||x>=canvas.width||y>=canvas.height?0:original[(y*canvas.width+x)*4+3]/255;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){const k=(y*canvas.width+x)*4;if(!d[k+3])continue;
   const nx=alpha(x-radius,y)-alpha(x+radius,y),ny=alpha(x,y-radius)-alpha(x,y+radius),rim=Math.max(0,nx*ambient.lightX*.6-ny*.8);
   for(let ch=0;ch<3;ch++)d[k+ch]=Math.max(0,Math.min(255,((Math.pow(original[k+ch]/255,(this.nightLighting||this.stage1Material) ? .86 : .91)*255-96)*1.08+96)*tint[ch]*gain+rim*[32,37,25][ch]));
  }
  c.putImageData(pixels,0,0);cache.set(piece.id,canvas);return canvas;
 }
 override renderKnownObjectBackdrop(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,rect:Rect,_depth?:NativeDepthRenderer):boolean{
  if(!this.enabled||!this.ready||core.nativeScene.scene?.stage!==this.stage-1)return false;
  this.paint(ctx,core,w,h,rect);return true;
 }
}
