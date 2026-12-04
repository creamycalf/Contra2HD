/** Vertical correction of an existing painting. X and all unlisted bands stay
 * fixed; each destination row samples exactly one source (no double image). */
export function alignPaintingBand(image:HTMLCanvasElement|HTMLImageElement,width:number,height:number,knots:[number,number][]):HTMLCanvasElement {
 const scale=image.height/height,out=document.createElement('canvas');
 out.width=image.width;out.height=Math.round(knots[knots.length-1][0]*scale);
 const c=out.getContext('2d')!;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 for(let i=1;i<knots.length;i++){
  const [dy0,sy0]=knots[i-1],[dy1,sy1]=knots[i];
  if(dy1<=dy0||sy1<=sy0)throw Error('Folded local alignment');
  c.drawImage(image,0,sy0*scale,image.width,(sy1-sy0)*scale,0,dy0*scale,image.width,(dy1-dy0)*scale);
 }
 return out;
}
