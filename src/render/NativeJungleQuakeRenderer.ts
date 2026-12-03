import {NativeQuakeDebris} from './NativeQuakeDebris';
import type {NesCore} from '../emu/NesCore';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import {resolveJungleQuake,type QuakePiece} from '../emu/NativeJungleQuakeResolver';
interface Rect{x:number;y:number;w:number;h:number}
interface Plane{stage:number;bitmap:HTMLCanvasElement|HTMLImageElement;registration:Rect;clip:Rect;blendLeft?:number}
interface Proof{index:number;signature:string;palette:number[]}
/** Whole mother-art sections follow only the original verified column writes.
 * Empty space revealed by a collapse receives the same distant environment.
 * No collision writes, independent fall simulation, or guessed game timer. */
export class NativeJungleQuakeRenderer{
 private debris=new NativeQuakeDebris();
 private pieces:QuakePiece[]=[];private proofs=new Map<number,Proof[]>();
 private layer=document.createElement('canvas');private mask=document.createElement('canvas');private mc:CanvasRenderingContext2D;private pixels:ImageData;
 public coverage=new Uint8Array(256*240);public drawn:{id:number;top:number;hidden:boolean}[]=[];
 constructor(){this.mask.width=256;this.mask.height=240;this.mc=this.mask.getContext('2d')!;this.pixels=this.mc.createImageData(256,240);}
 async load():Promise<void>{const response=await fetch('/hdpack/scenes/world/jungle-quake.json');if(!response.ok||!response.headers.get('content-type')?.includes('json'))return;const data:{pieces:QuakePiece[];proofs:Proof[]}=await response.json();await this.debris.load();this.pieces=data.pieces;this.proofs.clear();for(const p of data.proofs){const list=this.proofs.get(p.index)||[];list.push(p);this.proofs.set(p.index,list);}}
 render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,planes:Plane[],w:number,h:number):void{
  this.coverage.fill(0);this.drawn=[];if(!core.nativeScene.scene?.supported)return;const ram=core.nativeScene.ram,bg=core.nativeBackground,states=resolveJungleQuake(this.pieces,ram,bg.rows);if(!states.length)return;
  const cx=ram[0x63]*256+ram[0xfd],cy=ram[0xfc];this.debris.observe(states,core.nativeScene.atmosphereFrame);if(this.layer.width!==w||this.layer.height!==h){this.layer.width=w;this.layer.height=h;}const c=this.layer.getContext('2d')!;
  for(const {piece,top,hidden}of states){const plane=planes.find(p=>p.stage===3&&piece.x>=p.clip.x+(p.blendLeft||0)&&piece.x+piece.width<=p.clip.x+p.clip.w&&p.registration.y<=160&&p.registration.y+p.registration.h>=240);if(!plane)continue;
   const data=this.pixels.data;data.fill(0);let count=0;
   for(const row of bg.rows){if(!row||row.y<8||row.y>=232||row.y+cy<156)continue;for(let col=0;col<32;col++){const wx=cx+col*8-row.fineX;if(wx<piece.x||wx>=piece.x+piece.width)continue;const signature=bg.tiles[row.tiles[col]]?.signature;if(!signature)continue;
    if(!this.proofs.get(row.indices[col])?.some(p=>p.signature===signature&&p.palette.every((v,i)=>i===0||!signature.includes(String(i))||v===row.palettes[col][i])))continue;
    for(let dx=0;dx<8;dx++){const x=col*8-row.fineX+dx,i=row.y*256+x;if(x<8||x>=248||core.presentation.spriteVisible[i])continue;data[i*4+3]=255;this.coverage[i]=1;count++;}
   }}if(!count)continue;
   c.clearRect(0,0,w,h);c.globalCompositeOperation='source-over';depth.renderBackdrop(c,core,w,h);
   if(!hidden&&top<cy+232){const a=plane.registration,b=plane.bitmap,sx=(piece.x-a.x)/a.w*b.width,sy=(156-a.y)/a.h*b.height;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(b,sx,sy,piece.width/a.w*b.width,84/a.h*b.height,(piece.x-cx)*w/256,(top-4-cy)*h/240,piece.width*w/256,84*h/240);}
   this.debris.draw(c,{piece,top,hidden},core.nativeScene.atmosphereFrame,cx,cy,w,h);
   this.mc.putImageData(this.pixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,w,h);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);this.drawn.push({id:piece.id,top,hidden:!!hidden});
  }
 }
}
