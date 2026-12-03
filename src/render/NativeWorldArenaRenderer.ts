import type {NesCore} from '../emu/NesCore';
import {registerSceneImage,type SceneRegistrationMesh} from './NativeSceneRegistration';
interface Sample{y:number;col:number;fineX:number;fineY:number;index:number;signature:string;palette:number[]}
interface Arena{image:string;mesh:SceneRegistrationMesh;walls:Sample[];floor:{signature:string;palette:number[]}}
interface ExitPlane{image:string;mesh:SceneRegistrationMesh;clip:{x:number;y:number;w:number;h:number};rows:{worldY:number;fineY:number;tiles:{index:number;signature:string;palette:number[]}[]}[]}
/** AREA2's original IRQ keeps alley walls fixed while moving the background
 * tank separately. This continuous plane belongs to that original arena;
 * actual scanline CHR/palette still controls every displayed pixel. */
export class NativeWorldArenaRenderer{
 private arena?:Arena;private bitmap?:HTMLCanvasElement;private rows=new Map<number,Sample[]>();
 private exit?:ExitPlane;private exitBitmap?:HTMLCanvasElement;private exitRows=new Map<number,ExitPlane['rows']>();
 private layer=document.createElement('canvas');private mask=document.createElement('canvas');private mc:CanvasRenderingContext2D;private pixels:ImageData;
 public replacedPixels=0;
 constructor(){this.mask.width=256;this.mask.height=240;this.mc=this.mask.getContext('2d')!;this.pixels=this.mc.createImageData(256,240);}
 async load():Promise<void>{const response=await fetch('/hdpack/scenes/world/stage-2-arena.json');if(!response.ok||!response.headers.get('content-type')?.includes('json'))return;const a:Arena=await response.json(),i=new Image();i.src=a.image;await i.decode();this.bitmap=registerSceneImage(i,a.mesh,256,240);this.arena=a;this.rows.clear();for(const s of a.walls){const row=this.rows.get(s.y)||[];row.push(s);this.rows.set(s.y,row);}
  const responseExit=await fetch('/hdpack/scenes/world/stage-2-exit.json');if(!responseExit.ok||!responseExit.headers.get('content-type')?.includes('json'))return;const e:ExitPlane=await responseExit.json(),image=new Image();image.src=e.image;await image.decode();this.exit=e;this.exitBitmap=registerSceneImage(image,e.mesh,e.clip.w,e.clip.h);this.exitRows.clear();for(const row of e.rows){const list=this.exitRows.get(row.worldY)||[];list.push(row);this.exitRows.set(row.worldY,list);}
 }
 active(core:NesCore):boolean{const s=core.nativeScene.scene,r=core.nativeScene.ram;if(!this.bitmap||s?.supported!==true||s.stage!==1||s.gameRoutine!==4||![3,4].includes(s.levelRoutine)||r[0x61]!==2)return false;return r[0x27]===12&&r[0x82]===1&&r[0xfc]===0||!!this.exitBitmap&&r[0x27]===0&&(r[0x5c]&0x81)!==0;}
 private drawPlane(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number):void{if(this.exit&&this.exitBitmap){const r=core.nativeScene.ram,cameraY=r[0x27]===12?240:r[0x82]*240+r[0xfc];ctx.drawImage(this.exitBitmap,0,(this.exit.clip.y-cameraY)*h/240,w,this.exit.clip.h*h/240);}else ctx.drawImage(this.bitmap!,0,0,w,h);}
 renderBackdrop(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,rect:{x:number;y:number;w:number;h:number}):boolean{if(!this.active(core))return false;ctx.save();ctx.beginPath();ctx.rect(rect.x*w/256,rect.y*h/240,rect.w*w/256,rect.h*h/240);ctx.clip();this.drawPlane(ctx,core,w,h);ctx.restore();return true;}
 render(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number):void{
  this.replacedPixels=0;if(!this.active(core)||!this.arena)return;const a=this.arena,bg=core.nativeBackground,data=this.pixels.data;data.fill(0);
  const ram=core.nativeScene.ram,ending=ram[0x27]===0,cameraY=ram[0x82]*240+ram[0xfc];
  for(let y=8;y<232;y++){const row=bg.rows[y];if(!row)continue;for(let col=0;col<32;col++){
   const signature=bg.tiles[row.tiles[col]]?.signature;if(!signature)continue;const samePalette=(p:number[])=>p.every((v,i)=>i===0||!signature.includes(String(i))||row.palettes[col][i]===v);
   const floor=!ending&&y>=32&&y<208&&signature===a.floor.signature&&samePalette(a.floor.palette);
   const wall=!ending&&this.rows.get(y)?.some(s=>s.col===col&&s.fineX===row.fineX&&s.fineY===row.fineY&&s.index===row.indices[col]&&s.signature===signature&&samePalette(s.palette));
   const exit=ending&&row.fineX===0&&this.exitRows.get(cameraY+y)?.some(source=>{const sample=source.tiles[col];return row.fineY===source.fineY&&sample.index===row.indices[col]&&sample.signature===signature&&samePalette(sample.palette);});if(!floor&&!wall&&!exit)continue;
   for(let dx=0;dx<8;dx++){const x=col*8-row.fineX+dx;if(x<8||x>=248)continue;const i=y*256+x;if(core.presentation.spriteVisible[i])continue;data[i*4+3]=255;this.replacedPixels++;}
  }}
  if(this.layer.width!==w||this.layer.height!==h){this.layer.width=w;this.layer.height=h;}const c=this.layer.getContext('2d')!;c.clearRect(0,0,w,h);c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=true;this.drawPlane(c,core,w,h);this.mc.putImageData(this.pixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,w,h);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
 }
}

