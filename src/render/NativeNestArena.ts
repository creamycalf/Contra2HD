import type {NesCore} from '../emu/NesCore';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import {nativePaletteMatches} from './NativeTileIdentity';
interface Row {y:number;fineX:number;fineY:number;tiles:({index:number;signature:string;palette:number[]}|null)[]}
/** Static stage-six nest room. The original IRQ and each displayed source
 * authorize this plane; the animated boss retains its complete native area. */
export class NativeNestArena {
 public replacedPixels=0;private bitmap?:HTMLImageElement;private rows=new Map<number,Row[]>();
 private layer=document.createElement('canvas');private mask=document.createElement('canvas');private mc:CanvasRenderingContext2D;private pixels:ImageData;
 constructor(){this.mask.width=256;this.mask.height=240;this.mc=this.mask.getContext('2d')!;this.pixels=this.mc.createImageData(256,240);}
 async load():Promise<void>{const response=await fetch('/hdpack/scenes/world/stage-6-arena.json');if(!response.ok||!response.headers.get('content-type')?.includes('json'))return;const data:{image:string;rows:Row[]}=await response.json(),image=new Image();image.src=data.image;await image.decode();this.bitmap=image;this.rows.clear();for(const row of data.rows){const list=this.rows.get(row.y)||[];list.push(row);this.rows.set(row.y,list);}}
 active(core:NesCore):boolean {const s=core.nativeScene.scene,r=core.nativeScene.ram;return !!this.bitmap&&!!s?.supported&&s.stage===5&&s.gameRoutine===4&&[3,4].includes(s.levelRoutine)&&r[0x61]===2&&r[0x27]===15;}
 renderBackdrop(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,rect:{x:number;y:number;w:number;h:number},depth?:NativeDepthRenderer):boolean{if(!this.active(core))return false;ctx.save();ctx.beginPath();ctx.rect(rect.x*w/256,rect.y*h/240,rect.w*w/256,rect.h*h/240);ctx.clip();if(depth)depth.renderBackdrop(ctx,core,w,h);ctx.imageSmoothingEnabled=true;ctx.drawImage(this.bitmap!,0,0,w,h);ctx.restore();return true;}
 render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,w:number,h:number):void {
  this.replacedPixels=0;if(!this.active(core))return;const bg=core.nativeBackground,data=this.pixels.data;data.fill(0);
  for(let y=8;y<232;y++){const row=bg.rows[y];if(!row)continue;const variants=this.rows.get(y)?.filter(v=>v.fineX===row.fineX&&v.fineY===row.fineY);if(!variants?.length)continue;
   for(let col=0;col<32;col++){const signature=bg.tiles[row.tiles[col]]?.signature;if(!signature||!variants.some(v=>{const t=v.tiles[col];return t&&t.index===row.indices[col]&&t.signature===signature&&nativePaletteMatches(signature,t.palette,row.palettes[col]);}))continue;
    // Static zero tiles have no used color, so retain a full palette identity
    // check for their decorative backdrop extent as well as exact coordinates.
    if(!/[123]/.test(signature)&&!variants.some(v=>{const t=v.tiles[col];return t&&t.index===row.indices[col]&&t.signature===signature&&t.palette.every((value,i)=>value===row.palettes[col][i]);}))continue;
    for(let x=Math.max(8,col*8-row.fineX);x<Math.min(248,col*8-row.fineX+8);x++){const i=y*256+x;if(!core.presentation.spriteVisible[i]){data[i*4+3]=255;this.replacedPixels++;}}
   }
  }
  if(!this.replacedPixels)return;if(this.layer.width!==w||this.layer.height!==h){this.layer.width=w;this.layer.height=h;}const c=this.layer.getContext('2d')!;c.clearRect(0,0,w,h);c.globalCompositeOperation='source-over';depth.renderBackdrop(c,core,w,h);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(this.bitmap!,0,0,w,h);this.mc.putImageData(this.pixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,w,h);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
 }
}
