/** A bounded fill-light curve for existing actor art. Alpha and black silhouettes
 * are untouched; highlights roll off instead of clipping like global exposure.
 * This is a readability correction, not replacement character artwork. */
export function lightCombatPixels(data:Uint8ClampedArray):void {
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  const peak=Math.max(data[i],data[i+1],data[i+2]);
  if(!peak)continue;
  const t=peak/255,gain=1+.48*(1-t)*(1-t);
  for(let channel=0;channel<3;channel++)data[i+channel]=Math.round(data[i+channel]*gain);
 }
}
