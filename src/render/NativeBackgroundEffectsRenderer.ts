import type {NesCore} from '../emu/NesCore';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
interface Effect {stage:number;enemyType?:number;signature:string;palette:number[];image:string;crop?:{sx:number;sy:number;sw:number;sh:number};offsetX?:number;width?:number;restoreBackdrop?:boolean}
/** Native background effects are displayed PPU geometry, not OAM sprites.
 * Every rendered scanline must retain its exact CHR and palette identity. */
export class NativeBackgroundEffectsRenderer {
 public replacedPixels=0;
 private entries:{definition:Effect;image:HTMLImageElement}[]=[];
 private layer=document.createElement('canvas');
 private mask=document.createElement('canvas');
 private maskContext:CanvasRenderingContext2D;
 private pixels:ImageData;
 constructor(){this.mask.width=256;this.mask.height=240;this.maskContext=this.mask.getContext('2d')!;this.pixels=this.maskContext.createImageData(256,240);}
 async load(core:NesCore):Promise<void>{
  const response=await fetch('/hdpack/effects/background.json');if(!response.ok)return;
  const definitions:Effect[]=await response.json();
  this.entries=await Promise.all(definitions.map(async definition=>{const image=new Image();image.src=definition.image;await image.decode();return {definition,image};}));
  if(this.entries.length)core.nativeBackground.enabled=true;
 }
 render(ctx:CanvasRenderingContext2D,core:NesCore,width:number,height:number,depth?:NativeDepthRenderer,widthScale=1):void{
  this.replacedPixels=0;const scene=core.nativeScene.scene;if(!scene)return;
  if(this.layer.width!==width||this.layer.height!==height){this.layer.width=width;this.layer.height=height;}
  const c=this.layer.getContext('2d')!;
  const covered=new Uint8Array(61440);
  for(const {definition:d,image} of this.entries){
   if(scene.stage+1!==d.stage||d.enemyType!==undefined&&!scene.enemies.some(e=>e.type===d.enemyType&&e.state>0))continue;
   const strips=new Map<number,number[]>();const mask=this.pixels.data;mask.fill(0);
   for(let y=8;y<232;y++){const row=core.nativeBackground.rows[y];if(!row)continue;
    for(let col=0;col<row.tiles.length;col++){
     if(core.nativeBackground.tiles[row.tiles[col]]?.signature!==d.signature||d.palette.some((v,i)=>v!==row.palettes[col][i]))continue;
     const x=col*8-row.fineX,ys=strips.get(x)||[];ys.push(y);strips.set(x,ys);
     for(let xx=Math.max(8,x);xx<Math.min(248,x+8);xx++){const i=y*256+xx;if(!core.presentation.spriteVisible[i]){mask[i*4+3]=255;covered[i]=1;this.replacedPixels++;}}
    }
   }
   if(!strips.size)continue;c.clearRect(0,0,width,height);const scale=d.stage===4?widthScale:1;if(d.restoreBackdrop&&scale===1){if(!depth)continue;depth.renderBackdrop(c,core,width,height);}c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   for(const [x,ys]of strips){let start=ys[0],end=start;const draw=()=>{
    if(d.stage===4&&d.enemyType===68){
     const cx=(x+4)*width/256,y=start*height/240,h=(end-start+1)*height/240,r=4*scale*width/256;
     const beam=c.createLinearGradient(cx-r,0,cx+r,0);
     for(const [u,color] of [[0,'#123b3660'],[.12,'#189c81'],[.32,'#72f7c2'],[.47,'#edffef'],[.55,'#fff'],[.72,'#7effcf'],[.9,'#1eb28f'],[1,'#15574960']] as const)beam.addColorStop(u,color);
     c.fillStyle=beam;c.fillRect(cx-r,y,2*r,h);
     c.fillStyle='#eaffff88';
     const shift=core.nativeScene.atmosphereFrame%12;
     for(let v=start+(shift-start%12+12)%12;v<=end;v+=12)c.fillRect(cx-r*.62,v*height/240,r*1.24,height/240);
     return;
    }
    const crop=d.crop||{sx:0,sy:0,sw:1,sh:1};c.drawImage(image,crop.sx*image.width,crop.sy*image.height,crop.sw*image.width,crop.sh*image.height,(x+(d.offsetX||0)+(d.width||8)*(1-scale)/2)/256*width,start/240*height,(d.width||8)*scale/256*width,(end-start+1)/240*height);};
    for(let i=1;i<ys.length;i++){if(ys[i]!==end+1){draw();start=ys[i];}end=ys[i];}draw();
   }
   this.maskContext.putImageData(this.pixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,width,height);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
  }
  // Diagnostics consume the union of all independently authorized effects.
  this.pixels.data.fill(0);for(let i=0;i<covered.length;i++)if(covered[i])this.pixels.data[i*4+3]=255;
 }
}
