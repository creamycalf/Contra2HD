import type {QuakeState} from '../emu/NativeJungleQuakeResolver';
import {loadNativeEffectAtlas} from './NativeEffectAtlas';
/** A brief authored dust/chip exposure follows an observed original collapse.
 * This never computes terrain motion, gravity, collision or damage. */
export class NativeQuakeDebris{
 public enabled=true;
 constructor(private lifetime=24,private widthScale=1){}
 private frames:HTMLCanvasElement[]=[];
 private heights=new Map<number,number>();
 private events=new Map<number,{clock:number;y:number}>();
 private lastClock=-1;
 async load():Promise<void>{this.frames=await loadNativeEffectAtlas('/hdpack/environments/fx/jungle-rupture-debris-eight-frames-v1.png',4,2);}
 observe(states:QuakeState[],clock:number):void{
  if(clock<this.lastClock){this.heights.clear();this.events.clear();}this.lastClock=clock;
  for(const s of states){const previous=this.heights.get(s.piece.id);if(previous!==undefined&&s.top>previous&&(!this.events.has(s.piece.id)||clock-this.events.get(s.piece.id)!.clock>=this.lifetime))this.events.set(s.piece.id,{clock,y:previous});this.heights.set(s.piece.id,s.top);}
 }
 draw(ctx:CanvasRenderingContext2D,state:QuakeState,clock:number,cameraX:number,cameraY:number,w:number,h:number):boolean{
  const event=this.events.get(state.piece.id);if(!this.enabled||!event||this.frames.length!==8)return false;
  const age=clock-event.clock;if(age<0||age>=this.lifetime)return false;const size=Math.min(32,state.piece.width)*this.widthScale,x=state.piece.x+(state.piece.width-size)/2;
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalAlpha=.8;
  ctx.drawImage(this.frames[Math.min(7,Math.floor(age/this.lifetime*8))],(x-cameraX)*w/256,(event.y-cameraY)*h/240,size*w/256,36*h/240);ctx.restore();return true;
 }
}
