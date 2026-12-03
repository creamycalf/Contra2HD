import type { NativeActor } from './NativeSceneReader';
import type { NativeSceneObserver } from './NativeSceneObserver';
import { actorTiles,matchActorOam,nativeOamOwnership,type OamTile,type NativeCatalog } from '../render/NativeMetasprites';
import { readNativeBackgroundIndices } from './NativeBackgroundObserver';
/** Independent presentation compositor. Never writes into CPU, PPU, CHR tiles,
 * collision memory or OAM. Keeps native background and un-replaced sprites. */
export class NativePresentationObserver {
 public pixels=new Uint32Array(256*240);
 public backgroundOpaque=new Uint8Array(256*240);
 /** Zero-index CHR samples in native noncollision decoration, never RGB black. */
 public backgroundEmpty=new Uint8Array(256*240);
 public spriteVisible=new Uint8Array(256*240);
 /** Native OAM entries that actually emitted a nonzero visible CHR sample. */
 public visibleNativeOam=new Uint8Array(64);
 /** Original CHR sample/palette-slot identity of remaining native sprites. */
 public nativeSpriteSamples=new Uint8Array(256*240);
 public replaced:NativeActor[]=[];
 public partialTiles=new WeakMap<NativeActor,OamTile[]>();
 public replacedHud:{x:number;y:number;tile:number;attr:number}[]=[];
 public canReplaceHud:(sprite:{x:number;y:number;tile:number;attr:number})=>boolean=()=>false;
 public catalog:NativeCatalog|null=null;
 public canReplace:(actor:NativeActor)=>boolean=()=>false;
 /** Verify the graphics bank as it is used by the PPU, not just a sprite code. */
 public matchesChrPattern(pattern:{tile:number;signature:string}[]):boolean {
  if(!pattern.length)return false;
  return pattern.every(({tile,signature})=>{
   const top=(tile&1)?tile-1+256:tile;
   return this.ppu.ptTile[top]?.pix.join('')+this.ppu.ptTile[top+1]?.pix.join('')===signature;
  });
 }
 private priority=new Uint8Array(256*240);
 private excluded=new Set<number>();
 private lastDma=-1;
 private backgroundIndices:number[]=Array(32).fill(-1);
 constructor(private ppu:any,private scene:NativeSceneObserver) {
  const start=ppu.startFrame,scan=ppu.renderBgScanline,part=ppu.renderFramePartially,observer=this;
  ppu.startFrame=function(...args:any[]){const result=start.apply(this,args);observer.pixels.set(this.buffer);observer.priority.fill(65);observer.backgroundOpaque.fill(0);observer.backgroundEmpty.fill(0);observer.spriteVisible.fill(0);observer.visibleNativeOam.fill(0);observer.nativeSpriteSamples.fill(0);return result;};
  ppu.renderBgScanline=function(buffer:boolean,y:number){
   const valid=y>=0&&y<240&&y-this.cntFV>=0,fineX=this.regFH,fineY=this.cntFV;
   if(valid&&!this.validTileData)observer.backgroundIndices=readNativeBackgroundIndices(this);
   const result=scan.call(this,buffer,y);
   if(valid){
    observer.backgroundEmpty.fill(0,y*256,(y+1)*256);
    // $03d0 is the first native collision-code tile threshold. The ROM's
    // calc_bg_collision_nibble assigns code zero below it and to tile $ff.
    // This only protects display materials; it does not compute collision.
    const limit=observer.scene.ram[0x3d0];
    for(let col=0;col<32;col++){
     const index=observer.backgroundIndices[col],tile=this.scantile[col];
     if(!tile||index<0||!(index<limit||index===255))continue;
     for(let dx=0;dx<8;dx++){const x=col*8-fineX+dx;if(x>=0&&x<256&&tile.pix[fineY*8+dx]===0)observer.backgroundEmpty[y*256+x]=1;}
    }
   }
   if(!buffer&&y>=0&&y<240)for(let x=0;x<256;x++)observer.pixels[y*256+x]=this.buffer[y*256+x];return result;
  };
  ppu.renderFramePartially=function(y:number,count:number){observer.part(y,count);return part.call(this,y,count);};
 }
 private select():void {
  if(this.lastDma===this.scene.dmaCount)return;
  this.lastDma=this.scene.dmaCount;this.excluded.clear();this.replaced=[];this.replacedHud=[];this.partialTiles=new WeakMap();
  const s=this.scene.scene,c=this.catalog;
  if(!s?.supported||!c||s.gameRoutine!==4||![3,4].includes(s.levelRoutine))return;
  const ownership=nativeOamOwnership(s,this.scene.ram,c,this.scene.oam);
  for(const actor of [...s.players,...s.enemies,...s.projectiles]){
   if(!actor.visible||!this.canReplace(actor))continue;
   const sprite=(actor.kind==='player'?c.players:c.sprites).find(p=>p.code===actor.code);
   if(!sprite)continue;const indices=ownership.conflicts.length?matchActorOam(actor,sprite,this.scene.oam,this.excluded):ownership.owners.get(actor)||[];
   if(!ownership.conflicts.length&&indices&&indices.length<actorTiles(actor,sprite).length)this.partialTiles.set(actor,indices.map(i=>({y:this.scene.oam[i*4],tile:this.scene.oam[i*4+1],attr:this.scene.oam[i*4+2],x:this.scene.oam[i*4+3]})));
   if(!indices?.length||indices.some(i=>this.excluded.has(i)))continue;
   for(const i of indices)this.excluded.add(i);this.replaced.push(actor);
  }
  for(let i=0;i<64;i++){
   if(this.excluded.has(i))continue;const o=i*4,sprite={y:this.scene.oam[o],tile:this.scene.oam[o+1],attr:this.scene.oam[o+2],x:this.scene.oam[o+3]};
   if(this.canReplaceHud(sprite)){this.excluded.add(i);this.replacedHud.push(sprite);}
  }
 }
 private part(start:number,count:number):void {
  this.select();const p=this.ppu;
  if(p.f_spVisibility===1)this.sprites(start,count,true);
  if(p.f_bgVisibility===1)for(let i=Math.max(0,start*256),end=Math.min(61440,(start+count)*256);i<end;i++){
   const opaque=(p.pixrendered[i]&256)!==0;this.backgroundOpaque[i]=opaque?1:0;if(opaque){this.pixels[i]=p.bgbuffer[i];this.spriteVisible[i]=0;this.nativeSpriteSamples[i]=0;}
  }
  else this.backgroundEmpty.fill(0,Math.max(0,start*256),Math.min(61440,(start+count)*256));
  if(p.f_spVisibility===1)this.sprites(start,count,false);
 }
 private sprites(start:number,count:number,behind:boolean):void {
  const p=this.ppu;
  for(let i=0;i<64;i++){
   if(this.excluded.has(i)||p.bgPriority[i]!==behind||p.sprY[i]+8<start||p.sprY[i]>=start+count)continue;
   const y=p.sprY[i],x=p.sprX[i],flipY=p.vertFlip[i],tile=p.sprTile[i];
   if(p.f_spriteSize===0){const from=y<start?start-y-1:0,to=y+8>start+count?start+count-y+1:8;this.tile(tile+(p.f_spPatternTable?256:0),x,y+1,from,to,i);}
   else {const top=(tile&1)?tile-1+256:tile;
    this.tile(top+(flipY?1:0),x,y+1,y<start?start-y-1:0,y+8>start+count?start+count-y:8,i);
    this.tile(top+(flipY?0:1),x,y+9,y+8<start?start-y-9:0,y+16>start+count?start+count-y-8:8,i);
   }
  }
 }
 private tile(index:number,x:number,y:number,from:number,to:number,slot:number):void {
  const p=this.ppu,t=p.ptTile[index];if(!t)return;
  for(let py=Math.max(0,from);py<Math.min(8,to);py++){const yy=y+py;if(yy<0||yy>=240)continue;
   for(let px=0;px<8;px++){const xx=x+px;if(xx<0||xx>=256)continue;const v=t.pix[(p.vertFlip[slot]?7-py:py)*8+(p.horiFlip[slot]?7-px:px)];const dest=yy*256+xx;
    if(v&&slot<=this.priority[dest]){this.pixels[dest]=p.sprPalette[p.sprCol[slot]+v];this.priority[dest]=slot;this.spriteVisible[dest]=1;this.nativeSpriteSamples[dest]=p.sprCol[slot]+v+(p.bgPriority[slot]?32:0);if(xx>=8&&xx<248&&yy>=8&&yy<232)this.visibleNativeOam[slot]=1;}
   }
  }
 }
 public finish():Uint32Array {
  const p=this.ppu;
  for(let y=0;y<240;y++)for(let x=0;x<256;x++){
   const clipped=(x<8&&(p.clipToTvSize||p.f_bgClipping===0||p.f_spClipping===0))||(p.clipToTvSize&&(x>=248||y<8||y>=232));
   const i=y*256+x;this.pixels[i]=clipped?0xff000000:(this.pixels[i]|0xff000000)>>>0;
   if(clipped){this.backgroundEmpty[i]=0;this.spriteVisible[i]=0;}
  }
  return this.pixels;
 }
 public reset():void{this.lastDma=-1;this.replaced=[];this.replacedHud=[];this.partialTiles=new WeakMap();this.excluded.clear();this.backgroundIndices.fill(-1);this.backgroundEmpty.fill(0);this.spriteVisible.fill(0);this.visibleNativeOam.fill(0);}
}
