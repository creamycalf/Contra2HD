export interface WorldSteamEmitter {kind:'steam';x:number;y:number;width:number;height:number;period:number;offset:number;alpha:number}
/** Authored decorative emitters in verified native-camera coordinates. Only
 * generated imagery is drawn; the owning region supplies its exact native
 * source/sprite mask. No collisions, random state, timers or emulator writes. */
export class NativeWorldAmbientRenderer {
 private frames:HTMLCanvasElement[]=[];
 async load():Promise<void>{
  if(this.frames.length)return;const image=new Image();image.src='/hdpack/environments/fx/steam-burst-v1.png';await image.decode();
  const frames:HTMLCanvasElement[]=[];
  for(let i=0;i<8;i++){const canvas=document.createElement('canvas');canvas.width=448;canvas.height=448;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.imageSmoothingQuality='high';c.drawImage(image,(i%4)*image.width/4,Math.floor(i/4)*image.height/2,image.width/4,image.height/2,0,0,448,448);frames.push(canvas);}
  this.frames=frames;
 }
 render(c:CanvasRenderingContext2D,emitters:WorldSteamEmitter[],frame:number,cameraX:number,cameraY:number,w:number,h:number):void{
  if(this.frames.length!==8)return;c.save();c.scale(w/256,h/240);
  for(const e of emitters){const phase=(frame+e.offset)%e.period;if(phase>=128)continue;const progress=phase/128,index=progress*7,a=Math.floor(index),mix=index-a,opacity=e.alpha*Math.sin(progress*Math.PI)**.6;
   const x=e.x-cameraX-e.width/2+progress*2,y=e.y-cameraY-e.height-progress*3;if(x+e.width<8||x>248||y+e.height<8||y>232)continue;
   c.globalAlpha=opacity*(1-mix);c.drawImage(this.frames[a],x,y,e.width,e.height);if(mix>0){c.globalAlpha=opacity*mix;c.drawImage(this.frames[Math.min(7,a+1)],x,y,e.width,e.height);}
  }
  c.restore();
 }
}
