import type {NesCore} from '../emu/NesCore';
import {NativeAtmosphereRenderer} from './NativeAtmosphereRenderer';
import {NativeSkyLightning} from './NativeSkyLightning';
import {NativeIndustrialEffects} from './NativeIndustrialEffects';
import {loadNativeEffectAtlas} from './NativeEffectAtlas';
interface DepthPlane {stage:number;image:string;view:'side'|'overhead'}
/** Decorative depth only. Native terrain, sprites and HUD are never removed.
 * Pan over a bounded image once; native frame advancement drives atmosphere. */
export class NativeDepthRenderer {
 public overheadLocked=new URLSearchParams(location.search).get('depth')==='v2';
 public placement:{x:number;y:number;w:number;h:number}|null=null;
 public readyStages:number[]=[];
 public changedPixels=0;
 private planes=new Map<number,{image:HTMLCanvasElement;view:DepthPlane['view']}>();
 private layer=document.createElement('canvas');
 private mask=document.createElement('canvas');
 private maskCtx:CanvasRenderingContext2D;
 private maskPixels:ImageData;
 private last:{stage:number;x:number;y:number;dma:number}|null=null;
 private travelX=0;private travelY=0;
 private atmosphere=new NativeAtmosphereRenderer();
 private lightning=new NativeSkyLightning();
 private industrial=new NativeIndustrialEffects();
 constructor(){this.mask.width=256;this.mask.height=240;this.maskCtx=this.mask.getContext('2d')!;this.maskPixels=this.maskCtx.createImageData(256,240);}
 public async load():Promise<void>{
  const response=await fetch('/hdpack/scenes/depth/manifest.json');if(!response.ok)throw Error('远景清单不可用');
  const manifest:{planes:DepthPlane[]}=await response.json();
  await Promise.all(manifest.planes.map(async plane=>{
   // Materialize unchanged RGBA before the first scaled draw, as with effect
   // atlases. Destination readback must not change the source sampling path.
   const [image]=await loadNativeEffectAtlas(plane.image,1,1);
   this.planes.set(plane.stage,{image,view:plane.view});
  }));
  this.readyStages=[...this.planes.keys()].sort();
  await this.lightning.load();
  await this.industrial.load();
 }
 public render(ctx:CanvasRenderingContext2D,core:NesCore,width:number,height:number):void{
  this.changedPixels=0;const scene=core.nativeScene.scene;
  if(!scene?.supported||scene.gameRoutine!==4||![3,4].includes(scene.levelRoutine))return;
  const plane=this.planes.get(scene.stage+1);if(!plane)return;
  if((plane.view==='overhead')!==scene.overhead)return;
  const mask=this.maskPixels.data,p=core.presentation;mask.fill(0);
  for(let y=8;y<232;y++)for(let x=8;x<248;x++){
   const i=y*256+x;
   if(p.backgroundEmpty[i]&&!p.backgroundOpaque[i]&&!p.spriteVisible[i]){mask[i*4+3]=255;this.changedPixels++;}
  }
  if(!this.changedPixels)return;
  this.maskCtx.putImageData(this.maskPixels,0,0);
  if(this.layer.width!==width||this.layer.height!==height){this.layer.width=width;this.layer.height=height;}
  const c=this.layer.getContext('2d')!;c.clearRect(0,0,width,height);c.globalCompositeOperation='source-over';
  this.renderBackdrop(c,core,width,height);
  c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,width,height);
  c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
 }
 /** Read-only camera observation; capture tools can track every native frame
  * without having to paint a full-resolution scene at that frequency. */
 public trackCamera(core:NesCore):void{
  const scene=core.nativeScene.scene;if(!scene?.supported)return;
  if(!this.planes.has(scene.stage+1))return;
  const camera=scene.camera,dma=core.nativeScene.dmaCount;
  if(!this.last||this.last.stage!==scene.stage||dma<this.last.dma){this.travelX=0;this.travelY=0;}
  else if(dma!==this.last.dma){
   const dx=((camera.x-this.last.x+384)%256)-128,dy=((camera.y-this.last.y+360)%240)-120;
   // Discontinuous camera jumps do not become a huge decorative pan.
   if(Math.abs(dx)<=16)this.travelX+=dx;if(Math.abs(dy)<=16)this.travelY+=dy;
  }
  this.last={stage:scene.stage,x:camera.x,y:camera.y,dma};
 }
 /** Also used beneath fully replaced authored foreground modules. */
 public renderBackdrop(c:CanvasRenderingContext2D,core:NesCore,width:number,height:number):void{
  const scene=core.nativeScene.scene;if(!scene?.supported)return;
  const plane=this.planes.get(scene.stage+1);if(!plane||(plane.view==='overhead')!==scene.overhead)return;
  this.trackCamera(core);
  const image=plane.image,overscan=plane.view==='overhead'?1.12:1.28;
  const scale=Math.max(width/image.width,height/image.height)*overscan,dw=image.width*scale,dh=image.height*scale;
  const strength=plane.view==='overhead'?0.035:0.16;
  const x=(width-dw)/2-(this.overheadLocked&&plane.view==='overhead'?0:Math.tanh(this.travelX*strength/256)*(dw-width)/2);
  const y=(height-dh)/2-Math.tanh(this.travelY*strength/240)*(dh-height)/2;
  this.placement={x,y,w:dw,h:dh};
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,x,y,dw,dh);
  this.lightning.render(c,scene.stage+1,core.nativeScene.atmosphereFrame,x,y,dw,dh);
  this.industrial.render(c,scene.stage+1,core.nativeScene.atmosphereFrame,x,y,dw,dh);
  this.atmosphere.render(c,scene.stage+1,core.nativeScene.atmosphereFrame,width,height);
 }
}
