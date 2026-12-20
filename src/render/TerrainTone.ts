// Compress painted highlights once, before live sprites and hit flashes.
// Keep registration masks and the original alpha channel intact.
export function terrainTone(canvas:HTMLCanvasElement,stage:number){
 const c=canvas.getContext('2d')!;
 const pixels=c.getImageData(0,0,canvas.width,canvas.height),a=pixels.data;
 const chroma=stage===5?.64:stage===6?.51:stage===7?.46:.40;
 const knee=stage===5?132:stage===6?115:99;
 for(let i=0;i<a.length;i+=4){
  if(!a[i+3])continue;
  const r=a[i],g=a[i+1],b=a[i+2],l=.26*r+.59*g+.15*b;
  const y=l>knee?knee+(l-knee)*.36:l;
  const k=chroma*(1-.32*Math.max(0,l-knee)/140);
  a[i]=y+(r-l)*k+(stage===5?0:2);
  a[i+1]=y+(g-l)*k+(stage===8?5:1);
  a[i+2]=y+(b-l)*k+(stage===5?-3:4);
 }
 c.putImageData(pixels,0,0);
}
export function tonedPainting(im:HTMLImageElement,stage:number){
 const layer=document.createElement('canvas');
 layer.width=im.width;layer.height=im.height;
 layer.getContext('2d',{willReadFrequently:true})!.drawImage(im,0,0);
 terrainTone(layer,stage);
 return layer;
}
