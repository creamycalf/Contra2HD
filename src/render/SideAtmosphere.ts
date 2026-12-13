// Draw once per camera, then composite through the same ownership clips as
// the far paintings. Near surfaces, sprites and HUD keep their original order.
const wrap=(x:number,n:number)=>x-n*Math.floor(x/n);
const tau=Math.PI*2;
export class SideAtmosphere {
 private lastFrame="";
 private sheet=document.createElement('canvas');
 private masks=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
 constructor(private stage:number){
  this.sheet.width=512;this.sheet.height=480;
 }
 private mask(im:HTMLImageElement){
  let m=this.masks.get(im);if(m)return m;
  m=document.createElement('canvas');m.width=240;m.height=224;
  const c=m.getContext('2d')!;c.drawImage(im,0,0,240,224);
  const pixels=c.getImageData(0,0,240,224),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   const r=d[i],g=d[i+1],b=d[i+2];
   // Reject green turf and bright ridges. In the nests protect bone edges.
   const weight=this.stage===5?Math.min((b-r-12)/40,(b-g-16)/34,(90-g)/43):
    (this.stage===7?Math.min(86-g,75-r):112-Math.max(r,g,b))/56;
   d[i+3]*=Math.max(0,Math.min(1,weight));
  }
  c.putImageData(pixels,0,0);this.masks.set(im,m);return m;
 }
 frame(t:number,x:number,y:number,pieces:{farImage:HTMLImageElement,rect:{x:number,y:number,w:number,h:number}}[]){
  const key=t+":"+x+":"+y;
  if(key===this.lastFrame)return;
  this.lastFrame=key;
  const c=this.sheet.getContext('2d')!,s=this.stage;
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,256,240);
  function haze(px:number,py:number,w:number,h:number,color:string,a:number){
   c.save();c.translate(px,py);c.scale(w,h);c.globalAlpha=a;
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,color);g.addColorStop(1,'transparent');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  if(s===4){
   // Turbine inside the circular recess of the entrance painting.
   c.save();c.translate(32-x,2992-y);c.rotate(t*1.9);
   c.fillStyle='rgba(133,203,246,.48)';
   for(let j=0;j<12;j++){
    c.rotate(tau/12);c.beginPath();c.moveTo(6,0);c.quadraticCurveTo(10,-2,14,0);
    c.lineTo(13,2);c.lineTo(6,1);c.fill();
   }
   c.restore();
   for(let i=0;i<22;i++){
    const u=wrap(t*.41+i*.381,1),px=wrap(i*71-x*.48,280)-12;
    const py=wrap(i*103+u*u*120-y*.48,270)-15;
    c.fillStyle='rgba(147,212,233,.39)';c.fillRect(px,py,.55,.5+u*2);
   }
   for(let i=0;i<8;i++){
    const u=wrap(t*.31+i*.618,1);
    const px=wrap(i*121-x*.48,348)-46,py=wrap(i*91-y*.48,320)-40;
    for(let j=0;j<5;j++)haze(px+u*(18+j*4),py-u*(12+4*j),5+u*18,3+u*10,'#b7dce6',.096*Math.sin(Math.PI*u));
   }
  }else if(s===5){
   // Two drifting strata, with a longer period than the visible aperture.
   for(let i=0;i<36;i++){
    const z=i%2 ? .18 : .38;
    const px=wrap(i*137+t*(4+z*17)-x*z,450)-97,py=wrap(i*61-y*z+4*Math.sin(t*.37+i),300)-30;
    haze(px,py,48+22*Math.sin(i),9+4*Math.cos(i*.4),i%2?'#91b5ed':'#686acc',.22);
    haze(px+12,py-4*Math.cos(i),19,7,'#9aa8eb',.12);
   }
  }else{
   const nest=s===7;
   for(let i=0;i<18;i++){
    const z=nest ? .25 : .2,u=.5+.5*Math.sin(t*(nest?1.55:.92)+i*1.8);
    const px=wrap(i*107-x*z,368)-56,py=wrap(i*73-y*z,316)-38;
    haze(px,py,28+u*18,14+8*u,nest?'#51c699':'#af639d',.035+.23*u*u);
   }
   for(let i=0;i<46;i++){
    const u=wrap(i*.618+t*(nest ? .28 : .094),1),z=i%2 ? .46 : .2;
    const px=wrap(i*89-x*z+Math.sin(t+i)*(nest?1:6),276)-10;
    const py=wrap(i*47-y*z+(nest?u*u*112:-u*80),260)-10;
    haze(px,py,.85+z,nest?1+u*3:1.1,nest?'#b4d875':'#e9c0e3',.68*Math.sin(u*Math.PI));
   }
  }
  // Source paintings have different masks. Apply each only within its own clip.
  for(const p of pieces){
   const r=p.rect;if(r.x>x+248||r.y>y+232||r.x+r.w<x+8||r.y+r.h<y+8)continue;
   this.mask(p.farImage);
  }
 }
 composite(ctx:CanvasRenderingContext2D,im:HTMLImageElement,x:number,y:number,w:number,h:number){
  const m=this.masks.get(im);if(!m)return;
  const c=this.buffer.getContext('2d')!;
  c.globalCompositeOperation='copy';c.drawImage(this.sheet,0,0);
  c.globalCompositeOperation='destination-in';c.drawImage(m,2*x,2*y,2*w,2*h);
  ctx.drawImage(this.buffer,0,0,256,240);
 }
 private buffer=Object.assign(document.createElement('canvas'),{width:512,height:480});
}
