// Only the exterior silhouette comes from the scrolling nametable.
// The painted wall is fixed to the shaft, including when it reverses.
export class ChuteRelief {
 private layer=document.createElement('canvas');
 private mask=document.createElement('canvas');
 private pixels=new ImageData(256,240);
 private previousY=NaN;
 private paint=new Image();
 async load(){
  this.layer.width=1280;this.layer.height=1200;
  this.mask.width=256;this.mask.height=240;
  this.paint.src='/hdpack/scenes/world/chute-cobalt.png';
  await this.paint.decode();
 }
 draw(ctx:CanvasRenderingContext2D,src:Uint32Array,cy:number){
  const dst=new Uint32Array(this.pixels.data.buffer);
  let changed=this.previousY!==cy;
  for(let i=0;i<src.length;i++){
   const next=src[i]?0xffffffff:0;
   if(dst[i]!==next){changed=true;dst[i]=next}
  }
  if(!changed){ctx.drawImage(this.layer,0,0,256,240);return}
  this.previousY=cy;
  this.mask.getContext('2d')!.putImageData(this.pixels,0,0);
  const c=this.layer.getContext('2d')!;
  c.save();c.scale(5,5);c.clearRect(0,0,256,240);
  c.imageSmoothingQuality='high';

  // Repeat the two columns in world space without allocating a pattern per frame.
  for(let y=((184-cy)%193+193)%193-193;y<240;y+=193)
   for(const x of [0,177])c.drawImage(this.paint,x,y,177,193);
  c.globalCompositeOperation='destination-in';
  c.drawImage(this.mask,0,0);
  c.restore();
  ctx.drawImage(this.layer,0,0,256,240);
 }
}
