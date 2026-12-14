import type {NesCore} from '../emu/NesCore';
import type {NativeWorldSceneRenderer} from './NativeWorldSceneRenderer';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import {nativeElevatorGunTop} from '../emu/NativeElevatorScanlines';
import {matchNativeBossRegion,matchNativeBossPalette,type BossPattern} from './NativeBossFrames';
interface PropFrame extends BossPattern {id:number;kind?:string;stage?:number;clearOnly?:boolean;nativeAttr?:number;worldOrigins?:{x:number;y:number}[];minAnchorVotes?:number;palettes:number[][];image:string;cell:number;atlasRows:number;atlasColumns?:number;bounds:{x:number;y:number;w:number;h:number}}
interface LoadedFrame extends PropFrame {bitmap:HTMLCanvasElement;anchors:Map<string,number[]>}
/** Whole background vehicle poses. Original CHR chooses extended/retracted/
 * wrecked body; OAM continues to own the gunner, bullets and explosions. */
export class NativeWorldPropRenderer {
 public drawn:{id:number;kind:string;x:number;y:number}[]=[];
 public imageTransform:((image:HTMLCanvasElement,x:number,y:number,nativeHeight:number)=>HTMLCanvasElement)|undefined;
 private frames:LoadedFrame[]=[];
 private layer=document.createElement('canvas');private mask=document.createElement('canvas');private pixels:ImageData;private mc:CanvasRenderingContext2D;
 constructor(){this.mask.width=256;this.mask.height=240;this.mc=this.mask.getContext('2d')!;this.pixels=this.mc.createImageData(256,240);}
 async load():Promise<void>{
  this.frames=[];
  for(const directory of ['overhead-tank','overhead-turret','grass-turret','ground-mortar','collapsible-ceiling','shaft-rotating-gun','cliff-mechanisms','cliff-ground-guns','metal-roof-turret','wadder','mouth-pit']){
  const response=await fetch(`/hdpack/props/${directory}/manifest.json`);if(!response.ok||!response.headers.get('content-type')?.includes('json'))continue;
  const manifest:{frames:PropFrame[]}=await response.json();const images=new Map<string,HTMLCanvasElement>();
  for(const f of manifest.frames){let atlas=images.get(f.image);if(!atlas){const image=new Image();image.src=f.image;await image.decode();atlas=document.createElement('canvas');atlas.width=image.width;atlas.height=image.height;atlas.getContext('2d',{willReadFrequently:true})!.drawImage(image,0,0);images.set(f.image,atlas);}
   const c=atlas.getContext('2d')!,cols=f.atlasColumns||1,ox=Math.round(f.cell%cols*atlas.width/cols),oy=Math.round(Math.floor(f.cell/cols)*atlas.height/f.atlasRows),cw=Math.round((f.cell%cols+1)*atlas.width/cols)-ox,ch=Math.round((Math.floor(f.cell/cols)+1)*atlas.height/f.atlasRows)-oy,p=c.getImageData(ox,oy,cw,ch).data;let x1=cw,y1=ch,x2=-1,y2=-1;
   for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(p[(y*cw+x)*4+3]>=96){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);}
   if(x2<0)throw Error('Empty whole prop frame');const bitmap=document.createElement('canvas');bitmap.width=x2-x1+1;bitmap.height=y2-y1+1;bitmap.getContext('2d')!.putImageData(c.getImageData(ox+x1,oy+y1,bitmap.width,bitmap.height),0,0);
   const frequency=new Map<string,number>();for(const s of f.signatures)frequency.set(s,(frequency.get(s)||0)+1);const anchors=new Map<string,number[]>();
   f.signatures.forEach((s,i)=>{if((frequency.get(s)||0)>2||new Set(s).size<3)return;const list=anchors.get(s)||[];list.push(i);anchors.set(s,list);});this.frames.push({...f,bitmap,anchors});
  }}
 }
 render(ctx:CanvasRenderingContext2D,core:NesCore,world:NativeWorldSceneRenderer,w:number,h:number,depth?:NativeDepthRenderer,widthScale=1):void{
  this.drawn=[];const scene=core.nativeScene.scene;if(!world.enabled||!scene?.supported||scene.gameRoutine!==4||scene.levelRoutine!==3)return;
  if(this.layer.width!==w||this.layer.height!==h){this.layer.width=w;this.layer.height=h;}const c=this.layer.getContext('2d')!,bg=core.nativeBackground;
  for(const f of this.frames){if(scene.stage+1!==(f.stage||2))continue;const votes=new Map<string,{x:number;y:number;count:number}>();for(const row of bg.rows){if(!row||row.y<8||row.y>=232||row.fineY!==0)continue;
   for(let col=0;col<32;col++){const s=bg.tiles[row.tiles[col]]?.signature;if(!s)continue;for(const i of f.anchors.get(s)||[]){const x=col*8-row.fineX-i%f.columns*8,y=row.y-Math.floor(i/f.columns)*8,key=`${x}:${y}`,v=votes.get(key)||{x,y,count:0};v.count++;votes.set(key,v);}}
  }
  for(const {x,y,count}of votes.values()){
   const ram=core.nativeScene.ram;
   // bank8 mouth_pit_anim anchors the8x8 footprint at the32px cell
   // containing (enemyX-16,enemyY-16). Its graphics writes are asynchronous;
   // the complete actual PPU pattern, never ENEMY_FRAME, selects the pose.
   if(f.kind==='mouth-pit'&&!f.clearOnly&&!scene.enemies.some(e=>e.type===0x5d&&e.state>0&&e.x>=x+16&&e.x<x+48&&bg.rows[y]?.coarseY===Math.floor(((e.y-16+ram[0xfc])%240+240)%240/32)*4))continue;
   if(f.kind==='mouth-pit'&&f.clearOnly&&this.drawn.some(p=>p.kind==='mouth-pit'&&Math.abs(p.x-x)<64&&Math.abs(p.y-y)<64))continue;
   // Wadder's destroyed modules are also ordinary scenery, and an aligned
   // mouth can equal the lower half of a ramp-mounted one. Original entity
   // identity and installation attributes must authorize the complete pose.
   if(f.kind==='wadder'&&!scene.enemies.some(e=>e.type===0x45&&e.state>0&&(ram[0x71e+e.slot]&3)===f.nativeAttr&&Math.abs(ram[0x53c+e.slot]-(x+16))<=2&&ram[0x522+e.slot]>=y&&ram[0x522+e.slot]<y+f.rows*8))continue;
   const clipTop=f.kind==='shaft-rotating-gun'?nativeElevatorGunTop(ram,bg,x,y):8;
   // Tiny movable ceiling cells are recognizable only at their original ROM
   // placements; keep the ordinary eight-anchor threshold for other objects.
   if(f.worldOrigins&&!f.worldOrigins.some(p=>p.x===x+ram[0x63]*256+ram[0xfd]&&p.y===y+ram[0x82]*240+ram[0xfc]))continue;
   if(count<(f.worldOrigins?f.minAnchorVotes||([0,2].includes(scene.stage)?4:8):([0,2].includes(scene.stage)?4:8))||this.drawn.some(v=>v.x===x&&v.y===y)||!matchNativeBossRegion(bg,f,x,y,232,clipTop)||!matchNativeBossPalette(bg,f,f.palettes,x,y,232,clipTop))continue;
   // A clipped common pedestal cannot identify its offscreen gun pose. Keep
   // ambiguous originals until the visible native pattern selects one state.
   // Complete CHR and palette already establish the pose; equivalent records
   // are alternate evidence, rather than grounds to hide the same object.
   if(![0,2].includes(scene.stage)&&this.frames.some(other=>other!==f&&other.id!==f.id&&other.kind===f.kind&&other.columns===f.columns&&other.rows===f.rows&&matchNativeBossRegion(bg,other,x,y,232,clipTop)&&matchNativeBossPalette(bg,other,other.palettes,x,y,232,clipTop)))continue;
   c.clearRect(0,0,w,h);c.globalCompositeOperation='source-over';if(!world.renderKnownObjectBackdrop(c,core,w,h,{x,y,w:f.columns*8,h:f.rows*8},depth))continue;
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';const b=f.bounds;c.save();c.beginPath();c.rect(0,clipTop*h/240,w,(232-clipTop)*h/240);c.clip();if(!f.clearOnly){const image=this.imageTransform?.(f.bitmap,x+b.x+b.w/2,y+b.y+b.h/2,b.h)||f.bitmap;c.drawImage(image,(x+b.x+b.w*(1-widthScale)/2)*w/256,(y+b.y)*h/240,b.w*widthScale*w/256,b.h*h/240);}c.restore();
   const mask=this.pixels.data;mask.fill(0);const clip=f.kind==='mouth-pit'&&f.clearOnly?{x:x+b.x,y:y+b.y,w:b.w,h:b.h}:{x,y,w:f.columns*8,h:f.rows*8};for(let yy=Math.max(8,clip.y);yy<Math.min(232,clip.y+clip.h);yy++)for(let xx=Math.max(8,clip.x);xx<Math.min(248,clip.x+clip.w);xx++){const i=yy*256+xx;if(!core.presentation.spriteVisible[i])mask[i*4+3]=255;}
   this.mc.putImageData(this.pixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,w,h);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);this.drawn.push({id:f.id,kind:f.kind||'tank',x,y});
  }}
 }
}
