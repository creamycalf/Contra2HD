import type {NesCore} from '../emu/NesCore';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import {NativeWorldSceneRenderer} from './NativeWorldSceneRenderer';

interface Rect{x:number;y:number;w:number;h:number}
interface Piece{id:string;rect:Rect;far:string;near:string;farImage:HTMLImageElement;nearImage:HTMLImageElement}

/** Opt-in, direct world-coordinate artwork. No mesh or sampled-image deformation. */
export class NativeStage3ArtPreview extends NativeWorldSceneRenderer {
 public ready=false;
 public error='';
 public animationEnabled=false;
 public camera={x:0,y:0};
 public drawnPieces:string[]=[];
 private pieces:Piece[]=[];
 private loading:Promise<void>|null=null;
 private spriteCanvas=document.createElement('canvas');
 private spritePixels:ImageData;
 constructor(){super();this.spriteCanvas.width=256;this.spriteCanvas.height=240;this.spritePixels=this.spriteCanvas.getContext('2d')!.createImageData(256,240);}
 async ensureReady():Promise<void>{
  if(this.loading)return this.loading;
  this.loading=(async()=>{
   const response=await fetch('/hdpack/scenes/stage-3-preview-b/manifest.json');
   if(!response.ok)throw Error('第3关预览清单加载失败');
   const manifest=await response.json();
   if(manifest.parallaxRatio!==0||manifest.maxParallaxNativePixels!==0)throw Error('隐藏区域尚未补画，当前预览必须使用零视差');
   this.pieces=[];
   // Limit image decoding concurrency and keep every source below 4096 pixels.
   for(let i=0;i<manifest.screens.length;i+=3){
    const batch=await Promise.all(manifest.screens.slice(i,i+3).map(async(p:Piece)=>{
     const farImage=new Image(),nearImage=new Image();farImage.src=p.far;nearImage.src=p.near;
     await Promise.all([farImage.decode(),nearImage.decode()]);
     if(Math.max(farImage.width,farImage.height,nearImage.width,nearImage.height)>4096)throw Error('预览贴图超过4096');
     return {...p,farImage,nearImage};
    }));this.pieces.push(...batch);
   }
   this.ready=true;
  })().catch(error=>{this.error=String(error);this.loading=null;throw error;});return this.loading;
 }
 private nativeCamera(core:NesCore):void{
  const c=core.nativeScene.scene!.camera;
  this.camera={x:c.screenX*256+c.x,y:c.screenY*240+c.y};
 }
 private paint(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,clip?:Rect):void{
  this.nativeCamera(core);const {x:cx,y:cy}=this.camera;
  ctx.save();ctx.scale(w/256,h/240);
  ctx.beginPath();ctx.rect(8,8,240,224);ctx.clip();
  if(clip){ctx.beginPath();ctx.rect(clip.x,clip.y,clip.w,clip.h);ctx.clip();}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  // A painted dark fallback, never the native framebuffer, covers artwork gaps.
  ctx.fillStyle='#071b1d';ctx.fillRect(8,8,240,224);
  this.drawnPieces=[];
  for(const p of this.pieces){const r=p.rect;if(r.x+r.w<cx+8||r.x>cx+248||r.y+r.h<cy+8||r.y>cy+232)continue;
   let left=r.x,right=r.x+r.w,top=r.y,bottom=r.y+r.h;
   for(const q of this.pieces){if(q===p)continue;const s=q.rect;
    if(s.y===r.y&&s.x<r.x&&s.x+s.w>r.x)left=Math.max(left,(s.x+s.w+r.x)/2);
    if(s.y===r.y&&s.x>r.x&&s.x<r.x+r.w)right=Math.min(right,(r.x+r.w+s.x)/2);
    if(s.x===r.x&&s.y<r.y&&s.y+s.h>r.y)top=Math.max(top,(s.y+s.h+r.y)/2);
    if(s.x===r.x&&s.y>r.y&&s.y<r.y+r.h)bottom=Math.min(bottom,(r.y+r.h+s.y)/2);
   }
   ctx.save();ctx.beginPath();ctx.rect(left-cx,top-cy,right-left,bottom-top);ctx.clip();
   // Both layers use the same native coordinates; nonzero parallax is withheld.
   ctx.drawImage(p.farImage,r.x-cx,r.y-cy,r.w,r.h);
   ctx.drawImage(p.nearImage,r.x-cx,r.y-cy,r.w,r.h);
   ctx.restore();this.drawnPieces.push(p.id);
  }
  ctx.restore();
 }
 override render(ctx:CanvasRenderingContext2D,core:NesCore,_depth:NativeDepthRenderer,w:number,h:number):void{
  if(!this.enabled||!this.ready||core.nativeScene.scene?.stage!==2)return;
  this.paint(ctx,core,w,h);
  // Preserve only OAM pixels for actors whose HD replacement is not available.
  const data=this.spritePixels.data;new Uint32Array(data.buffer).set(core.presentation.pixels);
  for(let i=0;i<256*240;i++)data[i*4+3]=core.presentation.spriteVisible[i]?255:0;
  this.spriteCanvas.getContext('2d')!.putImageData(this.spritePixels,0,0);
  ctx.save();ctx.beginPath();ctx.rect(8*w/256,8*h/240,240*w/256,224*h/240);ctx.clip();
  ctx.imageSmoothingEnabled=false;ctx.drawImage(this.spriteCanvas,0,0,w,h);ctx.restore();
  this.replacedPixels=240*224;
 }
 override renderKnownObjectBackdrop(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,rect:Rect,_depth?:NativeDepthRenderer):boolean{
  if(!this.enabled||!this.ready||core.nativeScene.scene?.stage!==2)return false;
  this.paint(ctx,core,w,h,rect);return true;
 }
}
