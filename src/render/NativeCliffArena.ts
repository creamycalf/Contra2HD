import type {NesCore} from '../emu/NesCore';import type {NativeDepthRenderer} from './NativeDepthRenderer';import {nativePaletteMatches} from './NativeTileIdentity';
interface Row {y:number;fineX:number;fineY:number;coarseX:number;coarseY:number;tiles:{index:number;signature:string;palette:number[]}[]}
/** Stage5 IRQ0b's fixed ground is independent of its moving Boss camera. */
export class NativeCliffArena{
 public replacedPixels=0;private bitmap?:HTMLImageElement;private rows=new Map<number,Row[]>();private layer=document.createElement('canvas');private mask=document.createElement('canvas');
 async load():Promise<void>{const r=await fetch('/hdpack/scenes/world/stage-5-arena.json');if(!r.ok||!r.headers.get('content-type')?.includes('json'))return;const d:{image:string;rows:Row[]}=await r.json(),im=new Image();im.src=d.image;await im.decode();this.bitmap=im;this.mask.width=256;this.mask.height=240;for(const row of d.rows){const list=this.rows.get(row.y)||[];list.push(row);this.rows.set(row.y,list);}}
 active(core:NesCore):boolean{const s=core.nativeScene.scene,r=core.nativeScene.ram;return !!this.bitmap&&!!s?.supported&&s.stage===4&&s.gameRoutine===4&&[3,4].includes(s.levelRoutine)&&(r[0x27]===11||s.levelRoutine===4);}
 render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,w:number,h:number):void{
  this.replacedPixels=0;if(!this.active(core))return;const mc=this.mask.getContext('2d')!,mask=mc.createImageData(256,240),bg=core.nativeBackground;
  for(let y=194;y<232;y++){const r=bg.rows[y];if(!r)continue;const variants=this.rows.get(y)?.filter(v=>v.fineX===r.fineX&&v.fineY===r.fineY&&v.coarseX===r.coarseX&&v.coarseY===r.coarseY);if(!variants?.length)continue;for(let col=1;col<31;col++){const signature=bg.tiles[r.tiles[col]]?.signature;if(!signature||!variants.some(v=>{const t=v.tiles[col];return t&&t.index===r.indices[col]&&t.signature===signature&&nativePaletteMatches(signature,t.palette,r.palettes[col]);}))continue;for(let x=col*8;x<col*8+8;x++){const i=y*256+x;if(!core.presentation.spriteVisible[i]){mask.data[i*4+3]=255;this.replacedPixels++;}}}}
  if(!this.replacedPixels)return;if(this.layer.width!==w||this.layer.height!==h){this.layer.width=w;this.layer.height=h;}const c=this.layer.getContext('2d')!;c.clearRect(0,0,w,h);c.globalCompositeOperation='source-over';depth.renderBackdrop(c,core,w,h);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  // The same continuous roof-east source owns the arena floor material.
  // Fixed original y200 surface; no guessed camera accumulation or physics.
  c.drawImage(this.bitmap!,416,772,798,200,0,200*h/240,384*w/256,96*h/240);mc.putImageData(mask,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,w,h);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
 }
}
