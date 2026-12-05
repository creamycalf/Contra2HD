interface Rect{x:number;y:number;w:number;h:number}
interface Patch{region:string;rect:Rect;image:string;compositionAccepted:boolean;previewEligible?:boolean;preserveRects?:Rect[]}
function preserved(p:Patch):Rect[]{
 return (p.preserveRects||[]).map(b=>{const x=Math.max(p.rect.x,b.x),y=Math.max(p.rect.y,b.y);return {x,y,w:Math.min(p.rect.x+p.rect.w,b.x+b.w)-x,h:Math.min(p.rect.y+p.rect.h,b.y+b.h)-y};}).filter(r=>r.w>0&&r.h>0);
}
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
  const accepted=spec.patches.filter(p=>p.compositionAccepted&&p.previewEligible!==false);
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
  const add=(path:Path2D,a:Rect)=>path.rect((a.x-cx)*w/256,(a.y-cy)*h/240,a.w*w/256,a.h*h/240);
  for(const p of patches){add(outside,p.rect);for(const b of preserved(p))add(outside,b);}
  c.save();c.clip(outside,'evenodd');drawBase();c.restore();
  for(const p of patches){const a=p.rect;
   // drawImage already supplies its rectangular coverage. A second clip on
   // that same edge multiplies antialias coverage and leaves a hairline.
   const ownership=new Path2D();ownership.rect(-10000,-10000,20000,20000);for(const b of preserved(p))add(ownership,b);
   c.save();c.clip(ownership,'evenodd');c.drawImage(p.bitmap,(a.x-cx)*w/256,(a.y-cy)*h/240,a.w*w/256,a.h*h/240);c.restore();this.drawn++;
  }
 }
}
