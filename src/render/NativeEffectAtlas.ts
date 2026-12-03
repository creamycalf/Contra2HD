/** Extract authored RGBA cells once without rescaling. CPU-backed source
 * canvases keep Chromium's readback migration from changing their first
 * downsample. No pixels are recolored, synthesized or removed. */
export async function loadNativeEffectAtlas(url:string,columns:number,rows:number):Promise<HTMLCanvasElement[]>{
 const image=new Image();image.src=url;await image.decode();
 const source=document.createElement('canvas');source.width=image.width;source.height=image.height;
 const c=source.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0);
 return Array.from({length:columns*rows},(_,i)=>{
  const x=Math.round(i%columns*image.width/columns),y=Math.round(Math.floor(i/columns)*image.height/rows),right=Math.round((i%columns+1)*image.width/columns),bottom=Math.round((Math.floor(i/columns)+1)*image.height/rows);
  const cell=document.createElement('canvas');cell.width=right-x;cell.height=bottom-y;
  cell.getContext('2d',{willReadFrequently:true})!.putImageData(c.getImageData(x,y,cell.width,cell.height),0,0);return cell;
 });
}
