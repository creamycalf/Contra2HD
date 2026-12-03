import type {NesCore} from '../emu/NesCore';import type {NativeDepthRenderer} from './NativeDepthRenderer';import {registerSceneImage,type SceneRegistrationMesh} from './NativeSceneRegistration';import {nativePaletteMatches} from './NativeTileIdentity';import {loadNativeEffectAtlas} from './NativeEffectAtlas';
interface Row {y:number;fineX:number;fineY:number;tiles:({index:number;signature:string;palette:number[]}|null)[]}
/** Fixed header/floor surrounding the separately scrolled chandelier. Actual
 * complete source rows, not the Boss's X/Y camera, own this continuous frame. */
export class NativeChandelierArena{
 public replacedPixels=0;private bitmap?:HTMLCanvasElement;private rail?:HTMLCanvasElement;private rows=new Map<number,Row[]>();private layer=document.createElement('canvas');private mask=document.createElement('canvas');private mc:CanvasRenderingContext2D;private pixels:ImageData;
 constructor(){this.mask.width=256;this.mask.height=240;this.mc=this.mask.getContext('2d')!;this.pixels=this.mc.createImageData(256,240);}
 async load():Promise<void>{const response=await fetch('/hdpack/scenes/world/stage-4-arena.json');if(!response.ok||!response.headers.get('content-type')?.includes('json'))return;const d:{image:string;mesh:SceneRegistrationMesh;rows:Row[]}=await response.json(),im=new Image();im.src=d.image;await im.decode();this.bitmap=registerSceneImage(im,d.mesh,256,240);[this.rail]=await loadNativeEffectAtlas('/hdpack/bosses/stage-4/chandelier-v3.png',1,1);for(const r of d.rows){const list=this.rows.get(r.y)||[];list.push(r);this.rows.set(r.y,list);}}
 active(core:NesCore):boolean{const s=core.nativeScene.scene;return !!this.bitmap&&!!s?.supported&&s.stage===3&&s.gameRoutine===4&&[3,4].includes(s.levelRoutine)&&core.nativeScene.ram[0x61]===2;}
 render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,w:number,h:number):void{
  this.replacedPixels=0;if(!this.active(core))return;const mask=this.pixels.data;mask.fill(0);const bg=core.nativeBackground;
  for(let y=8;y<232;y++){const r=bg.rows[y];if(!r)continue;const variants=this.rows.get(y)?.filter(v=>v.fineX===r.fineX&&v.fineY===r.fineY);if(!variants?.length)continue;
   for(let col=0;col<32;col++){const signature=bg.tiles[r.tiles[col]]?.signature;if(!signature||!variants.some(v=>{const t=v.tiles[col];return t&&t.index===r.indices[col]&&t.signature===signature&&nativePaletteMatches(signature,t.palette,r.palettes[col]);}))continue;
    for(let x=Math.max(8,col*8-r.fineX);x<Math.min(248,col*8-r.fineX+8);x++){const i=y*256+x;if(!core.presentation.spriteVisible[i]){mask[i*4+3]=255;this.replacedPixels++;}}
   }
  }if(!this.replacedPixels)return;if(this.layer.width!==w||this.layer.height!==h){this.layer.width=w;this.layer.height=h;}const c=this.layer.getContext('2d')!;c.clearRect(0,0,w,h);c.globalCompositeOperation='source-over';depth.renderBackdrop(c,core,w,h);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(this.bitmap!,0,0,w,h);
  // One authored rail continues behind the moving carriage; drawing the
  // body's left/right rail independently would create rectangular joins.
  if(this.rail){c.save();c.beginPath();c.rect(0,32*h/240,w,8*h/240);c.clip();depth.renderBackdrop(c,core,w,h);for(let x=0;x<256;x+=40)c.drawImage(this.rail,this.rail.width*8/152,0,this.rail.width*40/152,this.rail.height*8/56,x*w/256,32*h/240,40*w/256,8*h/240);c.restore();}
  this.mc.putImageData(this.pixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,w,h);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
 }
}
