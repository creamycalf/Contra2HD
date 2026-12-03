import { readNativeScene, type NativeScene } from './NativeSceneReader';
/** Capture at native OAM DMA, before the CPU advances gameplay for the next
 * frame. This aligns poses, recoil, flickering and positions with the PPU. */
export class NativeSceneObserver {
 public verified=false;
 public scene:NativeScene|null=null;
 public oam=new Uint8Array(256);
 public ram=new Uint8Array(2048);
 public dmaCount=0;
 /** Unwrapped original GLOBAL_TIMER ($5b), solely for decorative animation.
  * Sampled at DMA, not render time; native START pause freezes this timer. */
 public atmosphereFrame=0;
 private atmosphereSample:{stage:number;timer:number}|null=null;
 constructor(nes:any) {
  const original=nes.ppu.sramDMA, observer=this;
  nes.ppu.sramDMA=function(value:number) {
   const result=original.call(this,value);
   observer.ram.set(nes.cpu.mem.slice(0,2048));
   observer.oam.set(this.spriteMem);
   observer.scene=readNativeScene(observer.ram,observer.verified);
   const scene=observer.scene,timer=observer.ram[0x5b];
   if(scene.gameRoutine===4&&[3,4].includes(scene.levelRoutine)){
    const previous=observer.atmosphereSample;
    if(previous&&previous.stage===scene.stage){
     const delta=(timer-previous.timer+256)&255;
     // Ignore initialization/reset discontinuities; never advance gameplay.
     if(delta<=8)observer.atmosphereFrame+=delta;
    }else observer.atmosphereFrame=0;
    observer.atmosphereSample={stage:scene.stage,timer};
   }else observer.atmosphereSample=null;
   observer.dmaCount++;
   return result;
  };
 }
 public reset():void {this.scene=null;this.dmaCount=0;this.atmosphereFrame=0;this.atmosphereSample=null;this.ram.fill(0);this.oam.fill(0);}
}
