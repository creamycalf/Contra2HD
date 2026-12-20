type Box={x:number;y:number;w:number;h:number};
interface Entry{bitmap?:ImageBitmap;dropped:boolean}
/** Phones decode a full screen painting on its first draw, which stalls one
 * frame for 60-200 ms. Decode the paintings around the camera off the main
 * thread and release them once they are far away, so memory stays bounded. */
export class ArtWindow{
 private readonly entries=new Map<HTMLImageElement,Entry>();
 private readonly enabled=typeof createImageBitmap==='function'&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('mobile');
 /** Request what is within `ahead` world pixels; drop what left twice that. */
 track(items:Iterable<{rect:Box;images:CanvasImageSource[]}>,cx:number,cy:number,ahead=200):void{
  if(!this.enabled)return;
  for(const {rect:r,images} of items){
   const gap=Math.max(r.x-cx-256,cx-r.x-r.w,r.y-cy-240,cy-r.y-r.h);
   for(const image of images){
    if(!(image instanceof HTMLImageElement))continue;
    const entry=this.entries.get(image);
    if(entry){
     if(gap>ahead*2){entry.dropped=true;entry.bitmap?.close();this.entries.delete(image);}
     continue;
    }
    if(gap>ahead)continue;
    const next:Entry={dropped:false};this.entries.set(image,next);
    // Chromium decodes an <img> source synchronously; only a blob is decoded
    // in the background.
    fetch(image.dataset.source??image.src).then(r=>{if(!r.ok)throw Error();return r.blob();}).then(b=>next.dropped?undefined:createImageBitmap(b)).then(bitmap=>{if(!bitmap)return;if(next.dropped)bitmap.close();else next.bitmap=bitmap;}).catch(()=>{/* Keep drawing the original. */});
   }
  }
 }
 get<T extends CanvasImageSource>(image:T):T{
  return (this.entries.get(image as unknown as HTMLImageElement)?.bitmap as unknown as T)??image;
 }
}
