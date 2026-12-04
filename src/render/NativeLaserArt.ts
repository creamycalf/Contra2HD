/** Original analytic light ribbon. The caller retains verified CHR selection,
 * native bounds, recoil, flips, and OAM clipping. No guessed collision geometry,
 * light spill outside the sprite, independent clock, or extra projectile. */
export function createLaserArt(code:number,warm=false):HTMLCanvasElement {
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=code===22?96:192;
 const c=canvas.getContext('2d')!,w=canvas.width,h=canvas.height;
 const endpoints=code===21?[w/2,0,w/2,h]:code===22?[0,h/2,w,h/2]:code===23?[0,h,w,0]:[0,0,w,h];
 c.lineCap='butt';
 const dx=endpoints[2]-endpoints[0],dy=endpoints[3]-endpoints[1],length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length,mx=(endpoints[0]+endpoints[2])/2,my=(endpoints[1]+endpoints[3])/2;
 const halo=c.createLinearGradient(mx-nx*27,my-ny*27,mx+nx*27,my+ny*27);
 halo.addColorStop(0,'rgba(33,147,230,0)');halo.addColorStop(.3,'rgba(43,187,255,0.15)');halo.addColorStop(.5,'rgba(67,201,255,0.7)');halo.addColorStop(.7,'rgba(43,187,255,0.15)');halo.addColorStop(1,'rgba(33,147,230,0)');
 c.strokeStyle=halo;c.lineWidth=54;c.beginPath();c.moveTo(endpoints[0],endpoints[1]);c.lineTo(endpoints[2],endpoints[3]);c.stroke();
 for(const [width,color]of [[1.35,'#67dcff'],[.55,'#f2fdff']] as const){
  c.strokeStyle=color;c.lineWidth=width*12;c.beginPath();c.moveTo(endpoints[0],endpoints[1]);c.lineTo(endpoints[2],endpoints[3]);c.stroke();
 }
 if(warm){
  const pixels=c.getImageData(0,0,w,h);
  for(let i=0;i<pixels.data.length;i+=4){const blue=pixels.data[i+2],red=pixels.data[i];pixels.data[i]=blue;pixels.data[i+1]=Math.round(pixels.data[i+1]*.72);pixels.data[i+2]=red;}
  c.putImageData(pixels,0,0);
 }
 return canvas;
}
