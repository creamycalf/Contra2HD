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

export type ContactLine=[number,number][];
export function contactY(line:ContactLine,x:number):number|null{
 for(let i=1;i<line.length;i++)if(x>=line[i-1][0]&&x<=line[i][0])return line[i-1][1]+(line[i][1]-line[i-1][1])*(x-line[i-1][0])/(line[i][0]-line[i-1][0]);
 return null;
}
/** A narrow, monotonic vertical correction of the existing registered painting.
 * The 32px half band accommodates measured offsets up to16.5px without folds.
 * Native slope contours are continuous line segments, never stair-step fills. */
export function alignFloorBand(image:HTMLCanvasElement|HTMLImageElement,a:{x:number;y:number;w:number;h:number},painted:ContactLine,target:ContactLine):HTMLCanvasElement{
 const out=document.createElement('canvas');out.width=image.width;out.height=image.height;
 const c=out.getContext('2d')!,sx=image.width/a.w,sy=image.height/a.h;c.drawImage(image,0,0);c.imageSmoothingEnabled=true;
 for(let x=0;x<image.width;x++){
  const wx=a.x+(x+.5)/sx,old=contactY(painted,wx),next=contactY(target,wx);
  if(old===null||next===null)continue;
  const center=(old-a.y)*sy,dest=(next-a.y)*sy;
  if(Math.abs(dest-center)/sy<=1)continue;
  if(Math.abs(dest-center)/sy>=30)continue;
  const nominal=(old-a.y)*sy,top=Math.max(0,Math.floor(nominal-32*sy)),bottom=Math.min(image.height,Math.ceil(nominal+32*sy));
  if(center<=top||center>=bottom||dest<=top||dest>=bottom)continue;
  c.clearRect(x,top,1,bottom-top);
  c.drawImage(image,x,top,1,center-top,x,top,1,dest-top);
  c.drawImage(image,x,center,1,bottom-center,x,dest,1,bottom-dest);
 }
 return out;
}
