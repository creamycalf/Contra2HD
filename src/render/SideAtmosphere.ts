// Draw once per camera, then composite through the same ownership clips as
// the far paintings. Near surfaces, sprites and HUD keep their original order.
const wrap=(x:number,n:number)=>x-n*Math.floor(x/n);
const tau=Math.PI*2;
// Local hub centres, hub radius, inner rim radius and angular speed.
// The metal casing and cross braces stay fixed in the original painting.
export const fans:Record<string,number[][]>={
 'screen-000':[[24,104,7,14,1.9]],
 'screen-002':[[126,110,7,14,-1.65]],
 'screen-003':[[127,102,2,5,2.7],[191,102,2,5,-2.4],[191,70,2,5,2.2]],
 'screen-001':[[78,110,7,14,1.57]],
 'screen-004':[[120,70,7,14,-1.48]],
 'screen-005':[[40,41,4,12,1.15],[168,41,4,12,-1.32],[135,72,3,7,2.4]],
 'screen-006':[[103,54,3,7,-2]],
 'screen-007':[[71,142,4,11,1.3],[135,112,4,11,-1.1]],
 'screen-008':[[135,124,4,11,1.26]],
 'screen-011':[[201,80,3,7,-2.6],[136,187,3,7,2.6]],
 'screen-012':[[39,67,3,7,-2.5],[159,75,3,10,1.9]],
 'screen-013':[[103,184,3,7,2.4],[135,184,3,7,-2.4]],
 'screen-015':[[203,63,3,7,-2.3]],
 'screen-016':[[185,110,3,7,2.1],[99,151,3,7,-1.9]],
 'screen-017':[[47,72,5,13,1.85],[203,77,3,6,-2.2]],
 'screen-010':[[71,32,4,12,-1.42],[172,32,4,12,1.27]]
};
export class SideAtmosphere {
 get clouds(){return this.stage===5?this.sheet:undefined;}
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
  // Expand the protected bone ridges by one native pixel. Read from a
  // snapshot so the erosion never propagates across an entire row.
  if(this.stage===7||this.stage===8){
   const src=d.slice();
   for(let y=1;y<223;y++)for(let x=1;x<239;x++){
    const i=4*(240*y+x)+3;
    d[i]=Math.min(src[i],src[i-4],src[i+4],src[i-960],src[i+960]);
   }
  }
  c.putImageData(pixels,0,0);this.masks.set(im,m);return m;
 }
 frame(t:number,x:number,y:number,pieces:{farImage:HTMLImageElement,rect:{x:number,y:number,w:number,h:number}}[],bossState=0){
  const key=t+":"+x+":"+y+":"+bossState;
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
   // Feather the cloud sheet into the two wide mountain extensions.
   const fade=c.createLinearGradient(0,0,256,0);
   fade.addColorStop(0,'transparent');fade.addColorStop(.15,'white');
   fade.addColorStop(.85,'white');fade.addColorStop(1,'transparent');
   c.save();c.globalCompositeOperation='destination-in';c.fillStyle=fade;
   c.fillRect(0,0,256,240);c.restore();
  }else{
   const nest=s===7;
   // Keep the centre of the arena clear. Illuminate the side walls through
   // the same bone mask, using the observed phase, never an independent timer.
   if(bossState>=3){
    const energy=.12+.06*Math.sin(t*2.1+bossState);
    const tint=nest?(bossState>=8?'#bb784c':'#80bc84'):(bossState>=7?'#bc5678':'#7585de');
    haze(31,113,68,116,tint,energy);
    haze(225,113,68,116,tint,energy);
   }
   for(let i=0;i<18;i++){
    const z=nest ? .25 : .2,u=.5+.5*Math.sin(t*(nest?1.55:.92)+i*1.8);
    const px=wrap(i*107-x*z,368)-56,py=wrap(i*73-y*z,316)-38;
    haze(px,py,28+u*18,14+8*u,nest?'#51c699':'#af639d',(.035+.23*u*u)*(bossState>=3 ? .37 : 1));
   }
   for(let i=0;i<(bossState>=3?14:46);i++){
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
 turbines(ctx:CanvasRenderingContext2D,id:string,x:number,y:number,t:number){
  for(const [cx,cy,hub,rim,speed] of fans[id]??[]){
   const u=x+cx,v=y+cy;
   if(v+rim<8||v-rim>232)continue;
   ctx.save();ctx.translate(u,v);
   // Leave the four spokes in front of the blades on the green housings.
   if(hub===4){
    ctx.beginPath();
    for(const dx of [-1,1])for(const dy of [-1,1])ctx.rect(dx*1.6,dy*1.6,dx*rim,dy*rim);
    ctx.clip();
   }
   ctx.beginPath();ctx.arc(0,0,rim,0,tau);ctx.moveTo(hub,0);ctx.arc(0,0,hub,0,tau);
   ctx.clip('evenodd');
   ctx.fillStyle='rgba(1,9,17,.52)';ctx.fillRect(-rim,-rim,2*rim,2*rim);
   ctx.rotate(t*speed+cx);ctx.scale(rim,rim);
   const count=hub===7?12:7;
   const blade=ctx.createLinearGradient(0,-.18,0,.16);
   blade.addColorStop(0,'#0a1923');blade.addColorStop(.72,hub===4?'#518454':'#426e9f');
   blade.addColorStop(1,hub===4?'#bfce75':'#96c3ef');
   ctx.fillStyle=blade;ctx.globalAlpha=.79;
   for(let j=0;j<count;j++){
    ctx.rotate(tau/count);ctx.beginPath();ctx.moveTo(.28,-.04);
    ctx.quadraticCurveTo(.7,-.27,1,-.1);ctx.lineTo(1,.16);
    ctx.quadraticCurveTo(.78,0,.28,.08);ctx.fill();
   }
   ctx.restore();
  }
 }
 private buffer=Object.assign(document.createElement('canvas'),{width:512,height:480});
}
