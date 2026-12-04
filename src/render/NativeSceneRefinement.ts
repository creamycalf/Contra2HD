interface Rect{x:number;y:number;w:number;h:number}
interface Patch{region:string;rect:Rect;image:string;compositionAccepted:boolean}
/** Overlapping, composition-preserving edits of the installed scene. The
 * owning renderer retains the exact native source/sprite/border guards. */
export class NativeSceneRefinement {
 public enabled=new URLSearchParams(location.search).get('refine')==='v2';
 public drawn=0;
 private patches:(Patch&{bitmap:HTMLImageElement})[]=[];
 async load():Promise<void>{
  if(!this.enabled)return;
  const response=await fetch('/hdpack/candidates/refine/manifest.json');if(!response.ok)throw Error('Missing scene refinement manifest');
  const spec:{patches:Patch[]}=await response.json();
  const accepted=spec.patches.filter(p=>p.compositionAccepted);
  for(let i=0;i<accepted.length;i++){
   const a=accepted[i].rect;
   if(![a.x,a.y,a.w,a.h].every(Number.isFinite)||a.w<=0||a.h<=0)throw Error('Invalid refinement rectangle');
   for(const p of accepted.slice(0,i)){const b=p.rect;if(p.region===accepted[i].region&&a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h)throw Error('Refinement rectangles require single ownership');}
  }
  this.patches=await Promise.all(accepted.map(async p=>{const bitmap=new Image();bitmap.src=p.image;await bitmap.decode();return {...p,bitmap};}));
 }
 render(c:CanvasRenderingContext2D,region:string,cx:number,cy:number,w:number,h:number,drawBase:()=>void):void{
  const patches=this.enabled?this.patches.filter(p=>p.region===region&&p.rect.x+p.rect.w>cx&&p.rect.x<cx+256&&p.rect.y+p.rect.h>cy&&p.rect.y<cy+240):[];
  if(!patches.length){drawBase();return;}
  // Composites retain the original alpha, including transparent holes. Give
  // each repair sole ownership so partial alpha is never painted twice.
  const outside=new Path2D();outside.rect(-10000,-10000,20000,20000);
  for(const p of patches){const a=p.rect;outside.rect((a.x-cx)*w/256,(a.y-cy)*h/240,a.w*w/256,a.h*h/240);}
  c.save();c.clip(outside,'evenodd');drawBase();c.restore();
  for(const p of patches){const a=p.rect;
   c.drawImage(p.bitmap,(a.x-cx)*w/256,(a.y-cy)*h/240,a.w*w/256,a.h*h/240);this.drawn++;
  }
 }
}
