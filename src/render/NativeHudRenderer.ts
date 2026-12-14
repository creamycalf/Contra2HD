import type {NesCore} from '../emu/NesCore';
interface HudSprite {x:number;y:number;tile:number;attr:number}
interface Crop {image:HTMLImageElement;x:number;y:number;w:number;h:number}
/** The ROM's actual HUD OAM entries choose medal count, palette and visibility. */
export class NativeHudRenderer {
 private art=new Map<number,Crop>();private pattern:{tile:number;signature:string}[]=[];
 constructor(private core:NesCore){core.presentation.canReplaceHud=s=>this.matches(s);}
 private matches(s:HudSprite):boolean {
  return s.tile===0x8d&&s.y===16&&s.attr<=1&&[16,28,40,52].includes(s.x-s.attr*176)&&this.art.has(s.attr)&&this.core.presentation.matchesChrPattern(this.pattern);
 }
 async load():Promise<void>{
  const response=await fetch('/hdpack/hud/manifest.json');if(!response.ok)return;const manifest=await response.json();this.pattern=manifest.chrPattern;
  const image=new Image();image.src=manifest.image;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0);const pixels=c.getImageData(0,0,image.width,image.height).data,cw=image.width/2;
  for(let p=0;p<2;p++){let x1=cw,y1=image.height,x2=-1,y2=-1;for(let y=0;y<image.height;y++)for(let x=0;x<cw;x++)if(pixels[(y*image.width+p*cw+x)*4+3]>=96){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}if(x2>=0)this.art.set(p,{image,x:p*cw+x1,y:y1,w:x2-x1+1,h:y2-y1+1});}
 }
 render(ctx:CanvasRenderingContext2D,widthScale=1):void {
  for(const s of this.core.presentation.replacedHud){const a=this.art.get(s.attr);if(a)ctx.drawImage(a.image,a.x,a.y,a.w,a.h,s.x+4-3*widthScale,s.y+2,6*widthScale,14);}
 }
}
