import {loadNativeEffectAtlas} from './NativeEffectAtlas';
/** Authored photographic lightning, confined to the distant sky plane.
 * The original pause-aware clock selects exposures; it has no gameplay state. */
export class NativeSkyLightning{
 public enabled=true;
 private frames:HTMLCanvasElement[]=[];
 async load():Promise<void>{
  this.frames=await loadNativeEffectAtlas('/hdpack/environments/fx/cloud-lightning-eight-frames-v1.png',4,2);
 }
 render(ctx:CanvasRenderingContext2D,stage:number,clock:number,x:number,y:number,w:number,h:number):void{
  if(!this.enabled||![1,3].includes(stage)||this.frames.length!==8)return;
  const period=stage===3?1031:1511,phase=(clock+(stage===3?173:419))%period,ends=[4,6,8,11,13,17,22,30],frame=ends.findIndex(end=>phase<end);if(frame<0)return;
  // The bolt stays behind the playable scene, above the distant ridge.
  ctx.save();ctx.globalAlpha=.48;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(this.frames[frame],x+w*(stage===3?.58:.28),y+h*.015,w*.13,h*.23);ctx.restore();
 }
}
