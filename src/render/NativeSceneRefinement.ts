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
  this.patches=await Promise.all(spec.patches.filter(p=>p.compositionAccepted).map(async p=>{const bitmap=new Image();bitmap.src=p.image;await bitmap.decode();return {...p,bitmap};}));
 }
 render(c:CanvasRenderingContext2D,region:string,cx:number,cy:number,w:number,h:number):void{
  if(!this.enabled)return;
  for(const p of this.patches){if(p.region!==region)continue;const a=p.rect;if(a.x+a.w<=cx||a.x>=cx+256||a.y+a.h<=cy||a.y>=cy+240)continue;
   // Opaque composite already contains the original8px feather margins. It
   // overwrites its rectangle once; no second silhouette is alpha-overlaid.
   c.drawImage(p.bitmap,(a.x-cx)*w/256,(a.y-cy)*h/240,a.w*w/256,a.h*h/240);this.drawn++;
  }
 }
}
